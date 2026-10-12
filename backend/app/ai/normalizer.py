import re
from typing import Any


def normalize_node_name(name: str) -> str:
    name = name.strip().strip("《》“”\"'`.,，。；;：:")
    name = name.replace("（", "(").replace("）", ")")
    name = re.sub(r"\s+", " ", name)
    return name.lower()


def clamp_confidence(value: Any) -> float:
    try:
        confidence = float(value)
    except (TypeError, ValueError):
        confidence = 0.0
    return max(0.0, min(1.0, round(confidence, 4)))
