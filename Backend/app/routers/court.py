from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.routers.deps import get_current_user_id
from app.models.court import MemoryCourtCase
from app.models.audit import AuditLog
from app.services.memory_service import get_memory
from app.agents.court_agent import CourtAgent

router = APIRouter(prefix="/api/court", tags=["court"])
court_agent = CourtAgent()


@router.post("/{memory_id}/challenge")
async def challenge_memory(memory_id: str, db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    """Memory Court: challenge an inferred memory and get the AI's reasoning + alternatives."""
    mem = await get_memory(db, memory_id)
    if not mem or mem.user_id != user_id:
        raise HTTPException(404, "Memory not found")

    result = await court_agent.run(memory_content=mem.content, internal_reasoning=mem.internal_reasoning, confidence=mem.confidence)
    case = MemoryCourtCase(
        user_id=user_id, memory_id=memory_id,
        evidence=[{"note": "Derived from recent conversation turns"}],
        confidence=result.get("confidence", mem.confidence),
        alternative_interpretations=result.get("alternative_interpretations", []),
    )
    db.add(case)
    await db.commit()
    await db.refresh(case)
    return {
        "case_id": case.id,
        "why_inferred": result.get("why_inferred"),
        "confidence": case.confidence,
        "alternative_interpretations": case.alternative_interpretations,
        "evidence": case.evidence,
    }


@router.post("/{case_id}/verdict")
async def submit_verdict(case_id: str, verdict: str, note: str = "", db: AsyncSession = Depends(get_db),
                          user_id: str = Depends(get_current_user_id)):
    case = await db.get(MemoryCourtCase, case_id)
    if not case or case.user_id != user_id:
        raise HTTPException(404, "Case not found")
    case.verdict = verdict
    case.verdict_note = note
    from datetime import datetime
    case.resolved_at = datetime.utcnow()

    mem = await get_memory(db, case.memory_id)
    if mem:
        if verdict == "rejected":
            mem.status, mem.is_active = "rejected", False
        elif verdict in ("accepted", "modified", "partially_accepted"):
            mem.status = "accepted"
            mem.is_active = True

    db.add(AuditLog(user_id=user_id, event_type="court_verdict", memory_id=case.memory_id, detail={"verdict": verdict, "note": note}))
    await db.commit()
    return {"case_id": case_id, "verdict": verdict}


@router.get("")
async def list_cases(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    result = await db.execute(select(MemoryCourtCase).where(MemoryCourtCase.user_id == user_id).order_by(MemoryCourtCase.created_at.desc()))
    cases = result.scalars().all()
    return [{"id": c.id, "memory_id": c.memory_id, "verdict": c.verdict, "confidence": c.confidence,
             "alternative_interpretations": c.alternative_interpretations, "created_at": c.created_at.isoformat()} for c in cases]
