import asyncio

import pytest

from app.ai import extraction_pipeline as pipeline
from app.ai.llm_client import LLMError
from app.ai.prompt_builder import build_extraction_messages
from app.ai.types import SegmentPayload

TEXT = "栈是一种后进先出的线性表。学习栈和队列之前需要先掌握线性表。"
SEGMENTS: list[SegmentPayload] = [
    {"segment_index": 0, "title": "栈", "content": TEXT, "position_label": "1"}
]
LLM_NODE = {
    "name": "栈",
    "type": "概念",
    "chapter": None,
    "description": "后进先出的线性表",
    "keywords": [],
    "confidence": 0.9,
    "evidence_text": "栈是一种后进先出的线性表",
    "source_segment_index": 0,
}


def run(mode: str = "hybrid"):
    return asyncio.run(pipeline.run("数据结构", "ds.txt", SEGMENTS, mode))


def test_hybrid_gives_rule_hints_to_the_llm_and_uses_only_its_judgement(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: dict[str, object] = {}

    async def fake_llm(_course, _resource, _segments, hints=None, _on_progress=None):
        seen["hints"] = hints
        return {"nodes": [LLM_NODE], "relations": []}

    monkeypatch.setattr(pipeline, "_run_llm", fake_llm)
    result, warning = run()

    assert warning is None
    assert [node["name"] for node in result["nodes"]] == ["栈"]
    assert isinstance(seen["hints"], dict)
    assert seen["hints"]["nodes"] or seen["hints"]["relations"]


def test_hybrid_falls_back_to_capped_rule_results_when_the_llm_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def broken(*_args, **_kwargs):
        raise LLMError("boom")

    monkeypatch.setattr(pipeline, "_run_llm", broken)
    result, warning = run()

    assert warning == "boom"
    assert result["nodes"]
    assert all(node["confidence"] <= 0.6 for node in result["nodes"])


def test_hints_only_appear_in_the_prompt_when_present() -> None:
    plain = build_extraction_messages("课", "r", 0, SEGMENTS)[1]["content"]
    hinted = build_extraction_messages(
        "课", "r", 0, SEGMENTS, {"nodes": [{"name": "栈"}], "relations": []}
    )[1]["content"]

    assert "规则引擎预抽取线索" not in plain
    assert "规则引擎预抽取线索" in hinted
    assert '"栈"' in hinted


def test_truncated_llm_output_keeps_the_complete_items() -> None:
    raw = (
        '{"nodes":[{"name":"栈","type":"概念"},{"name":"队列","type":"概念"},{"name":"半截'
    )
    data = pipeline._salvage_truncated_json(raw)

    assert data is not None
    assert [node["name"] for node in data["nodes"]] == ["栈", "队列"]


def test_unrecoverable_output_is_not_salvaged() -> None:
    assert pipeline._salvage_truncated_json("not json at all") is None


def test_llm_run_reports_progress_per_batch(monkeypatch: pytest.MonkeyPatch) -> None:
    class FakeClient:
        async def extract_knowledge_graph(self, _messages, on_chunk=None):
            if on_chunk:
                on_chunk('{"name": "栈"}', '')
            return '{"nodes": [], "relations": []}'

    monkeypatch.setattr(pipeline, "LLMClient", FakeClient)
    monkeypatch.setattr(pipeline.settings, "extraction_batch_size", 1)
    segments: list[SegmentPayload] = [
        {"segment_index": i, "title": "t", "content": "内容", "position_label": str(i)}
        for i in range(3)
    ]
    calls: list[tuple[int, int, float, str]] = []
    asyncio.run(
        pipeline._run_llm(
            "课", "r.txt", segments, None, lambda d, t, p, n: calls.append((d, t, p, n))
        )
    )

    assert [(c[0], c[1], round(c[2], 3)) for c in calls] == [
        (0, 3, 0.0), (0, 3, 0.003), (1, 3, 0.0), (1, 3, 0.003), (2, 3, 0.0), (2, 3, 0.003),
        (3, 3, 0.0),
    ]
    assert "已识别 1 个知识点：栈" in calls[1][3]
