import json

from app.ai.prompts import (
    HINTS_USER_PROMPT_TEMPLATE,
    JSON_REPAIR_SYSTEM_PROMPT,
    JSON_REPAIR_USER_PROMPT_TEMPLATE,
    KNOWLEDGE_EXTRACTION_SYSTEM_PROMPT,
    KNOWLEDGE_EXTRACTION_USER_PROMPT_TEMPLATE,
    SEARCH_INTENT_SYSTEM_PROMPT,
    SEARCH_INTENT_USER_PROMPT_TEMPLATE,
)
from app.ai.types import ChatMessage, SegmentPayload


def build_segments_text(segments: list[SegmentPayload]) -> str:
    parts: list[str] = []
    for seg in segments:
        parts.append(
            "\n".join(
                [
                    f"segment_index: {seg['segment_index']}",
                    f"title: {seg.get('title') or ''}",
                    f"position_label: {seg.get('position_label') or ''}",
                    f"content: {seg['content']}",
                ]
            )
        )
    return "\n\n---\n\n".join(parts)


def build_hints_text(hints: dict[str, list[dict[str, object]]] | None) -> str:
    if not hints or not (hints.get("nodes") or hints.get("relations")):
        return ""
    return HINTS_USER_PROMPT_TEMPLATE.format(
        hints_json=json.dumps(hints, ensure_ascii=False, separators=(",", ":"))
    )


def build_extraction_messages(
    course_name: str,
    resource_name: str,
    batch_index: int,
    segments: list[SegmentPayload],
    hints: dict[str, list[dict[str, object]]] | None = None,
) -> list[ChatMessage]:
    return [
        {"role": "system", "content": KNOWLEDGE_EXTRACTION_SYSTEM_PROMPT},
        {
            "role": "user",
            "content": KNOWLEDGE_EXTRACTION_USER_PROMPT_TEMPLATE.format(
                course_name=course_name,
                resource_name=resource_name,
                batch_index=batch_index,
                segments_text=build_segments_text(segments),
                hints_text=build_hints_text(hints),
            ),
        },
    ]


def build_json_repair_messages(raw_output: str) -> list[ChatMessage]:
    return [
        {"role": "system", "content": JSON_REPAIR_SYSTEM_PROMPT},
        {"role": "user", "content": JSON_REPAIR_USER_PROMPT_TEMPLATE.format(raw_output=raw_output)},
    ]


def build_search_intent_messages(query: str) -> list[ChatMessage]:
    return [
        {"role": "system", "content": SEARCH_INTENT_SYSTEM_PROMPT},
        {"role": "user", "content": SEARCH_INTENT_USER_PROMPT_TEMPLATE.format(query=query)},
    ]
