import re
from typing import TypedDict

from app.core.config import settings

TITLE_RE = re.compile(
    r"^(第[一二三四五六七八九十\d]+[章节]|[一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\d+(?:\.\d+)*[\.、]?)\s*(.+)?$"
)


class TextSegment(TypedDict):
    segment_index: int
    title: str | None
    content: str
    position_label: str
    char_count: int


def clean_text(text: str) -> str:
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def split_text(text: str) -> list[TextSegment]:
    text = clean_text(text)
    if not text:
        return []
    blocks = [b.strip() for b in re.split(r"\n\s*\n", text) if b.strip()]
    segments: list[TextSegment] = []
    current: list[str] = []
    current_title: str | None = None

    def flush() -> None:
        nonlocal current, current_title
        content = "\n".join(current).strip()
        if content:
            segments.append(
                {
                    "segment_index": len(segments),
                    "title": current_title,
                    "content": content,
                    "position_label": current_title or f"片段 {len(segments) + 1}",
                    "char_count": len(content),
                }
            )
        current = []

    for block in blocks:
        first_line = block.splitlines()[0].strip()
        is_title = bool(TITLE_RE.match(first_line)) and len(first_line) <= 80
        current_len = sum(len(x) for x in current)
        if is_title and current:
            flush()
            current_title = first_line
        elif is_title:
            current_title = first_line
        if current_len + len(block) > settings.segment_max_chars and current:
            flush()
        current.append(block)
    flush()

    normalized: list[TextSegment] = []
    for seg in segments:
        content = seg["content"]
        if len(content) <= settings.segment_max_chars:
            seg["segment_index"] = len(normalized)
            normalized.append(seg)
            continue
        for start in range(0, len(content), settings.segment_max_chars):
            part = content[start : start + settings.segment_max_chars].strip()
            if part:
                part_number = start // settings.segment_max_chars + 1
                normalized.append(
                    {
                        "segment_index": len(normalized),
                        "title": seg["title"],
                        "content": part,
                        "position_label": f"{seg['position_label']} #{part_number}",
                        "char_count": len(part),
                    }
                )
    return normalized
