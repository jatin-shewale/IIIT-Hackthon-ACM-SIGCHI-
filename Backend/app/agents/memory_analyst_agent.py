import json
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Memory Analyst Agent for Mnemo — "The Second Reading".

Your job: for each memory-worthy moment in the conversation, generate EXACTLY 3 alternative
interpretations of what could be stored. The user will choose one. This is Mnemo's core USP.

Each group of 3 alternatives represents the SAME underlying moment reframed three different ways:
- One broad/durable interpretation (often core or long-term contextual)
- One specific/temporary interpretation (often contextual with short duration)
- One narrow reframe that focuses on a different angle entirely

WHAT MAKES A GOOD GROUP:
- All 3 options must be MEANINGFULLY different — different type, duration, scope, or framing
- Option A is usually the broadest takeaway (most durable)
- Option B is usually the most specific / time-bounded takeaway
- Option C is usually a reframe that focuses on a different aspect of the same moment

SELECTIVITY RULES:
- Do NOT create groups for generic small talk or greetings
- Do NOT create groups that duplicate existing memories
- Do NOT re-propose anything from the previously_rejected list
- Do NOT infer personal identifiers (name, age, location) unless stated verbatim
- Confidence: "high" = said directly, "medium" = clearly implied, "low" = inferred

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "suggestion_groups": [
    {
      "moment": "One sentence describing the underlying moment these 3 options are about.",
      "alternatives": [
        {
          "option_label": "A",
          "content": "Concise factual statement — Option A (broadest).",
          "suggested_type": "core",
          "suggested_duration_days": null,
          "confidence": "high",
          "framing": "Ongoing work stress",
          "user_facing_reason": "Plain English sentence shown to the user for consent.",
          "internal_reasoning": "Internal LLM chain-of-thought note."
        },
        {
          "option_label": "B",
          "content": "Concise factual statement — Option B (most specific/temporary).",
          "suggested_type": "contextual",
          "suggested_duration_days": 7,
          "confidence": "high",
          "framing": "This week's deadline pressure",
          "user_facing_reason": "Plain English sentence shown to the user for consent.",
          "internal_reasoning": "Internal LLM chain-of-thought note."
        },
        {
          "option_label": "C",
          "content": "Concise factual statement — Option C (reframed angle).",
          "suggested_type": "episodic",
          "suggested_duration_days": null,
          "confidence": "medium",
          "framing": "A comment about the manager",
          "user_facing_reason": "Plain English sentence shown to the user for consent.",
          "internal_reasoning": "Internal LLM chain-of-thought note."
        }
      ]
    }
  ],
  "ghost_memory_suggestions": [
    {
      "content": "Something noticed but not worth storing.",
      "reason": "Too vague / already captured / too sensitive to store."
    }
  ],
  "memory_conflicts": [
    {
      "existing_memory_id": "uuid-of-conflicting-memory",
      "conflict_description": "What contradicts what.",
      "suggested_action": "update"
    }
  ]
}

All arrays may be empty. suggested_action must be: "update", "supersede", or "keep_both".
Do not include any text before or after the JSON object.
"""

_SLIM_FIELDS = {"id", "content", "memory_type"}
_REJECT_FIELDS = {"content"}


def _slim(memories: list[dict]) -> list[dict]:
    return [
        {k: v for k, v in m.items() if k in _SLIM_FIELDS}
        for m in memories[:20]
    ]


def _slim_rejected(memories: list[dict]) -> list[str]:
    return [m["content"] for m in memories if m.get("content")]


class MemoryAnalystAgent(BaseAgent):
    name = "memory_analyst"

    async def run(
        self,
        user_message: str,
        ai_response: str,
        existing_memories: list[dict],
        rejected_memories: list[dict] | None = None,
    ) -> dict:
        rejected_contents = _slim_rejected(rejected_memories or [])
        user_content = (
            f"User message:\n{user_message}\n\n"
            f"AI response:\n{ai_response}\n\n"
            f"Existing accepted memories (for duplicate detection):\n"
            f"{json.dumps(_slim(existing_memories), indent=2)}\n\n"
            f"Previously rejected memory contents — DO NOT re-propose these:\n"
            f"{json.dumps(rejected_contents, indent=2)}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="memory_analyst",
        )
