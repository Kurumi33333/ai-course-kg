import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.ai.llm_client import LLMClient, LLMError
from app.core.config import settings
from tests.test_api_workflows import create_auth_context


@pytest.fixture
def unconfigured(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "llm_enabled", True)
    monkeypatch.setattr(settings, "llm_base_url", "")
    monkeypatch.setattr(settings, "llm_api_key", "")
    monkeypatch.setattr(settings, "llm_model", "")


@pytest.fixture
def deepseek(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "llm_enabled", True)
    monkeypatch.setattr(settings, "llm_base_url", "https://api.deepseek.com")
    monkeypatch.setattr(settings, "llm_api_key", "sk-secret-never-returned")
    monkeypatch.setattr(settings, "llm_model", "deepseek-chat")


def test_status_reports_missing_settings_without_secrets(
    client: TestClient,
    session_factory: sessionmaker[Session],
    unconfigured: None,
) -> None:
    auth = create_auth_context(client, session_factory, role="user", username="viewer")

    response = client.get("/api/extraction/llm", headers=auth.headers)

    assert response.status_code == 200
    assert response.json() == {
        "enabled": True,
        "configured": False,
        "provider_host": None,
        "model": None,
        "missing": ["LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"],
    }


def test_status_when_configured_never_leaks_the_key(
    client: TestClient,
    session_factory: sessionmaker[Session],
    deepseek: None,
) -> None:
    auth = create_auth_context(client, session_factory, role="user", username="viewer")

    response = client.get("/api/extraction/llm", headers=auth.headers)

    assert response.json()["configured"] is True
    assert response.json()["provider_host"] == "api.deepseek.com"
    assert response.json()["model"] == "deepseek-chat"
    assert "sk-secret" not in response.text


def test_test_endpoint_is_admin_only(
    client: TestClient,
    session_factory: sessionmaker[Session],
    deepseek: None,
) -> None:
    auth = create_auth_context(client, session_factory, role="user", username="student")

    response = client.post("/api/extraction/llm/test", headers=auth.headers)

    assert response.status_code == 403


def test_test_endpoint_explains_missing_configuration(
    client: TestClient,
    session_factory: sessionmaker[Session],
    unconfigured: None,
) -> None:
    auth = create_auth_context(client, session_factory, role="admin", username="root")

    response = client.post("/api/extraction/llm/test", headers=auth.headers)

    assert response.status_code == 200
    assert response.json()["ok"] is False
    assert "LLM_*" in response.json()["message"]


def test_test_endpoint_reports_latency_and_provider_failures(
    client: TestClient,
    session_factory: sessionmaker[Session],
    deepseek: None,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    auth = create_auth_context(client, session_factory, role="admin", username="root")

    async def healthy(_self: LLMClient) -> int:
        return 123

    monkeypatch.setattr(LLMClient, "ping", healthy)
    ok = client.post("/api/extraction/llm/test", headers=auth.headers).json()
    assert ok == {"ok": True, "latency_ms": 123, "message": "大模型连接正常。"}

    async def broken(_self: LLMClient) -> int:
        raise LLMError("Invalid LLM response: 401")

    monkeypatch.setattr(LLMClient, "ping", broken)
    failed = client.post("/api/extraction/llm/test", headers=auth.headers).json()
    assert failed["ok"] is False
    assert "401" in failed["message"]
    assert "sk-secret" not in failed["message"]
