import asyncio
import json
import re

from app.ai.llm_client import LLMClient, LLMError
from app.ai.local_rules import run_local_extraction
from app.ai.normalizer import clamp_confidence, normalize_node_name
from app.ai.prompt_builder import build_extraction_messages, build_json_repair_messages
from app.ai.validators import validate_node, validate_relation
from app.core.config import settings


async def run(
    course_name: str,
    resource_name: str,
    segments: list[dict],
    mode: str = "hybrid",
) -> tuple[dict, str | None]:
    segment_by_index = {seg["segment_index"]: seg for seg in segments}
    raw_nodes: list[dict] = []
    raw_relations: list[dict] = []
    error_message: str | None = None

    if mode in {"local", "hybrid"}:
        local = run_local_extraction(segments)
        raw_nodes.extend(local["nodes"])
        raw_relations.extend(local["relations"])

    if mode in {"llm", "hybrid"}:
        try:
            llm_result = await _run_llm(course_name, resource_name, segments)
            raw_nodes.extend(llm_result.get("nodes", []))
            raw_relations.extend(llm_result.get("relations", []))
        except (LLMError, json.JSONDecodeError) as exc:
            error_message = str(exc)
            if mode == "llm":
                raise

    nodes = [node for node in (validate_node(item, segment_by_index) for item in raw_nodes) if node]
    relations = [
        rel for rel in (validate_relation(item, segment_by_index) for item in raw_relations) if rel
    ]
    return {
        "nodes": _dedupe_nodes(nodes, segments),
        "relations": _dedupe_relations(relations),
    }, error_message


def run_sync(
    course_name: str, resource_name: str, segments: list[dict], mode: str = "hybrid"
) -> tuple[dict, str | None]:
    return asyncio.run(run(course_name, resource_name, segments, mode))


async def _run_llm(course_name: str, resource_name: str, segments: list[dict]) -> dict:
    client = LLMClient()
    batches = _batch_segments(segments)
    result = {"nodes": [], "relations": []}
    for batch_index, batch in enumerate(batches):
        messages = build_extraction_messages(course_name, resource_name, batch_index, batch)
        raw = await client.extract_knowledge_graph(messages)
        data = await _parse_json(raw, client)
        result["nodes"].extend(data.get("nodes", []))
        result["relations"].extend(data.get("relations", []))
    return result


async def _parse_json(raw: str, client: LLMClient) -> dict:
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


def _batch_segments(segments: list[dict]) -> list[list[dict]]:
    batches: list[list[dict]] = []
    current: list[dict] = []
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


def _dedupe_nodes(nodes: list[dict], segments: list[dict]) -> list[dict]:
    titles = {seg.get("title") for seg in segments if seg.get("title")}
    merged: dict[str, dict] = {}
    for node in nodes:
        key = normalize_node_name(node["name"])
        confidence = float(node["confidence"])
        if node["name"] in titles:
            confidence += 0.05
        if node["evidence_text"] in segments[node["source_segment_index"]]["content"]:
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


def _dedupe_relations(relations: list[dict]) -> list[dict]:
    merged: dict[tuple[str, str, str], dict] = {}
    for rel in relations:
        key = (
            normalize_node_name(rel["source"]),
            normalize_node_name(rel["target"]),
            rel["relation_type"],
        )
        if key not in merged or rel["confidence"] > merged[key]["confidence"]:
            merged[key] = rel
    return list(merged.values())
