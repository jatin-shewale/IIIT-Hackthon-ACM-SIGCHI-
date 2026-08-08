import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class MemoryCourtCase(Base):
    """
    Every inferred memory can be challenged by the user. This is the case file.
    """
    __tablename__ = "memory_court_cases"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    memory_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)

    evidence: Mapped[list] = mapped_column(JSON, default=list)          # snippets of conversation
    confidence: Mapped[str] = mapped_column(String(10), default="medium")
    alternative_interpretations: Mapped[list] = mapped_column(JSON, default=list)

    verdict: Mapped[str] = mapped_column(String(20), default="open")
    # open | accepted | rejected | partially_accepted | modified
    verdict_note: Mapped[str] = mapped_column(Text, default="")

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
