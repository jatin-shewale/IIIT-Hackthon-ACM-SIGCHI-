import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Float, Integer, Boolean, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Memory(Base):
    """
    Core unit of Mnemo. Implements the four-type taxonomy:
    core | contextual | episodic | ghost  (+ archived as a terminal state)
    """
    __tablename__ = "memories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    passport: Mapped[str] = mapped_column(String(50), default="general")  # Memory Passport (work/personal/etc)

    content: Mapped[str] = mapped_column(Text, nullable=False)
    memory_type: Mapped[str] = mapped_column(String(20), nullable=False)  # core|contextual|episodic|ghost|archived
    confidence: Mapped[str] = mapped_column(String(10), default="medium")  # high|medium|low

    user_facing_reason: Mapped[str] = mapped_column(Text, default="")
    internal_reasoning: Mapped[str] = mapped_column(Text, default="")

    status: Mapped[str] = mapped_column(String(20), default="pending")
    # pending | accepted | rejected | partial | expired | archived

    expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    use_count: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    source_conversation_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    source_message_id: Mapped[str | None] = mapped_column(String(36), nullable=True)

    relevance_decay_rate: Mapped[float] = mapped_column(Float, default=1.0)
    emotional_weight: Mapped[float] = mapped_column(Float, default=0.5)

    # Memory Risk Prediction (dimension scores 0-1) stored as JSON
    risk_scores: Mapped[dict] = mapped_column(JSON, default=dict)

    tags: Mapped[list] = mapped_column(JSON, default=list)

    # Second Reading — groups 3 alternative interpretations under one ID
    suggestion_group_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    alternative_index: Mapped[int] = mapped_column(Integer, default=0)
    # 0 = not part of a group / standalone
    # 1 = option A,  2 = option B,  3 = option C
