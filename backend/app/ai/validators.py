from app.ai.normalizer import clamp_confidence
from app.schemas.common import NODE_TYPES, RELATION_TYPES


def validate_node(raw: dict, segment_by_index: dict[int, dict]) -> dict | None:
    name = str(raw.get("name") or "").strip()
    node_type = str(raw.get("type") or "").strip()
    evidence = str(raw.get("evidence_text") or "").strip()
    segment_index = raw.get("source_segment_index")
    if not name or len(name) > 255 or node_type not in NODE_TYPES or not evidence:
        return None
    if segment_index not in segment_by_index:
        return None
    confidence = clamp_confidence(raw.get("confidence", 0))
    content = segment_by_index[segment_index]["content"]
    if evidence not in content:
        return None
    if len(name) > 40:
        confidence = clamp_confidence(confidence - 0.1)
    return {
        "name": name,
        "type": node_type,
        "chapter": raw.get("chapter"),
        "description": raw.get("description"),
        "keywords": raw.get("keywords") if isinstance(raw.get("keywords"), list) else [],
        "confidence": confidence,
        "evidence_text": evidence,
        "source_segment_index": segment_index,
    }


def validate_relation(raw: dict, segment_by_index: dict[int, dict]) -> dict | None:
    source = str(raw.get("source") or raw.get("source_name") or "").strip()
    target = str(raw.get("target") or raw.get("target_name") or "").strip()
    relation_type = str(raw.get("relation_type") or "").strip()
    evidence = str(raw.get("evidence_text") or "").strip()
    segment_index = raw.get("source_segment_index")
    if (
        not source
        or not target
        or source == target
        or relation_type not in RELATION_TYPES
        or not evidence
    ):
        return None
    if segment_index not in segment_by_index:
        return None
    content = segment_by_index[segment_index]["content"]
    if evidence not in content:
        return None
    confidence = clamp_confidence(raw.get("confidence", 0))
    return {
        "source": source,
        "target": target,
        "relation_type": relation_type,
        "confidence": confidence,
        "evidence_text": evidence,
        "source_segment_index": segment_index,
    }
