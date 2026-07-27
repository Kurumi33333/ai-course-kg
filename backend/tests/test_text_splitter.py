from app.core.config import settings
from app.utils.text_splitter import clean_text, split_text


def test_clean_text_normalizes_whitespace() -> None:
    assert clean_text("  第一行\r\n\r\n\r\n第二\t 行  ") == "第一行\n\n第二 行"


def test_split_text_preserves_titles_and_contiguous_indexes() -> None:
    text = """第一章 基础
机器学习是人工智能的重要分支。

第二章 算法
梯度下降用于优化模型。"""

    segments = split_text(text)

    assert [segment["segment_index"] for segment in segments] == list(range(len(segments)))
    assert segments[0]["title"] == "第一章 基础"
    assert segments[1]["title"] == "第二章 算法"


def test_split_text_chunks_oversized_content(monkeypatch) -> None:
    monkeypatch.setattr(settings, "segment_max_chars", 20)

    segments = split_text("这是一段需要被切分的长文本。" * 5)

    assert len(segments) > 1
    assert all(segment["char_count"] <= 20 for segment in segments)
    assert [segment["segment_index"] for segment in segments] == list(range(len(segments)))
