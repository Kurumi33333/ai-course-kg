import pytest

from app.domain.knowledge_text import keywords_text


@pytest.mark.parametrize(
    ("keywords", "expected"),
    [
        ([" 图谱 ", "AI", "图谱", ""], "图谱,AI"),
        (None, None),
        ([], None),
        ([" ", "\t"], None),
    ],
)
def test_keywords_text_trims_skips_empty_and_deduplicates(
    keywords: list[str] | None,
    expected: str | None,
) -> None:
    assert keywords_text(keywords) == expected
