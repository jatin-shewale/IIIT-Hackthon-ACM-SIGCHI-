"""
The Agent Pipeline — optimised for sub-40s response time with Ollama/gemma4.

Execution order (minimises sequential LLM calls on the critical path):

  PHASE 1 — parallel (simultaneous):
    • Constitution Guard  — pre-flight check against the user's AI Constitution
    • Memory Retrieval     — score stored memories for relevance

  PHASE 2 — sequential (context_builder needs retrieval output):
    • Context Builder      — classify each memory as direct/silent/avoid

  PHASE 3 — response (HTTP response returned to caller after this):
    • Response Agent       — the only agent that talks to the user

  PHASE 4 — background (does NOT block the HTTP response):
    • Memory Analyst       — decide what's worth remembering
    • Risk Agent           — score each suggestion (one call per suggestion)
    • Persist suggestions  — create_pending_memory + create_ghost_memory
    • WebSocket push       — sends negotiation cards to the frontend

The Decay Arbiter runs on a separate APScheduler job — see tasks/decay_scheduler.py
"""
import asyncio
import logging
import uuid as _uuid
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy import select

from app.agents.constitution_guard_agent import ConstitutionGuardAgent
from app.agents.memory_retrieval_agent import MemoryRetrievalAgent
from app.agents.context_builder_agent import ContextBuilderAgent
from app.agents.response_agent import ResponseAgent
from app.agents.memory_analyst_agent import MemoryAnalystAgent
from app.agents.risk_agent import RiskAgent

from app.models.conversation import Conversation, Message
from app.services import memory_service, constitution_service
from app.websocket.manager import ws_manager
from app.database import AsyncSessionLocal

logger = logging.getLogger(__name__)


class ConstitutionBlockedError(Exception):
    """Raised when the ConstitutionGuard disallows the user's message."""
    def __init__(self, reason: str):
        self.reason = reason
        super().__init__(reason)


def _normalize_suggestions(suggestions: list) -> list[dict]:
    out = []
    for s in suggestions:
        if isinstance(s, dict) and "content" in s:
            s.setdefault("suggested_type", "contextual")
            s.setdefault("confidence", "medium")
            s.setdefault("suggested_duration_days", 30)
            s.setdefault("user_facing_reason", "Observed from the conversation.")
            s.setdefault("internal_reasoning", "")
            out.append(s)
    return out


def _normalize_ghosts(ghosts: list) -> list[dict]:
    out = []
    for g in ghosts:
        if isinstance(g, dict):
            out.append(g)
        elif isinstance(g, str):
            out.append({"content": g, "reason": "Noticed but not stored."})
    return out


