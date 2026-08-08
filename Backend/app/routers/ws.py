from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.websocket.manager import ws_manager
from app.services.auth_service import decode_access_token

router = APIRouter()


@router.websocket("/ws/{token}")
async def pipeline_socket(websocket: WebSocket, token: str):
    payload = decode_access_token(token)
    if not payload:
        await websocket.close(code=4001)
        return
    user_id = payload["sub"]
    await ws_manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()  # keepalive / ping
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
