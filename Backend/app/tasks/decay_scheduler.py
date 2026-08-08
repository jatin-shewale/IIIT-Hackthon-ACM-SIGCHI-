"""
Agent 6 — the Memory Decay Arbiter runs on a schedule (default every 6h),
independent of any user message. This is what makes memory feel *alive*
rather than static. Uses APScheduler inside the FastAPI process (no
separate worker required for the hackathon build; swap for Celery beat
in a real production deployment — see README).
"""
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.memory import Memory
from app.models.user import User
from app.models.audit import AuditLog
from app.models.audit import DecayLog
from app.agents.decay_arbiter_agent import DecayArbiterAgent
from app.services.memory_service import memory_to_dict
from app.websocket.manager import ws_manager
from app.config import settings

decay_agent = DecayArbiterAgent()
scheduler = AsyncIOScheduler()


async def run_decay_arbiter_for_all_users():
    async with AsyncSessionLocal() as db:
        users = (await db.execute(select(User))).scalars().all()
        for user in users:
            await run_decay_arbiter_for_user(db, user.id)
        await db.commit()


async def run_decay_arbiter_for_user(db, user_id: str):
    result = await db.execute(select(Memory).where(Memory.user_id == user_id, Memory.status == "accepted", Memory.is_active == True))  # noqa: E712
    memories = list(result.scalars().all())
    mem_dicts = [memory_to_dict(m) for m in memories]

    decision = await decay_agent.run(memories=mem_dicts)

    expired, notified, cleaned = 0, 0, 0
    by_id = {m.id: m for m in memories}

    for mid in decision.get("expire_immediately", []):
        mem = by_id.get(mid)
        if mem:
            mem.status = "expired"
            mem.is_active = False
            db.add(AuditLog(user_id=user_id, event_type="memory_expired", memory_id=mem.id, detail={}))
            expired += 1

    for note in decision.get("notify_expiring_soon", []):
        mem = by_id.get(note.get("memory_id"))
        if mem:
            db.add(AuditLog(user_id=user_id, event_type="privacy_warning", memory_id=mem.id,
                             detail={"reason": "expiring_soon", **note}))
            notified += 1

    for mid in decision.get("suggest_cleanup", []):
        cleaned += 1

    db.add(DecayLog(memories_expired=expired, memories_notified=notified, memories_cleaned=cleaned,
                     health_report=decision.get("health_report", {})))
    db.add(AuditLog(user_id=user_id, event_type="decay_run", detail=decision.get("health_report", {})))

    await ws_manager.emit(user_id, {"agent": "decay_arbiter", "status": "complete",
                                     "health_report": decision.get("health_report", {}),
                                     "ran_at": datetime.utcnow().isoformat()})


def start_scheduler():
    scheduler.add_job(run_decay_arbiter_for_all_users, "interval",
                       hours=settings.DECAY_ARBITER_INTERVAL_HOURS, id="decay_arbiter", replace_existing=True)
    scheduler.start()
