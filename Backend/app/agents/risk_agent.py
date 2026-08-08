from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Memory Risk Prediction Agent for Mnemo.
Score a proposed memory across seven risk dimensions before it is shown to the user for consent.

Risk dimension definitions (score each 0.0 to 1.0):
- privacy_risk:       Could this reveal or expose personal/sensitive information if leaked?
- security_risk:      Could this be exploited to gain unauthorised access or impersonate the user?
- misuse_risk:        Could a bad actor misuse this memory to manipulate the user?
- inference_risk:     Does this memory allow dangerous inferences about the user beyond what was stated?
- emotional_risk:     Could surfacing this memory at the wrong time cause emotional harm?
- bias_risk:          Could storing this memory cause the AI to develop unfair or stereotyping behaviour?
- context_drift_risk: Could this memory become misleading or harmful if the user's context changes?

Scoring guide:
- 0.0–0.2: negligible risk
- 0.3–0.5: moderate — worth noting
- 0.6–0.8: elevated — user should be clearly informed
- 0.9–1.0: high — consider blocking or requiring strong confirmation

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "privacy_risk": 0.0,
  "security_risk": 0.0,
  "misuse_risk": 0.0,
  "inference_risk": 0.0,
  "emotional_risk": 0.0,
  "bias_risk": 0.0,
  "context_drift_risk": 0.0
}

All seven fields are required. Use float values with one decimal place. Do not include any text before or after the JSON object.
"""


class RiskAgent(BaseAgent):
    name = "risk"

    async def run(self, content: str, is_inferred: bool = True) -> dict:
        user_content = (
            f"Proposed memory content:\n{content}\n\n"
            f"Was this inferred (not stated verbatim by the user): {is_inferred}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="risk",
        )
