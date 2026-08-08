from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Ollama (default provider)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_TIMEOUT: float = 600.0   # seconds — local models can be slow
    LLM_MODEL: str = "gemma4"
    LLM_PROVIDER: str = "ollama"  # "ollama" | "anthropic" | "openrouter"

    # Legacy API keys (only needed if LLM_PROVIDER is changed away from ollama)
    ANTHROPIC_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""

    DATABASE_URL: str = "sqlite+aiosqlite:///./mnemo.db"

    JWT_SECRET: str = "change-this-in-production-please"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080

    DECAY_ARBITER_INTERVAL_HOURS: int = 6
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    class Config:
        env_file = ".env"


settings = Settings()
