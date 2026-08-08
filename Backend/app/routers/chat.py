from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.chat import ChatRequest, ChatResponse
from app.routers.deps import get_current_user_id
from app.pipeline.agent_pipeline import agent_pipeline, ConstitutionBlockedError

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def send_message(
    payload: ChatRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    try:
        result = await agent_pipeline.execute(
            db, user_id, payload.conversation_id, payload.message
        )
    except ConstitutionBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"blocked": True, "reason": exc.reason},
        )
    return ChatResponse(**result)


@router.get("/{conversation_id}/history")
async def get_history(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user_id),
):
    from sqlalchemy import select
    from app.models.conversation import Message

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at)
    )
    msgs = result.scalars().all()
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "memory_influence_map": m.memory_influence_map,
            "created_at": m.created_at.isoformat(),
        }
        for m in msgs
    ]


@router.get("/{conversation_id}/audit")
async def get_audit_replay(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user_id),
):
    """Memory Audit Mode + Memory Replay: full pipeline log per message."""
    from sqlalchemy import select
    from app.models.conversation import Message

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at)
    )
    msgs = result.scalars().all()
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "memory_influence_map": m.memory_influence_map,
            "agent_pipeline_log": m.agent_pipeline_log,
            "created_at": m.created_at.isoformat(),
        }
        for m in msgs
    ]


@router.get("/conversations")
async def list_conversations(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user_id),
):
    from sqlalchemy import select
    from app.models.conversation import Conversation

    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.created_at.desc())
    )
    convs = result.scalars().all()
    return [
        {"id": c.id, "title": c.title, "created_at": c.created_at.isoformat()}
        for c in convs
    ]
