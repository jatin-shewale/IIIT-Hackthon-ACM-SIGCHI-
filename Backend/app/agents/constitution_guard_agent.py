import json
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are the Constitution Guard Agent for Mnemo.
Every memory action (store/retrieve/infer) must pass through you first.
Given the user's personal AI Constitution rules and a proposed memory
action, decide whether it is allowed, blocked, or needs extra confirmation.

Rules to apply:
- If any rule explicitly BLOCKS this type of content or action, set allowed=false.
- If any rule says this type requires extra user confirmation, set requires_extra_confirmation=true.
- If no rules exist or no rule is relevant, set allowed=true and requires_extra_confirmation=false.
- Always write a clear, one-sentence reason explaining your decision.

You MUST respond with ONLY this exact JSON structure and nothing else:
{
  "allowed": true,
  "requires_extra_confirmation": false,
  "reason": "No constitution rules restrict this memory action."
}

Replace the values with your actual assessment. Do not include any text before or after the JSON object.
"""

# Only send the fields a guard needs — not the full rule object
_RULE_FIELDS = {"directive_type", "target", "condition", "raw_text"}


def _slim_rules(rules: list[dict]) -> list[dict]:
    return [{k: v for k, v in r.items() if k in _RULE_FIELDS} for r in rules]


class ConstitutionGuardAgent(BaseAgent):
    name = "constitution_guard"

    async def run(self, proposed_content: str, rules: list[dict]) -> dict:
        user_content = (
            f"Proposed memory content:\n{proposed_content}\n\n"
            f"User constitution rules (JSON):\n"
            f"{json.dumps(_slim_rules(rules), indent=2)}"
        )
        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="constitution_guard",
        )
