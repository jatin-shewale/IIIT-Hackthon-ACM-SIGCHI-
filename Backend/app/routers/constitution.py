from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.routers.deps import get_current_user_id
from app.models.constitution import ConstitutionRule
from app.schemas.constitution import ConstitutionRuleIn, ConstitutionRuleOut
from app.services.constitution_service import parse_rule
from app.models.audit import AuditLog

router = APIRouter(prefix="/api/constitution", tags=["constitution"])


@router.get("", response_model=list[ConstitutionRuleOut])
async def list_rules(db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    result = await db.execute(select(ConstitutionRule).where(ConstitutionRule.user_id == user_id))
    return list(result.scalars().all())


@router.post("", response_model=ConstitutionRuleOut)
async def add_rule(payload: ConstitutionRuleIn, db: AsyncSession = Depends(get_db),
                    user_id: str = Depends(get_current_user_id)):
    parsed = parse_rule(payload.raw_text)
    rule = ConstitutionRule(user_id=user_id, raw_text=payload.raw_text, **parsed)
    db.add(rule)
    db.add(AuditLog(user_id=user_id, event_type="constitution_updated", detail={"rule": payload.raw_text}))
    await db.commit()
    await db.refresh(rule)
    return rule


@router.delete("/{rule_id}")
async def delete_rule(rule_id: str, db: AsyncSession = Depends(get_db), user_id: str = Depends(get_current_user_id)):
    rule = await db.get(ConstitutionRule, rule_id)
    if not rule or rule.user_id != user_id:
        raise HTTPException(404, "Rule not found")
    await db.delete(rule)
    await db.commit()
    return {"deleted": True}
