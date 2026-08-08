from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class MemoryOut(BaseModel):
    id: str
    content: str
    memory_type: str
    confidence: str
    user_facing_reason: str
    status: str
    expires_at: Optional[datetime] = None
    created_at: datetime
    last_used_at: Optional[datetime] = None
    use_count: int
    emotional_weight: float
    risk_scores: dict
    tags: List[str]
    passport: str

    class Config:
        from_attributes = True


class MemoryDecision(BaseModel):
    memory_id: str
    decision: str  # accepted | rejected | partial
    duration_days: Optional[int] = None  # None = forever (core), 0 = today only


class MemoryUpdate(BaseModel):
    content: Optional[str] = None
    memory_type: Optional[str] = None
    expires_at: Optional[datetime] = None
    is_active: Optional[bool] = None


class MemoryImpactRequest(BaseModel):
    memory_id: str
    action: str  # delete | edit
