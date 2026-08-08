from app.services.llm_service import llm_service


class BaseAgent:
    """Every Mnemo agent has exactly one job and one JSON contract."""
    name: str = "base"

    async def run(self, **kwargs) -> dict:
        raise NotImplementedError
