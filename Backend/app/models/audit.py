import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class AuditLog(Base):
    """
    Immutable trail for the Relationship Timeline + Trust Dashboard.
    Every memory-affecting event is written here.
    """
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    # memory_requested | memory_accepted | memory_rejected | memory_expired |
    # memory_deleted | constitution_updated | privacy_warning | court_verdict | decay_run
    memory_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class DecayLog(Base):
    __tablename__ = "decay_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(__import__("uuid").uuid4()))
    memories_expired: Mapped[int] = mapped_column(default=0)
    memories_notified: Mapped[int] = mapped_column(default=0)
    memories_cleaned: Mapped[int] = mapped_column(default=0)
    health_report: Mapped[dict] = mapped_column(JSON, default=dict)
    ran_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
