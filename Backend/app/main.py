from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.tasks.decay_scheduler import start_scheduler

from app.routers import auth, chat, memory, constitution, court, health, ws


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    start_scheduler()
    yield


app = FastAPI(
    title="Mnemo — Multi-Agent AI Memory Negotiation System",
    description="A production-lean reference implementation of a psychological, "
                "negotiable, governed AI memory system.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(memory.router)
app.include_router(constitution.router)
app.include_router(court.router)
app.include_router(health.router)
app.include_router(ws.router)


@app.get("/")
async def root():
    return {
        "service": "Mnemo",
        "status": "running",
        "docs": "/docs",
        "provider": settings.LLM_PROVIDER,
    }
