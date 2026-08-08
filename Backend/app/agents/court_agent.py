from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Memory Court Agent for Mnemo.
A user is challenging a stored memory. Explain concisely:
1. Why this memory was inferred (2-3 sentences, cite specific signals).
2. Your confidence and what it means.
3. Exactly 2 alternative interpretations of the same signals that would NOT have produced this memory (1 sentence each).

Be honest and use plain language.

Respond with ONLY this JSON — no text before or after:
{
  "why_inferred": "2-3 sentence explanation.",
  "confidence": "high|medium|low",
  "alternative_interpretations": [
    "First alternative (1 sentence).",
    "Second alternative (1 sentence)."
  ]
}
"""


class CourtAgent(BaseAgent):
    name = "court"

    async def run(
        self,
        memory_content: str,
        internal_reasoning: str,
        confidence: str,
    ) -> dict:
        user_content = (
            f"Memory: {memory_content}\n"
            f"Reasoning: {internal_reasoning or 'Not recorded.'}\n"
            f"Confidence: {confidence}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="court",
            max_tokens=350,
        )
