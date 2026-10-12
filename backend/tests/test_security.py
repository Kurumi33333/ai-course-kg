from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.core.security import create_access_token, decode_access_token
from app.main import app, create_app


def test_access_token_round_trips_subject_and_expiration() -> None:
    token = create_access_token(42)

    payload = jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )

    assert payload["sub"] == "42"
    assert payload["exp"] > datetime.now(UTC).timestamp()
    assert decode_access_token(token) == payload


def test_decode_access_token_rejects_invalid_and_expired_tokens() -> None:
    expired_token = jwt.encode(
        {"sub": "42", "exp": datetime.now(UTC) - timedelta(minutes=1)},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    assert decode_access_token("not-a-jwt") is None
    assert decode_access_token(expired_token) is None


def test_test_mode_does_not_expose_api_docs() -> None:
    assert app.docs_url is None
    assert app.redoc_url is None
    assert app.openapi_url is None


def test_production_application_does_not_expose_api_docs() -> None:
    production_app = create_app(
        Settings(env="production", jwt_secret_key="test-production-key-with-32-bytes-or-more")
    )

    assert production_app.docs_url is None
    assert production_app.redoc_url is None
    assert production_app.openapi_url is None


def test_development_application_keeps_api_docs_available() -> None:
    development_app = create_app(Settings(env="development", jwt_secret_key="change-me"))

    assert development_app.docs_url == "/docs"
    assert development_app.redoc_url == "/redoc"
    assert development_app.openapi_url == "/openapi.json"


def test_api_responses_include_security_headers(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert response.headers["permissions-policy"] == "camera=(), microphone=(), geolocation=()"
    assert "default-src 'none'" in response.headers["content-security-policy"]
