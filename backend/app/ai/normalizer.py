import re
from typing import Any


def normalize_node_name(name: str) -> str:
    name = name.strip().strip("《》“”\"'`.,，。；;：:")
    name = name.replace("（", "(").replace("）", ")")
    name = re.sub(r"\s+", " ", name)
    return name.lower()


def keywords_text(keywords: list[str] | None) -> str | None:
    if not keywords:
        return None
    deduped: list[str] = []
    seen: set[str] = set()
    for item in keywords:
        value = item.strip()
        if value and value not in seen:
            seen.add(value)
            deduped.append(value)
    return ",".join(deduped) if deduped else None


def clamp_confidence(value: Any) -> float:
    try:
        confidence = float(value)
    except (TypeError, ValueError):
        confidence = 0.0
    return max(0.0, min(1.0, round(confidence, 4)))
