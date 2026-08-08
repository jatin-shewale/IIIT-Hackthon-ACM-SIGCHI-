from datetime import datetime, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.memory import Memory
from app.models.audit import AuditLog


def memory_to_dict(m: Memory) -> dict:
    return {
        "id": m.id,
        "content": m.content,
        "memory_type": m.memory_type,
        "confidence": m.confidence,
        "status": m.status,
        "user_facing_reason": m.user_facing_reason,
        "expires_at": m.expires_at.isoformat() if m.expires_at else None,
        "use_count": m.use_count,
        "last_used_at": m.last_used_at.isoformat() if m.last_used_at else None,
        "emotional_weight": m.emotional_weight,
        "risk_scores": m.risk_scores or {},
        "tags": m.tags or [],
        "passport": m.passport,
        "suggestion_group_id": m.suggestion_group_id,
        "alternative_index": m.alternative_index,
    }


async def get_all_memories(db: AsyncSession, user_id: str, active_only: bool = True) -> list[Memory]:
    stmt = select(Memory).where(Memory.user_id == user_id)
    if active_only:
        stmt = stmt.where(Memory.is_active == True, Memory.status == "accepted")  # noqa: E712
    result = await db.execute(stmt.order_by(Memory.created_at.desc()))
    return list(result.scalars().all())


async def get_rejected_memories(db: AsyncSession, user_id: str) -> list[Memory]:
    """Return all memories the user has explicitly rejected.
    Used by the Memory Analyst to avoid re-proposing the same content."""
    result = await db.execute(
        select(Memory)
        .where(Memory.user_id == user_id, Memory.status == "rejected")
        .order_by(Memory.created_at.desc())
    )
    return list(result.scalars().all())


async def content_already_rejected(db: AsyncSession, user_id: str, content: str) -> bool:
    """True if a memory with substantially the same content has already been rejected."""
    result = await db.execute(
        select(Memory).where(
            Memory.user_id == user_id,
            Memory.status == "rejected",
            Memory.content.ilike(content.strip()),
        )
    )
    return result.scalar_one_or_none() is not None


async def get_memory(db: AsyncSession, memory_id: str) -> Memory | None:
    result = await db.execute(select(Memory).where(Memory.id == memory_id))
    return result.scalar_one_or_none()


async def create_pending_memory(
    db: AsyncSession,
    user_id: str,
    suggestion: dict,
    risk_scores: dict,
    conversation_id: str | None = None,
    suggestion_group_id: str | None = None,
    alternative_index: int = 0,
) -> Memory:
    duration = suggestion.get("suggested_duration_days")
    expires_at = None
    if suggestion.get("suggested_type") != "core" and duration:
        expires_at = datetime.utcnow() + timedelta(days=duration)

    mem = Memory(
        user_id=user_id,
        content=suggestion["content"],
        memory_type=suggestion.get("suggested_type", "contextual"),
        confidence=suggestion.get("confidence", "medium"),
        user_facing_reason=suggestion.get("user_facing_reason", ""),
        internal_reasoning=suggestion.get("internal_reasoning", ""),
        status="pending",
        expires_at=expires_at,
        risk_scores=risk_scores,
        source_conversation_id=conversation_id,
        suggestion_group_id=suggestion_group_id,
        alternative_index=alternative_index,
    )
    db.add(mem)
    await db.flush()
    db.add(AuditLog(
        user_id=user_id, event_type="memory_requested", memory_id=mem.id,
        detail={"content": mem.content, "type": mem.memory_type,
                "group_id": suggestion_group_id, "alt_index": alternative_index},
    ))
    return mem


async def create_ghost_memory(db: AsyncSession, user_id: str, ghost: dict) -> Memory:
    mem = Memory(
        user_id=user_id, content=ghost["content"], memory_type="ghost",
        confidence="low", user_facing_reason=ghost.get("reason", ""),
        status="ghost", is_active=False,
    )
    db.add(mem)
    await db.flush()
    return mem


async def apply_decision(
    db: AsyncSession,
    memory: Memory,
    decision: str,
    duration_days: int | None,
) -> Memory:
    if decision == "rejected":
        memory.status = "rejected"
        memory.is_active = False
    else:
        memory.status = "accepted" if decision == "accepted" else "partial"
        memory.is_active = True
        if duration_days is not None:
            memory.expires_at = (
                None
                if duration_days == -1 or memory.memory_type == "core"
                else datetime.utcnow() + timedelta(days=duration_days)
            )

    db.add(AuditLog(
        user_id=memory.user_id,
        event_type=f"memory_{memory.status}",
        memory_id=memory.id,
        detail={},
    ))

    # Second Reading: if this memory belongs to a group, auto-reject siblings
    if memory.suggestion_group_id and decision != "rejected":
        siblings_result = await db.execute(
            select(Memory).where(
                Memory.suggestion_group_id == memory.suggestion_group_id,
                Memory.id != memory.id,
                Memory.status == "pending",
            )
        )
        for sibling in siblings_result.scalars().all():
            sibling.status = "rejected"
            sibling.is_active = False
            db.add(AuditLog(
                user_id=sibling.user_id,
                event_type="memory_rejected",
                memory_id=sibling.id,
                detail={"reason": "alternative_not_chosen"},
            ))

    return memory


async def record_usage(db: AsyncSession, memory_ids: list[str]):
    for mid in memory_ids:
        mem = await get_memory(db, mid)
        if mem:
            mem.use_count += 1
            mem.last_used_at = datetime.utcnow()
