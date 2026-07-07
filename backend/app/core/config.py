from functools import lru_cache

from pydantic import ConfigDict, Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "AI Course Knowledge Graph"
    env: str = "development"
    database_url: str = "mysql+pymysql://root:password@localhost:3306/course_kg"
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440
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

    model_config = ConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
