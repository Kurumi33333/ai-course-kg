import pytest

from app.ai.normalizer import clamp_confidence, keywords_text, normalize_node_name
from app.ai.validators import validate_node, validate_relation


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        (-0.5, 0.0),
        (0.87654, 0.8765),
        (2, 1.0),
        ("0.75", 0.75),
        ("high", 0.0),
        (None, 0.0),
    ],
)
def test_clamp_confidence_handles_untrusted_llm_values(raw: object, expected: float) -> None:
    assert clamp_confidence(raw) == expected


def test_normalize_node_name_and_keywords_are_stable() -> None:
    assert normalize_node_name(" 《神经 网络（基础）》 ") == "神经 网络(基础)"
    assert keywords_text([" 图谱 ", "AI", "图谱", ""]) == "图谱,AI"


def test_validate_node_rejects_evidence_missing_from_source() -> None:
    segments = {0: {"content": "机器学习包括监督学习。"}}
    candidate = {
        "name": "强化学习",
        "type": "概念",
        "evidence_text": "强化学习依赖奖励信号。",
        "source_segment_index": 0,
        "confidence": 0.95,
    }

    assert validate_node(candidate, segments) is None


def test_validate_relation_requires_valid_source_evidence() -> None:
    segments = {0: {"content": "理解神经网络之前需要掌握梯度下降。"}}
    candidate = {
        "source": "梯度下降",
        "target": "神经网络",
        "relation_type": "前置关系",
        "evidence_text": "理解神经网络之前需要掌握梯度下降。",
        "source_segment_index": 0,
        "confidence": "0.9",
    }

    validated = validate_relation(candidate, segments)

    assert validated is not None
    assert validated["confidence"] == 0.9
