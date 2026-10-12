import asyncio

import pytest

from app.ai.llm_client import LLMClient, LLMError
from app.domain.search_intent import infer_search_intent, strip_search_question


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("学习神经网络之前需要学什么？", "神经网络"),
        ("机器学习之后有哪些内容?", "机器学习"),
        ("强化学习的应用", "强化学习"),
    ],
)
def test_strip_question_removes_long_tokens_before_short_tokens(
    query: str,
    expected: str,
) -> None:
    assert strip_search_question(query) == expected


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("神经网络需要先学什么", "prerequisite_search"),
        ("梯度下降之后学什么", "successor_search"),
        ("相关概念", "related_search"),
        ("用于图像分类", "application_search"),
        ("卷积神经网络", "keyword_search"),
    ],
)
def test_local_intent_rules(query: str, expected: str) -> None:
    assert infer_search_intent(query) == expected


def test_parse_search_intent_rejects_non_object_payload(monkeypatch) -> None:
    async def fake_chat(_messages: list[dict]) -> str:
        return "[]"

    client = LLMClient()
    monkeypatch.setattr(client, "_chat", fake_chat)

    with pytest.raises(LLMError, match="payload"):
        asyncio.run(client.parse_search_intent([]))
