from collections.abc import Mapping

from app.ai.json_utils import as_json_array, as_json_object
from app.ai.normalizer import clamp_confidence
from app.ai.types import NodeCandidate, RelationCandidate
from app.domain.constants import NODE_TYPES, RELATION_TYPES


def validate_node(
    raw: object, segment_by_index: Mapping[int, Mapping[str, object]]
) -> NodeCandidate | None:
    candidate = as_json_object(raw)
    if candidate is None:
        return None

    name = _text(candidate.get("name"))
    node_type = _text(candidate.get("type"))
    evidence = _text(candidate.get("evidence_text"))
    segment_index = candidate.get("source_segment_index")
    if not name or len(name) > 255 or node_type not in NODE_TYPES or not evidence:
        return None
    if not isinstance(segment_index, int) or isinstance(segment_index, bool):
        return None
    segment = segment_by_index.get(segment_index)
    if segment is None:
        return None
    confidence = clamp_confidence(candidate.get("confidence", 0))
    content = segment.get("content")
    if not isinstance(content, str):
        return None
    if evidence not in content:
        return None
    if len(name) > 40:
        confidence = clamp_confidence(confidence - 0.1)
    keywords_value = as_json_array(candidate.get("keywords"))
    keywords = (
        [keyword.strip() for keyword in keywords_value if isinstance(keyword, str)]
        if keywords_value is not None
        else []
    )
    return {
        "name": name,
        "type": node_type,
        "chapter": _optional_text(candidate.get("chapter")),
        "description": _optional_text(candidate.get("description")),
        "keywords": keywords,
        "confidence": confidence,
        "evidence_text": evidence,
        "source_segment_index": segment_index,
    }


def validate_relation(
    raw: object, segment_by_index: Mapping[int, Mapping[str, object]]
) -> RelationCandidate | None:
    candidate = as_json_object(raw)
    if candidate is None:
        return None

    source = _text(candidate.get("source") or candidate.get("source_name"))
    target = _text(candidate.get("target") or candidate.get("target_name"))
    relation_type = _text(candidate.get("relation_type"))
    evidence = _text(candidate.get("evidence_text"))
    segment_index = candidate.get("source_segment_index")
    if (
        not source
        or not target
        or source == target
        or relation_type not in RELATION_TYPES
        or not evidence
    ):
        return None
    if not isinstance(segment_index, int) or isinstance(segment_index, bool):
        return None
    segment = segment_by_index.get(segment_index)
    if segment is None:
        return None
    content = segment.get("content")
    if not isinstance(content, str):
        return None
    if evidence not in content:
        return None
    confidence = clamp_confidence(candidate.get("confidence", 0))
    return {
        "source": source,
        "target": target,
        "relation_type": relation_type,
        "confidence": confidence,
        "evidence_text": evidence,
        "source_segment_index": segment_index,
    }


def _text(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _optional_text(value: object) -> str | None:
    return value.strip() if isinstance(value, str) else None
