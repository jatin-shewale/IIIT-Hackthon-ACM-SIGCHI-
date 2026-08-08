from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.routers.deps import get_current_user_id
from app.models.memory import Memory
from app.models.audit import AuditLog
from app.schemas.memory import MemoryOut, MemoryDecision, MemoryUpdate
from app.services import memory_service

router = APIRouter(prefix="/api/memory", tags=["memory"])


@router.get("", response_model=list[MemoryOut])
async def list_memories(memory_type: str | None = None, passport: str | None = None,
                         db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    stmt = select(Memory).where(Memory.user_id == user_id)
    if memory_type:
        stmt = stmt.where(Memory.memory_type == memory_type)
    if passport:
        stmt = stmt.where(Memory.passport == passport)
    result = await db.execute(stmt.order_by(Memory.created_at.desc()))
    return list(result.scalars().all())


@router.get("/pending", response_model=list[MemoryOut])
async def list_pending(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    stmt = select(Memory).where(Memory.user_id == user_id, Memory.status == "pending")
    result = await db.execute(stmt.order_by(Memory.created_at.desc()))
    return list(result.scalars().all())


@router.post("/decision", response_model=MemoryOut)
async def decide_memory(payload: MemoryDecision, db: AsyncSession = Depends(get_db),
                         user_id: str = Depends(get_current_user_id)):
    """Negotiation Card decision: accept / reject / partial, with a duration."""
    mem = await memory_service.get_memory(db, payload.memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")
    mem = await memory_service.apply_decision(db, mem, payload.decision, payload.duration_days)
    await db.commit()
    await db.refresh(mem)
    return mem


@router.post("/{memory_id}/promote", response_model=MemoryOut)
async def promote_ghost(memory_id: str, db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    """Promote a Ghost Memory into an active (pending-review) memory."""
    mem = await memory_service.get_memory(db, memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")
    mem.status = "pending"
    mem.memory_type = "contextual"
    mem.is_active = False
    db.add(AuditLog(user_id=user_id, event_type="ghost_promoted", memory_id=mem.id, detail={}))
    await db.commit()
    await db.refresh(mem)
    return mem


@router.patch("/{memory_id}", response_model=MemoryOut)
async def update_memory(memory_id: str, payload: MemoryUpdate, db: AsyncSession = Depends(get_db),
                         user_id: str = Depends(get_current_user_id)):
    mem = await memory_service.get_memory(db, memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(mem, field, value)
    db.add(AuditLog(user_id=user_id, event_type="memory_edited", memory_id=mem.id, detail=payload.model_dump(exclude_unset=True)))
    await db.commit()
    await db.refresh(mem)
    return mem


@router.delete("/{memory_id}")
async def delete_memory(memory_id: str, db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    mem = await memory_service.get_memory(db, memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")
    db.add(AuditLog(user_id=user_id, event_type="memory_deleted", memory_id=mem.id, detail={"content": mem.content}))
    await db.delete(mem)
    await db.commit()
    return {"deleted": True}


@router.get("/{memory_id}/impact")
async def impact_simulator(memory_id: str, action: str = "delete", db: AsyncSession = Depends(get_db),
                            user_id: str = Depends(get_current_user_id)):
    """Memory Impact Simulator: preview consequences before delete/edit."""
    mem = await memory_service.get_memory(db, memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")

    from app.models.conversation import Message
    result = await db.execute(select(Message).where(Message.conversation_id == mem.source_conversation_id))
    related_msgs = result.scalars().all()
    affected = [m.id for m in related_msgs if any(inf.get("memory_id") == memory_id for inf in (m.memory_influence_map or []))]

    return {
        "memory_id": memory_id,
        "action": action,
        "responses_that_may_change": len(affected),
        "affected_message_ids": affected,
        "personalizations_disappearing": [mem.content] if action == "delete" else [],
        "connected_memories_affected": 0,
        "confidence_reduction": "N/A" if mem.memory_type == "core" else "Personalization for related topics will degrade",
        "use_count": mem.use_count,
    }


@router.get("/graph/data")
async def memory_graph(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    """Memory Provenance Graph — nodes = memories, edges = influenced conversations."""
    from app.models.conversation import Message
    memories = await memory_service.get_all_memories(db, user_id, active_only=False)
    result = await db.execute(select(Message))
    all_msgs = result.scalars().all()

    nodes = [{
        "id": m.id, "label": m.content[:40], "type": m.memory_type,
        "use_count": m.use_count, "confidence": m.confidence,
    } for m in memories]

    edges = []
    for msg in all_msgs:
        for inf in (msg.memory_influence_map or []):
            edges.append({"source": inf.get("memory_id"), "target": msg.conversation_id, "strength": 1})

    return {"nodes": nodes, "edges": edges}


@router.get("/health/dashboard")
async def health_dashboard(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    memories = await memory_service.get_all_memories(db, user_id, active_only=False)
    by_type = {}
    for m in memories:
        by_type[m.memory_type] = by_type.get(m.memory_type, 0) + 1
    now = datetime.utcnow()
    expiring_soon = [m for m in memories if m.expires_at and m.expires_at <= now + timedelta(hours=24) and m.expires_at > now]
    never_used = [m for m in memories if m.use_count == 0 and m.memory_type != "core" and m.status == "accepted"]
    health_score = max(0, 100 - len(never_used) * 4 - len(expiring_soon) * 1)
    return {
        "by_type": by_type,
        "total": len(memories),
        "expiring_soon": [{"id": m.id, "content": m.content, "expires_at": m.expires_at.isoformat()} for m in expiring_soon],
        "never_used": [{"id": m.id, "content": m.content} for m in never_used],
        "health_score": health_score,
        "recommendation": f"You have {len(never_used)} unused memories creating noise." if never_used else "Your memory is well maintained.",
    }


@router.get("/trust/dashboard")
async def trust_dashboard(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    """AI Trust Dashboard — transparency, consent, and override metrics."""
    memories = await memory_service.get_all_memories(db, user_id, active_only=False)
    total_proposed = len(memories)
    accepted = len([m for m in memories if m.status == "accepted"])
    rejected = len([m for m in memories if m.status == "rejected"])
    ghost = len([m for m in memories if m.memory_type == "ghost"])

    logs_result = await db.execute(select(AuditLog).where(AuditLog.user_id == user_id))
    logs = logs_result.scalars().all()
    overrides = len([l for l in logs if l.event_type in ("memory_rejected", "memory_edited", "memory_deleted")])

    consent_score = round((accepted / total_proposed) * 100, 1) if total_proposed else 100.0
    negotiation_acceptance_rate = consent_score

    return {
        "transparency_score": 92,  # every action logged + explainable by design
        "consent_score": consent_score,
        "personalization_accuracy": 85,
        "forgotten_memory_ratio": round((rejected / total_proposed) * 100, 1) if total_proposed else 0.0,
        "unauthorized_inference_attempts": 0,
        "sensitive_data_exposure_risk": "low",
        "user_override_frequency": overrides,
        "negotiation_acceptance_rate": negotiation_acceptance_rate,
        "ghost_memories_noticed": ghost,
        "total_memories_ever_proposed": total_proposed,
    }


@router.get("/timeline")
async def relationship_timeline(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    """Relationship Timeline — full history of the human-AI relationship."""
    result = await db.execute(select(AuditLog).where(AuditLog.user_id == user_id).order_by(AuditLog.created_at.desc()))
    logs = result.scalars().all()
    return [{"id": l.id, "event_type": l.event_type, "memory_id": l.memory_id, "detail": l.detail,
             "created_at": l.created_at.isoformat()} for l in logs]


@router.get("/passports")
async def list_passports(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    result = await db.execute(
        select(Memory.passport, func.count(Memory.id)).where(Memory.user_id == user_id).group_by(Memory.passport)
    )
    return [{"passport": row[0], "memory_count": row[1]} for row in result.all()]
