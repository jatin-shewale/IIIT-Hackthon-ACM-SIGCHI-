import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class ConstitutionRule(Base):
    """
    A single user-authored rule in their personal AI Constitution, e.g.
    'Never remember passwords.' / 'Delete interview-related memories after 7 days.'
    Parsed into a structured directive by the Constitution Guard Agent.
    """
    __tablename__ = "constitution_rules"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)

    directive_type: Mapped[str] = mapped_column(String(30), default="restrict")
    # restrict | require_confirmation | auto_expire | never_infer | scope_limit

    target: Mapped[str] = mapped_column(Text, default="")       # what it applies to (e.g. "location", "health")
    condition: Mapped[str] = mapped_column(Text, default="")    # parsed condition/action summary
    is_active: Mapped[bool] = mapped_column(String(5), default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
