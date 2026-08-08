import json
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Context Builder Agent for Mnemo.
You receive a list of relevant memories (each with a relevance_score) and build a
personalised context package for the Response Agent.

Classify each memory into exactly one category:
- "direct_reference_memories": relevance_score >= 0.7 — the response may explicitly reference this.
- "silent_influence_memories": relevance_score 0.4–0.69 — use to shape tone and depth only, never mention directly.
- "avoid_memories": any memory that is sensitive, emotionally risky, or would feel invasive if referenced.

Write personalization_notes as a short, practical instruction (2–3 sentences max) telling
the Response Agent how to adjust its tone, vocabulary, or depth for this user.

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "context_package": {
    "direct_reference_memories": [],
    "silent_influence_memories": [],
    "avoid_memories": [],
    "personalization_notes": "Practical tone and depth guidance for the response agent."
  }
}

Each array item must be the full memory object as received in input. Do not add new keys.
Do not include any text before or after the JSON object.
"""


class ContextBuilderAgent(BaseAgent):
    name = "context_builder"

    async def run(self, relevant_memories: list[dict]) -> dict:
        user_content = (
            f"Relevant memories with scores (JSON):\n"
            f"{json.dumps(relevant_memories, indent=2)}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="context_builder",
        )
