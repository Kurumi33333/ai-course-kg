import re


def normalize_node_name(name: str) -> str:
    name = name.strip().strip("《》“”\"'`.,，。；;：:")
    name = name.replace("（", "(").replace("）", ")")
    name = re.sub(r"\s+", " ", name)
    return name.lower()


def keywords_text(keywords: list[str] | None) -> str | None:
    if not keywords:
        return None
    deduped = []
    seen = set()
    for item in keywords:
        value = item.strip()
        if value and value not in seen:
            seen.add(value)
            deduped.append(value)
    return ",".join(deduped) if deduped else None


def clamp_confidence(value: float) -> float:
    return max(0.0, min(1.0, round(float(value), 4)))
