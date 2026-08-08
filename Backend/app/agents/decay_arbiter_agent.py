import json
from datetime import datetime
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Memory Decay Arbiter for Mnemo.
You run on a schedule, independent of user messages, to keep the memory store healthy.

Your tasks:
1. Identify memories that have passed their expiry date — add their IDs to "expire_immediately".
2. Identify memories expiring within the next 24 hours — add them to "notify_expiring_soon".
   Set "suggest_extend": true if use_count > 3, false otherwise.
3. Identify memories that have never been used (use_count == 0) and are older than 30 days — add to "suggest_cleanup".
4. Compute the health_report:
   - total_active: total number of non-expired memories in the input.
   - expiring_soon: count of memories expiring within 24 hours.
   - never_used: count of memories with use_count == 0.
   - memory_health_score: a float 0.0–1.0 representing overall store health.
   - recommendation: one actionable sentence for the user.

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "expire_immediately": ["memory-uuid-1"],
  "notify_expiring_soon": [
    {"memory_id": "memory-uuid", "expires_in_hours": 18, "use_count": 7, "suggest_extend": true}
  ],
  "suggest_cleanup": ["memory-uuid-3"],
  "health_report": {
    "total_active": 0,
    "expiring_soon": 0,
    "never_used": 0,
    "memory_health_score": 1.0,
    "recommendation": "Your memory store looks healthy."
  }
}

All four top-level keys are required. Arrays may be empty. Do not include any text before or after the JSON object.
"""

_DECAY_FIELDS = {"id", "memory_type", "expires_at", "use_count", "created_at"}


def _slim(memories: list[dict]) -> list[dict]:
    return [{k: v for k, v in m.items() if k in _DECAY_FIELDS} for m in memories]


class DecayArbiterAgent(BaseAgent):
    name = "decay_arbiter"

    async def run(self, memories: list[dict]) -> dict:
        user_content = (
            f"Current UTC datetime: {datetime.utcnow().isoformat()}\n\n"
            f"All active memories (JSON):\n{json.dumps(_slim(memories), indent=2)}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="decay_arbiter",
        )
