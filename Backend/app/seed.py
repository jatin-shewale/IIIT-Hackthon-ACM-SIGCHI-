"""Seeds a demo account with realistic memories so judges see a populated
product immediately instead of an empty state."""
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.memory import Memory
from app.models.constitution import ConstitutionRule
from app.services.constitution_service import parse_rule


async def seed_demo_data(db: AsyncSession, user_id: str):
    memories = [
        Memory(user_id=user_id, content="Is a final-year CS student at a top engineering college",
               memory_type="core", confidence="high", status="accepted",
               user_facing_reason="Stated directly in conversation", use_count=6, emotional_weight=0.4,
               risk_scores={"privacy_risk": 0.1}),
        Memory(user_id=user_id, content="Prefers concise, technical answers over long explanations",
               memory_type="core", confidence="high", status="accepted",
               user_facing_reason="Observed across multiple conversations", use_count=9, emotional_weight=0.3,
               risk_scores={"privacy_risk": 0.05}),
        Memory(user_id=user_id, content="Currently preparing for Google SWE interviews",
               memory_type="contextual", confidence="high", status="accepted",
               user_facing_reason="Mentioned while asking for interview prep help",
               expires_at=datetime.utcnow() + timedelta(days=12), use_count=4, emotional_weight=0.6,
               risk_scores={"privacy_risk": 0.2}),
        Memory(user_id=user_id, content="Has a flight booked for a hackathon trip next week",
               memory_type="contextual", confidence="medium", status="accepted",
               user_facing_reason="Mentioned travel plans",
               expires_at=datetime.utcnow() + timedelta(hours=20), use_count=1, emotional_weight=0.3,
               risk_scores={"privacy_risk": 0.3}),
        Memory(user_id=user_id, content="On Aug 3rd, felt overwhelmed about balancing exams and interviews",
               memory_type="episodic", confidence="medium", status="accepted",
               user_facing_reason="Emotional context from a specific conversation",
               use_count=0, emotional_weight=0.8, risk_scores={"emotional_risk": 0.5}),
        Memory(user_id=user_id, content="Mentioned having coffee before a study session",
               memory_type="ghost", confidence="low", status="ghost", is_active=False,
               user_facing_reason="Trivial daily detail, not stored actively"),
        Memory(user_id=user_id, content="An unused suggestion about favorite text editor",
               memory_type="contextual", confidence="low", status="accepted", use_count=0,
               expires_at=datetime.utcnow() + timedelta(days=25), emotional_weight=0.2,
               risk_scores={"privacy_risk": 0.05}),
    ]
    db.add_all(memories)

    rules_text = [
        "Never remember passwords.",
        "Ask before remembering my location.",
        "Delete interview-related memories after 14 days.",
        "Never infer my political beliefs.",
    ]
    for rt in rules_text:
        parsed = parse_rule(rt)
        db.add(ConstitutionRule(user_id=user_id, raw_text=rt, **parsed))

    await db.commit()
