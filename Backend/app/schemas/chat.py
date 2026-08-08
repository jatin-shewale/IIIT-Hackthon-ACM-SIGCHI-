from pydantic import BaseModel
from typing import Optional, List, Any


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str


class ChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    response: str
    memory_influence_map: List[Any]
    memory_suggestions: List[Any]
    ghost_suggestions: List[Any]
    pipeline_log: dict
