import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_rejects_default_jwt_secret() -> None:
    with pytest.raises(ValidationError, match="JWT_SECRET_KEY must be configured"):
        Settings(env="production", jwt_secret_key="change-me")


def test_development_allows_local_default_jwt_secret() -> None:
    settings = Settings(env="development", jwt_secret_key="change-me")

    assert settings.jwt_secret_key == "change-me"
