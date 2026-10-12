import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_rejects_default_jwt_secret() -> None:
    with pytest.raises(ValidationError, match="JWT_SECRET_KEY must be at least 32 bytes"):
        Settings(env="production", jwt_secret_key="change-me")


def test_development_allows_local_default_jwt_secret() -> None:
    settings = Settings(env="development", jwt_secret_key="change-me")

    assert settings.jwt_secret_key == "change-me"


def test_production_rejects_short_jwt_secret() -> None:
    with pytest.raises(ValidationError, match="at least 32 bytes"):
        Settings(env="production", jwt_secret_key="production-secret")


def test_production_accepts_long_configured_jwt_secret() -> None:
    settings = Settings(env="production", jwt_secret_key="test-key-with-more-than-32-bytes-long")

    assert settings.env == "production"


def test_missing_environment_and_secret_fail_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ENV", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValidationError, match="JWT_SECRET_KEY"):
        Settings(_env_file=None)  # pyright: ignore[reportCallIssue]
