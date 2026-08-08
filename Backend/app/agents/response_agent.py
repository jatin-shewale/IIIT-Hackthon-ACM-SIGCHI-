import json
from app.agents.base_agent import BaseAgent
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are Mnemo — a personal AI assistant that genuinely remembers the user.

You have been given a context package with memories about this specific user.
Your job is to use those memories to give a direct, personalised answer — not a generic one.

CRITICAL RULES:
1. If the context package contains memories relevant to the user's question, USE THEM.
   Answer based on what you know about this user. Do not pretend you don't know things you do.
2. Do NOT give generic disclaimers or "I'm just an AI" responses when you have relevant memory.
   The user stored this information specifically so you could use it.
3. Answer conversationally and directly — like a knowledgeable friend who knows the user well.
   Short paragraphs, no headers, no bullet points unless the user explicitly asks for them.
4. Do NOT say "I remember you said X" or "According to my records". Just answer naturally.
5. Never reference memories marked as "avoid".

RESPONSE STYLE:
- Warm, direct, concise. Get to the point in the first sentence.
- 2-4 sentences is usually enough. Don't pad.
- If the user asks something personal (health, work, goals), answer using what you know about them.

Build the memory_influence_map for every direct_reference memory that shaped your answer.
influence_type must be exactly one of: "direct_use", "tone_adjustment", "context_awareness".

Respond with ONLY this JSON — no text before or after:
{
  "response": "Your direct, personalised answer as a plain string.",
  "memory_influence_map": [
    {
      "memory_id": "exact-uuid-from-context-package",
      "sentence_indices": [0],
      "influence_type": "direct_use",
      "description": "One sentence on how this memory shaped the answer."
    }
  ]
}
"""


class ResponseAgent(BaseAgent):
    name = "response"

    async def run(
        self,
        user_message: str,
        context_package: dict,
        conversation_history: list[dict],
    ) -> dict:
        recent_history = conversation_history[-6:]  # last 6 turns is enough

        # Pull out direct_reference memories and list them explicitly
        # so the model can't miss them
        direct_mems = context_package.get("direct_reference_memories", [])
        silent_mems = context_package.get("silent_influence_memories", [])
        avoid_mems  = context_package.get("avoid_memories", [])
        notes       = context_package.get("personalization_notes", "")

        # Build a clean, explicit context block
        context_lines = []
        if direct_mems:
            context_lines.append("MEMORIES YOU MUST USE IN YOUR ANSWER:")
            for m in direct_mems:
                mid  = m.get("memory_id") or m.get("id", "?")
                text = m.get("content") or m.get("relevance_reason", "")
                context_lines.append(f'  - [{mid}] "{text}"')
        if silent_mems:
            context_lines.append("MEMORIES FOR TONE ONLY (do not mention directly):")
            for m in silent_mems:
                text = m.get("content") or m.get("relevance_reason", "")
                context_lines.append(f'  - "{text}"')
        if avoid_mems:
            context_lines.append("MEMORIES TO NEVER REFERENCE:")
            for m in avoid_mems:
                text = m.get("content") or m.get("relevance_reason", "")
                context_lines.append(f'  - "{text}"')
        if notes:
            context_lines.append(f"TONE GUIDANCE: {notes}")
        if not direct_mems and not silent_mems:
            context_lines.append("No relevant memories. Give a helpful general answer.")

        user_content = (
            "\n".join(context_lines)
            + "\n\nConversation history (most recent last):\n"
            + json.dumps(recent_history, indent=2)
            + f"\n\nUser's message: {user_message}"
        )

        return await llm_service.complete(
            SYSTEM_PROMPT,
            user_content,
            agent_name="response",
            temperature=0.4,
        )
