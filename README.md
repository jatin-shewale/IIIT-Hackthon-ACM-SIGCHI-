# Mnemo — Multi-Agent AI Memory Negotiation System

**A psychological, negotiable, governed memory system for AI — not a database with a chat UI on top.**

Built for ACM SIGCHI HCI Hackathon 2026, PS06: *Negotiating AI Memory*.

---

## Why this exists

Every AI memory system today is modeled after computer storage: save, retrieve, delete —
binary and silent. Human memory doesn't work that way. We remember things with emotional
weight, memories decay naturally, context decides what matters right now, and we're never
asked for silent, permanent consent by another person's brain.

Mnemo is a working, end-to-end implementation of what it looks like to take that seriously:
an AI that **negotiates** what it remembers, explains why, lets you challenge it, and forgets
on a schedule you set — not one it assumes.

## What's actually implemented (not just spec'd)

This is a full-stack app you can run right now, with **zero API keys required** — a
deterministic mock LLM mode lets the entire multi-agent pipeline run end-to-end so judges
can evaluate the product itself, not just a slide deck. Set `ANTHROPIC_API_KEY` and it uses
a real model instead, with no code changes.

### The eight agents

| # | Agent | Job |
|---|-------|-----|
| 1 | **Constitution Guard** | Checks every memory action against the user's plain-English AI Constitution *before* it happens |
| 2 | **Memory Retrieval** | Scores stored memories for relevance to the current message |
| 3 | **Context Builder** | Decides how each relevant memory should be used (direct reference / silent influence / avoid) |
| 4 | **Response Agent** | The only agent that talks to the user; returns a precise memory-influence map |
| 5 | **Memory Analyst** | Decides what's newly worth remembering, and what should become a Ghost Memory |
| 6 | **Risk Agent** | Scores privacy / security / misuse / inference / emotional / bias / context-drift risk on every proposed memory *before* consent is asked |
| 7 | **Decay Arbiter** | Runs independently on a schedule (default every 6h) — expires stale memories, flags renewals, health-checks the whole store |
| 8 | **Court Agent** | When a memory is challenged, explains why it was inferred, its confidence, and plausible alternative interpretations |

### The four-type memory taxonomy (original contribution)

- 🔴 **Core** — who the user fundamentally is. Never decays.
- 🟡 **Contextual** — current life situation. Decays on a duration the user chooses.
- 🔵 **Episodic** — specific remembered moments. Never used to personalize unless asked.
- ⚫ **Ghost** — things noticed but *not* stored. Shown transparently; promotable to active.

Grounded in Tulving's (1972) episodic/semantic memory distinction and Nissenbaum's (2004)
Contextual Integrity framework — see `docs/CASE_STUDY.md`.

### Feature surface (all implemented, all live)

- **Live Agent Pipeline Visualizer** — WebSocket-streamed, real-time, animated with Framer Motion
- **Memory Negotiation Cards** — accept / reject / duration picker (today only / 7d / 30d / always), not silent storage
- **AI Constitution Engine** — natural-language rules parsed into structured directives, enforced pre-flight on every memory action
- **Memory Court** — challenge any inferred memory; get evidence, confidence, alternatives; render a verdict
- **Memory Provenance Graph** — D3 force-directed graph, memories → conversations they influenced
- **Memory Impact Simulator** — preview what breaks before you delete or edit a memory
- **Ghost Memories** — transparently shown, one click to promote
- **Decay Waveform** — visual time-remaining indicator per contextual memory
- **Memory Health Dashboard** — donut chart by type, health score, unused/expiring lists
- **AI Trust Dashboard** — transparency, consent, override frequency, negotiation acceptance rate, and more
- **Relationship Timeline** — the full history of every memory event between user and AI
- **Memory Passports** — namespace memories by context (work / personal / etc.) — schema-ready, API-exposed

## Architecture

```
mnemo/
├── backend/                 FastAPI + async SQLAlchemy + APScheduler
│   └── app/
│       ├── agents/          8 single-purpose agents, each with one JSON contract
│       ├── pipeline/        Orchestrates agents per message, streams WebSocket status
│       ├── services/        llm_service (real + mock), memory/constitution/auth services
│       ├── models/          Memory, Conversation, ConstitutionRule, MemoryCourtCase, AuditLog
│       ├── routers/         auth, chat, memory, constitution, court, health, ws
│       └── tasks/           Decay Arbiter scheduler (independent of user messages)
├── frontend/                 React 18 + TS + Vite + Tailwind + Framer Motion + D3 + Zustand
│   └── src/
│       ├── components/Chat/       ChatWindow, AgentPipelineViz, MemoryNegotiationCard
│       ├── components/Memory/     MemoryShelf, MemoryCard, MemoryGraph, HealthDashboard
│       ├── components/Constitution/ ConstitutionEditor
│       ├── components/Court/      MemoryCourt
│       └── components/Timeline/   RelationshipTimeline
└── docker-compose.yml        Postgres + Redis + backend + frontend, one command
```

## Running it

### Fastest path — no Docker, no API key, no signup

```bash
# Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, click **"Try the demo account"** — it's pre-seeded with
realistic memories, constitution rules, and a populated dashboard so there's no empty-state
demo awkwardness. Send a message and watch the five-agent pipeline light up.

### Docker Compose (production-shaped)

```bash
docker compose up --build
```
Backend on `:8000`, frontend on `:3000`, Postgres + Redis wired up.

### To use a real model instead of mock mode

In `backend/.env`:
```
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
LLM_MODEL=claude-sonnet-4-6
```
No other changes needed — every agent's prompt and JSON contract is provider-agnostic.

## What's a deliberate simplification (and the production path)

Being honest about scope, since a hackathon judge will ask:

- **Scheduler**: APScheduler runs in-process for the Decay Arbiter. Production would move
  this to Celery beat + a worker pool (the task signature already matches — see
  `app/tasks/decay_scheduler.py`).
- **Auth**: JWT + pbkdf2-sha256 password hashing is real, but there's no refresh-token
  rotation, rate limiting, or email verification — add before shipping.
- **Migrations**: tables are created via `create_all` on startup for demo simplicity;
  Alembic is the obvious next step and the models are already structured for it.
- **Memory Compression, Marketplace export (OMF/JSON), Sandbox simulation, Shared Memory
  Spaces**: designed and scoped in the case study (see below) but not wired into the API in
  this build — flagged here rather than silently left out.

## Case study & pitch

See [`docs/CASE_STUDY.md`](docs/CASE_STUDY.md) for the full 6-page write-up (problem framing,
design process, taxonomy grounding, architecture rationale, interface rationale, evaluation)
and [`docs/PITCH.md`](docs/PITCH.md) for the 10-minute demo script.