class AgentPipeline:
    def __init__(self):
        self.constitution_guard = ConstitutionGuardAgent()
        self.retrieval          = MemoryRetrievalAgent()
        self.context_builder    = ContextBuilderAgent()
        self.response_agent     = ResponseAgent()
        self.analyst            = MemoryAnalystAgent()
        self.risk_agent         = RiskAgent()

    # ------------------------------------------------------------------ #
    #  Public entry point                                                  #
    # ------------------------------------------------------------------ #
    async def execute(
        self,
        db: AsyncSession,
        user_id: str,
        conversation_id: str | None,
        user_message: str,
    ) -> dict:

        # ── DB bootstrap ──────────────────────────────────────────────
        if conversation_id:
            conv = await db.get(Conversation, conversation_id)
        else:
            conv = None
        if not conv:
            conv = Conversation(user_id=user_id, title=user_message[:60])
            db.add(conv)
            await db.flush()
        conversation_id = conv.id

        history_result = await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
        )
        history = [
            {"role": m.role, "content": m.content}
            for m in history_result.scalars().all()
        ]

        all_memories      = await memory_service.get_all_memories(db, user_id)
        all_memories_dicts = [memory_service.memory_to_dict(m) for m in all_memories]

        rejected_memories      = await memory_service.get_rejected_memories(db, user_id)
        rejected_memories_dicts = [memory_service.memory_to_dict(m) for m in rejected_memories]

        rules = constitution_service.rules_to_dicts(
            await constitution_service.get_rules(db, user_id)
        )

        # ── PHASE 1 — parallel: guard + retrieval ─────────────────────
        await ws_manager.emit(user_id, {
            "agent": "constitution_guard", "status": "running",
            "label": "Checking your AI Constitution…",
        })
        await ws_manager.emit(user_id, {
            "agent": "memory_retrieval", "status": "running",
            "label": "Searching your memories…",
        })

        guard_task     = asyncio.create_task(
            self.constitution_guard.run(proposed_content=user_message, rules=rules)
        )
        retrieval_task = asyncio.create_task(
            self.retrieval.run(user_message=user_message, all_memories=all_memories_dicts)
        )

        guard_result, retrieval_result = await asyncio.gather(
            guard_task, retrieval_task
        )

        # Check constitution block
        if not guard_result.get("allowed", True):
            await ws_manager.emit(user_id, {
                "agent": "constitution_guard", "status": "blocked",
                "allowed": False, "reason": guard_result.get("reason", ""),
            })
            raise ConstitutionBlockedError(
                guard_result.get("reason", "Your AI Constitution blocked this message.")
            )

        await ws_manager.emit(user_id, {
            "agent": "constitution_guard", "status": "complete", "allowed": True,
        })

        relevant = retrieval_result.get("relevant_memories", [])

        # Enrich relevant refs with full memory content so the Context Builder
        # and Response Agent have actual text to work with — not just UUIDs
        memory_lookup = {m["id"]: m for m in all_memories_dicts}
        enriched_relevant = []
        for ref in relevant:
            mid = ref.get("memory_id")
            if mid and mid in memory_lookup:
                enriched_relevant.append({
                    **memory_lookup[mid],           # id, content, memory_type, etc.
                    "relevance_score":  ref.get("relevance_score", 0),
                    "relevance_reason": ref.get("relevance_reason", ""),
                })
        relevant = enriched_relevant

        await ws_manager.emit(user_id, {
            "agent": "memory_retrieval", "status": "complete", "found": len(relevant),
        })

        # ── PHASE 2 — context builder ──────────────────────────────────
        await ws_manager.emit(user_id, {
            "agent": "context_builder", "status": "running",
            "label": "Building your context…",
        })
        context_result  = await self.context_builder.run(relevant_memories=relevant)
        context_package = context_result.get("context_package", {})
        await ws_manager.emit(user_id, {"agent": "context_builder", "status": "complete"})

        # ── PHASE 3 — response (critical path ends here) ───────────────
        await ws_manager.emit(user_id, {
            "agent": "response", "status": "running",
            "label": "Crafting personalised response…",
        })
        response_result = await self.response_agent.run(
            user_message=user_message,
            context_package=context_package,
            conversation_history=history,
        )
        ai_response   = response_result.get("response", "")
        influence_map = response_result.get("memory_influence_map", [])
        await ws_manager.emit(user_id, {"agent": "response", "status": "complete"})

        # ── Persist user + AI messages ─────────────────────────────────
        user_msg = Message(
            conversation_id=conversation_id, role="user", content=user_message
        )
        ai_msg = Message(
            conversation_id=conversation_id,
            role="assistant",
            content=ai_response,
            agent_pipeline_log={"guard": guard_result, "retrieval": retrieval_result,
                                 "context": context_result, "response": response_result},
            memory_influence_map=influence_map,
        )
        db.add_all([user_msg, ai_msg])
        await db.flush()

        used_ids = [m["memory_id"] for m in influence_map if m.get("memory_id")]
        if used_ids:
            await memory_service.record_usage(db, used_ids)

        await db.commit()

        # ── PHASE 4 — background: analyst + risk (non-blocking) ────────
        # Fire-and-forget. Results are pushed to the frontend via WebSocket.
        # The HTTP response is returned immediately below without waiting.
        asyncio.create_task(
            self._background_analysis(
                user_id=user_id,
                conversation_id=conversation_id,
                user_message=user_message,
                ai_response=ai_response,
                all_memories_dicts=all_memories_dicts,
                rejected_memories_dicts=rejected_memories_dicts,
                rules=rules,
            )
        )

        return {
            "conversation_id": conversation_id,
            "message_id": ai_msg.id,
            "response": ai_response,
            "memory_influence_map": influence_map,
            "memory_suggestions": [],   # populated later via WebSocket
            "ghost_suggestions":  [],   # populated later via WebSocket
            "pipeline_log": {},
        }

    # ------------------------------------------------------------------ #
    #  Background task — runs after HTTP response is sent                  #
    # ------------------------------------------------------------------ #
    async def _background_analysis(
        self,
        user_id: str,
        conversation_id: str,
        user_message: str,
        ai_response: str,
        all_memories_dicts: list[dict],
        rejected_memories_dicts: list[dict],
        rules: list[dict],
    ) -> None:
        """
        Run Memory Analyst + Risk Agent + ghost storage in a fresh DB session.
        Results are pushed to the user's WebSocket connection when ready.
        This never blocks the HTTP response.
        """
        try:
            await ws_manager.emit(user_id, {
                "agent": "memory_analyst", "status": "running",
                "label": "Analysing what to remember…",
            })

            analyst_result = await self.analyst.run(
                user_message=user_message,
                ai_response=ai_response,
                existing_memories=all_memories_dicts,
                rejected_memories=rejected_memories_dicts,
            )

            suggestions = _normalize_suggestions(
                analyst_result.get("new_memory_suggestions", [])
            )
            ghosts = _normalize_ghosts(
                analyst_result.get("ghost_memory_suggestions", [])
            )

            await ws_manager.emit(user_id, {
                "agent": "memory_analyst", "status": "complete",
                "suggestions": len(suggestions),
            })

            # Use a fresh session — the request session is already closed
            async with AsyncSessionLocal() as db:
                stored_suggestions = []

                for s in suggestions:
                    # Skip if already rejected
                    if await memory_service.content_already_rejected(db, user_id, s["content"]):
                        continue

                    # Constitution check
                    guard = await self.constitution_guard.run(
                        proposed_content=s["content"], rules=rules
                    )
                    if not guard.get("allowed", True):
                        continue

                    # Risk scoring
                    risk = await self.risk_agent.run(
                        content=s["content"], is_inferred=True
                    )

                    mem = await memory_service.create_pending_memory(
                        db, user_id, s, risk, conversation_id
                    )
                    stored_suggestions.append({
                        **memory_service.memory_to_dict(mem),
                        "risk_scores": risk,
                        "user_facing_reason": s.get("user_facing_reason", ""),
                        "requires_extra_confirmation": guard.get(
                            "requires_extra_confirmation", False
                        ),
                    })

                for g in ghosts:
                    await memory_service.create_ghost_memory(db, user_id, g)

                await db.commit()

            # Push negotiation cards to the frontend
            await ws_manager.emit(user_id, {
                "agent": "pipeline",
                "status": "complete",
                "memory_suggestions": stored_suggestions,
                "ghost_suggestions": ghosts,
            })

        except Exception as exc:
            logger.exception("Background analysis failed: %s", exc)
            # Still send pipeline-complete so the frontend doesn't hang
            await ws_manager.emit(user_id, {
                "agent": "pipeline",
                "status": "complete",
                "memory_suggestions": [],
                "ghost_suggestions": [],
            })


agent_pipeline = AgentPipeline()
