from functools import lru_cache
from typing import Self

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "知序 · 课程知识图谱工作台"
    env: str = "production"
    database_url: str = "sqlite:///./course_kg.db"
    redis_url: str | None = None
    graph_cache_ttl_seconds: int = Field(default=30, ge=1, le=3600)
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440
    cors_origins: list[str] = [
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ]
    upload_dir: str = "uploads"
    max_upload_size_mb: int = 20
    segment_max_chars: int = 1500
    extraction_batch_size: int = 4
    extraction_batch_max_chars: int = 6000
    learning_path_max_depth: int = 5
    llm_enabled: bool = True
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = ""
    llm_temperature: float = 0.2
    llm_max_tokens: int = 8192
    # Reasoning models (e.g. deepseek-flash) can spend the whole budget thinking.
    # "disabled" sends thinking={"type":"disabled"}; empty sends nothing (provider default).
    llm_thinking: str = ""
    # Optional reasoning_effort for providers that support it (e.g. "low").
    llm_reasoning_effort: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def cors_origin_regex(self) -> str | None:
        if self.env.lower() == "development":
            return r"^http://(?:localhost|127\.0\.0\.1):\d+$"
        return None

    @model_validator(mode="after")
    def reject_insecure_production_secret(self) -> Self:
        self.env = self.env.lower()
        if self.env not in {"development", "test", "production"}:
            raise ValueError("ENV must be development, test, or production")

        if self.env == "production" and len(self.jwt_secret_key.encode("utf-8")) < 32:
            raise ValueError("JWT_SECRET_KEY must be at least 32 bytes in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
