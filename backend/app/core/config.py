from functools import lru_cache
from typing import Self

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AI Course Knowledge Graph"
    env: str = "development"
    database_url: str = "sqlite:///./course_kg.db"
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    upload_dir: str = "uploads"
    max_upload_size_mb: int = 20
    segment_min_chars: int = 800
    segment_max_chars: int = 1500
    extraction_batch_size: int = 4
    extraction_batch_max_chars: int = 6000
    bulk_accept_min_confidence: float = 0.85
    learning_path_max_depth: int = 5
    llm_enabled: bool = True
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = ""
    llm_temperature: float = 0.2
    llm_max_tokens: int = 4096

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
        if self.env.lower() not in {"development", "test"} and self.jwt_secret_key == "change-me":
            raise ValueError("JWT_SECRET_KEY must be configured outside development and test")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
