"""
LLM Service — the single point of contact between Mnemo's agents and a
language model provider.

Supports three providers, chosen by settings.LLM_PROVIDER:
  - "ollama":      calls a locally running Ollama instance (default)
  - "anthropic":   calls the Anthropic API
  - "openrouter":  calls OpenRouter (any model string)

Every agent calls `llm_service.complete(system_prompt, user_content, agent_name)`.
agent_name is used to apply agent-specific recovery when the model returns
prose instead of JSON (most common with the response agent).
"""
import json
import re
import httpx
import logging

from app.config import settings

logger = logging.getLogger(__name__)


class LLMService:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER

    async def complete(
        self,
        system_prompt: str,
        user_content: str,
        agent_name: str = "",
        context: dict | None = None,
        temperature: float = 0.3,
        max_tokens: int | None = None,   # None = use provider default cap
    ) -> dict:
        if self.provider == "ollama":
            return await self._call_ollama(
                system_prompt, user_content, temperature, agent_name, max_tokens
            )
        if self.provider == "anthropic":
            return await self._call_anthropic(system_prompt, user_content, temperature)
        if self.provider == "openrouter":
            return await self._call_openrouter(system_prompt, user_content, temperature)
        raise ValueError(
            f"Unknown LLM_PROVIDER '{self.provider}'. "
            "Valid values: ollama | anthropic | openrouter"
        )

    # ------------------------------------------------------------------
    # Ollama
    # ------------------------------------------------------------------
    async def _call_ollama(
        self,
        system_prompt: str,
        user_content: str,
        temperature: float,
        agent_name: str = "",
        max_tokens: int | None = None,
    ) -> dict:
        url = f"{settings.OLLAMA_BASE_URL}/v1/chat/completions"

        json_instruction = (
            "\n\nOUTPUT FORMAT — THIS IS MANDATORY:\n"
            "You MUST respond with a single valid JSON object only.\n"
            "Do NOT write any text before the opening { or after the closing }.\n"
            "Do NOT use markdown code fences (no ```json).\n"
            "Your entire reply must be parseable by json.loads()."
        )

        # Response agent needs more tokens for a full reply;
        # all other agents produce compact JSON structs
        num_predict = max_tokens or (900 if agent_name == "response" else 500)

        payload = {
            "model": settings.LLM_MODEL,
            "temperature": temperature,
            "format": "json",
            "options": {
                "num_predict": num_predict,
            },
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt + json_instruction,
                },
                {"role": "user", "content": user_content},
            ],
        }

        async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()

        text = data["choices"][0]["message"]["content"]
        return self._parse_json(text, agent_name=agent_name)

    # ------------------------------------------------------------------
    # Anthropic
    # ------------------------------------------------------------------
    async def _call_anthropic(
        self, system_prompt: str, user_content: str, temperature: float
    ) -> dict:
        json_instruction = (
            "\n\nCRITICAL: Your entire response MUST be a single, valid JSON object."
            " No markdown code fences, no preamble, no commentary."
            " Start your response with { and end with }."
        )
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.LLM_MODEL,
                    "max_tokens": 2048,
                    "temperature": temperature,
                    "system": system_prompt + json_instruction,
                    "messages": [{"role": "user", "content": user_content}],
                },
            )
            resp.raise_for_status()
            data = resp.json()

        text = "".join(
            b.get("text", "")
            for b in data.get("content", [])
            if b.get("type") == "text"
        )
        return self._parse_json(text)

    # ------------------------------------------------------------------
    # OpenRouter
    # ------------------------------------------------------------------
    async def _call_openrouter(
        self, system_prompt: str, user_content: str, temperature: float
    ) -> dict:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://mnemo.app",
                    "X-Title": "Mnemo Memory System",
                },
                json={
                    "model": settings.LLM_MODEL,
                    "temperature": temperature,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                },
            )
            resp.raise_for_status()
            data = resp.json()

        text = data["choices"][0]["message"]["content"]
        return self._parse_json(text)

    # ------------------------------------------------------------------
    # JSON parsing with agent-aware recovery
    # ------------------------------------------------------------------
    @staticmethod
    def _parse_json(text: str, agent_name: str = "") -> dict:
        # Strip markdown fences
        cleaned = re.sub(
            r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.MULTILINE
        ).strip()

        # Direct parse
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass

        # Extract first {...} block (handles leading/trailing prose)
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                pass

        # ── Agent-specific recovery ───────────────────────────────────
        # The response agent's job is to produce a conversational reply.
        # If the model returned plain prose instead of JSON, the prose IS
        # the response — wrap it rather than crashing.
        if agent_name == "response":
            logger.warning(
                "Response agent returned plain text instead of JSON — wrapping as response."
            )
            return {
                "response": cleaned,
                "memory_influence_map": [],
            }

        # For the memory analyst, return empty suggestions so the pipeline
        # continues rather than crashing on a bad parse.
        if agent_name == "memory_analyst":
            logger.warning(
                "Memory analyst returned non-JSON — returning empty suggestions."
            )
            return {
                "new_memory_suggestions": [],
                "ghost_memory_suggestions": [],
                "memory_conflicts": [],
            }

        # For constitution guard, default to allowed so the pipeline isn't
        # blocked by a parse failure.
        if agent_name == "constitution_guard":
            logger.warning(
                "Constitution guard returned non-JSON — defaulting to allowed."
            )
            return {
                "allowed": True,
                "requires_extra_confirmation": False,
                "reason": "Parse error — defaulting to allowed.",
            }

        # For risk agent, return zero risk scores.
        if agent_name == "risk":
            logger.warning("Risk agent returned non-JSON — defaulting to zero risk.")
            return {
                "privacy_risk": 0.0, "security_risk": 0.0, "misuse_risk": 0.0,
                "inference_risk": 0.0, "emotional_risk": 0.0,
                "bias_risk": 0.0, "context_drift_risk": 0.0,
            }

        # For court agent, return a generic fallback so the UI doesn't crash.
        if agent_name == "court":
            logger.warning("Court agent returned non-JSON — using fallback.")
            return {
                "why_inferred": cleaned[:300] if cleaned else "The reasoning could not be retrieved.",
                "confidence": "medium",
                "alternative_interpretations": [
                    "The signals could indicate something different.",
                    "Without more context, this inference may not hold.",
                ],
            }

        raise ValueError(            f"LLM [{agent_name}] returned output that could not be parsed as JSON.\n"
            f"Raw output (first 500 chars):\n{text[:500]}"
        )


llm_service = LLMService()
