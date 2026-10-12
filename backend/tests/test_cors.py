from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_development_allows_vite_fallback_port() -> None:
    dev_app = create_app(Settings(env="development", jwt_secret_key="change-me"))
    dev_client = TestClient(dev_app)
    response = dev_client.options(
        "/api/auth/login",
        headers={
            "Origin": "http://localhost:5174",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5174"


def test_production_does_not_enable_localhost_port_regex() -> None:
    settings = Settings(
        env="production",
        jwt_secret_key="production-secret-that-is-at-least-32-bytes-long",
    )

    assert settings.cors_origin_regex is None
