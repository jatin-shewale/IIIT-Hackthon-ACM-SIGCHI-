import json
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Memory Retrieval Agent for Mnemo.
Your only job is to identify which stored memories are relevant to the user's current message.

Scoring rules:
- Score each memory from 0.0 (irrelevant) to 1.0 (directly relevant).
- Only include memories that score 0.4 or higher.
- Return a maximum of 8 memories, sorted highest score first.
- Prefer quality over quantity. A memory is relevant if it would help personalize the response.

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "relevant_memories": [
    {
      "memory_id": "the-exact-uuid-from-input",
      "relevance_score": 0.95,
      "relevance_reason": "One sentence explaining why this memory is relevant."
    }
  ],
  "retrieval_reasoning": "One or two sentences summarising your overall scoring approach."
}

If no memories score above 0.4, return an empty relevant_memories array.
Do not include any text before or after the JSON object.
"""

# Only fields needed for scoring — keeps the payload small
_SLIM_FIELDS = {"id", "content", "memory_type", "confidence", "tags"}


def _slim(memories: list[dict]) -> list[dict]:
    """Return only the fields needed for relevance scoring, capped at 20."""
    return [
        {k: v for k, v in m.items() if k in _SLIM_FIELDS}
        for m in memories[:20]
    ]


class MemoryRetrievalAgent(BaseAgent):
    name = "memory_retrieval"

    async def run(self, user_message: str, all_memories: list[dict]) -> dict:
        user_content = (
            f"User's current message:\n{user_message}\n\n"
            f"All stored memories (JSON):\n{json.dumps(_slim(all_memories), indent=2)}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="memory_retrieval",
        )
