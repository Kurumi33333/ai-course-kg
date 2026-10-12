"""Deterministic fallbacks for natural language search intent parsing."""

import re

from .constants import SearchIntent


def infer_search_intent(query: str) -> str:
    if "之前" in query or "前置" in query or "先学" in query:
        return SearchIntent.PREREQUISITE_SEARCH.value
    if "之后" in query or "后续" in query:
        return SearchIntent.SUCCESSOR_SEARCH.value
    if "相关" in query:
        return SearchIntent.RELATED_SEARCH.value
    if "应用" in query or "用于" in query:
        return SearchIntent.APPLICATION_SEARCH.value
    return SearchIntent.KEYWORD_SEARCH.value


def strip_search_question(query: str) -> str:
    original = query.strip()
    normalized = original.strip("？?。！!，, ")

    for marker in ("之前", "之后"):
        if marker in normalized:
            normalized = normalized.split(marker, maxsplit=1)[0]
            break

    normalized = re.sub(r"^(?:请问|什么是|学习|学)", "", normalized)
    normalized = re.sub(r"(?:的)?(?:应用|相关概念|有哪些|是什么|有什么|什么|内容)$", "", normalized)
    return normalized.strip() or original
