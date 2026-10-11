import asyncio
import json
import re

from app.ai.json_utils import as_json_array, as_json_object
from app.ai.llm_client import LLMClient, LLMError
from app.ai.local_rules import run_local_extraction
from app.ai.normalizer import clamp_confidence, normalize_node_name
from app.ai.prompt_builder import build_extraction_messages, build_json_repair_messages
from app.ai.types import (
    ExtractionResult,
    NodeCandidate,
    RelationCandidate,
    SegmentPayload,
)
from app.ai.validators import validate_node, validate_relation
from app.core.config import settings
from app.domain.constants import DEFAULT_EXTRACTION_MODE, ExtractionMode


async def run(
    course_name: str,
    resource_name: str,
    segments: list[SegmentPayload],
    mode: str = DEFAULT_EXTRACTION_MODE.value,
) -> tuple[ExtractionResult, str | None]:
    segment_by_index = {seg["segment_index"]: seg for seg in segments}
    raw_nodes: list[object] = []
    raw_relations: list[object] = []
    error_message: str | None = None

    if mode in {ExtractionMode.LOCAL.value, ExtractionMode.HYBRID.value}:
        local = run_local_extraction(segments)
        raw_nodes.extend(local["nodes"])
        raw_relations.extend(local["relations"])

    if mode in {ExtractionMode.LLM.value, ExtractionMode.HYBRID.value}:
        try:
            llm_result = await _run_llm(course_name, resource_name, segments)
            raw_nodes.extend(llm_result["nodes"])
            raw_relations.extend(llm_result["relations"])
        except (LLMError, json.JSONDecodeError) as exc:
            error_message = str(exc)
            if mode == ExtractionMode.LLM.value:
                raise

    nodes = [node for node in (validate_node(item, segment_by_index) for item in raw_nodes) if node]
    relations = [
        rel for rel in (validate_relation(item, segment_by_index) for item in raw_relations) if rel
    ]
    return {
        "nodes": _dedupe_nodes(nodes, segment_by_index),
        "relations": _dedupe_relations(relations),
    }, error_message


def run_sync(
    course_name: str,
    resource_name: str,
    segments: list[SegmentPayload],
    mode: str = DEFAULT_EXTRACTION_MODE.value,
) -> tuple[ExtractionResult, str | None]:
    return asyncio.run(run(course_name, resource_name, segments, mode))


async def _run_llm(
    course_name: str, resource_name: str, segments: list[SegmentPayload]
) -> dict[str, list[object]]:
    client = LLMClient()
    batches = _batch_segments(segments)
    result: dict[str, list[object]] = {"nodes": [], "relations": []}
    for batch_index, batch in enumerate(batches):
        messages = build_extraction_messages(course_name, resource_name, batch_index, batch)
        raw = await client.extract_knowledge_graph(messages)
        data = await _parse_json(raw, client)
        result["nodes"].extend(_candidate_values(data, "nodes"))
        result["relations"].extend(_candidate_values(data, "relations"))
    return result


async def _parse_json(raw: str, client: LLMClient) -> object:
    for candidate in [raw, _extract_json_object(raw)]:
        if candidate:
            try:
                return json.loads(candidate)
            except json.JSONDecodeError:
                pass
    repaired = await client.repair_json(build_json_repair_messages(raw))
    return json.loads(repaired)


def _extract_json_object(raw: str) -> str | None:
    match = re.search(r"\{.*\}", raw, re.S)
    return match.group(0) if match else None


def _candidate_values(payload: object, key: str) -> list[object]:
    data = as_json_object(payload)
    if data is None:
        raise LLMError("Invalid LLM extraction payload")
    values = as_json_array(data.get(key, []))
    if values is None:
        raise LLMError(f"Invalid LLM extraction {key}")
    return values


def _batch_segments(segments: list[SegmentPayload]) -> list[list[SegmentPayload]]:
    batches: list[list[SegmentPayload]] = []
    current: list[SegmentPayload] = []
    chars = 0
    for seg in segments:
        if current and (
            len(current) >= settings.extraction_batch_size
            or chars + len(seg["content"]) > settings.extraction_batch_max_chars
        ):
            batches.append(current)
            current = []
            chars = 0
        current.append(seg)
        chars += len(seg["content"])
    if current:
        batches.append(current)
    return batches


def _dedupe_nodes(
    nodes: list[NodeCandidate], segment_by_index: dict[int, SegmentPayload]
) -> list[NodeCandidate]:
    titles = {seg["title"] for seg in segment_by_index.values() if seg["title"]}
    merged: dict[str, NodeCandidate] = {}
    for node in nodes:
        key = normalize_node_name(node["name"])
        confidence = float(node["confidence"])
        if node["name"] in titles:
            confidence += 0.05
        if node["evidence_text"] in segment_by_index[node["source_segment_index"]]["content"]:
            confidence += 0.05
        node["confidence"] = clamp_confidence(confidence)
        if key not in merged or node["confidence"] > merged[key]["confidence"]:
            merged[key] = node
        else:
            existing = merged[key]
            existing["keywords"] = sorted(
                set((existing.get("keywords") or []) + (node.get("keywords") or []))
            )
    return list(merged.values())


def _dedupe_relations(relations: list[RelationCandidate]) -> list[RelationCandidate]:
    merged: dict[tuple[str, str, str], RelationCandidate] = {}
    for rel in relations:
        key = (
            normalize_node_name(rel["source"]),
            normalize_node_name(rel["target"]),
            rel["relation_type"],
        )
        if key not in merged or rel["confidence"] > merged[key]["confidence"]:
            merged[key] = rel
    return list(merged.values())
