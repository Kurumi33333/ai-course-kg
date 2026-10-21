import asyncio
import json
import re
from collections.abc import Callable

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

HYBRID_FALLBACK_CONFIDENCE_CAP = 0.5

# (batches done, batches total, share of the current batch generated, live note),
# reported while the LLM works through a resource.
ProgressCallback = Callable[[int, int, float, str], None]


async def run(
    course_name: str,
    resource_name: str,
    segments: list[SegmentPayload],
    mode: str = DEFAULT_EXTRACTION_MODE.value,
    on_progress: ProgressCallback | None = None,
) -> tuple[ExtractionResult, str | None]:
    segment_by_index = {seg["segment_index"]: seg for seg in segments}
    raw_nodes: list[object] = []
    raw_relations: list[object] = []
    error_message: str | None = None

    local: dict[str, list[object]] = {"nodes": [], "relations": []}
    if mode in {ExtractionMode.LOCAL.value, ExtractionMode.HYBRID.value}:
        local = run_local_extraction(segments)

    llm_succeeded = False
    if mode in {ExtractionMode.LLM.value, ExtractionMode.HYBRID.value}:
        # Hybrid: the rules pre-read the text and only hand the LLM hints to judge.
        hints = local if mode == ExtractionMode.HYBRID.value else None
        try:
            llm_result = await _run_llm(
                course_name, resource_name, segments, hints, on_progress
            )
            raw_nodes.extend(llm_result["nodes"])
            raw_relations.extend(llm_result["relations"])
            llm_succeeded = True
        except (LLMError, json.JSONDecodeError) as exc:
            error_message = str(exc)
            if mode == ExtractionMode.LLM.value:
                raise

    if not llm_succeeded:
        # Local mode, or hybrid fallback. The fallback is unjudged, so cap its confidence.
        cap = HYBRID_FALLBACK_CONFIDENCE_CAP if mode == ExtractionMode.HYBRID.value else None
        for item in [*local["nodes"], *local["relations"]]:
            if cap is not None and isinstance(item, dict):
                item["confidence"] = min(float(item.get("confidence", cap)), cap)
        raw_nodes.extend(local["nodes"])
        raw_relations.extend(local["relations"])

    nodes = [node for node in (validate_node(item, segment_by_index) for item in raw_nodes) if node]
    relations = [
        rel for rel in (validate_relation(item, segment_by_index) for item in raw_relations) if rel
    ]
    merged_nodes = _dedupe_nodes(nodes, segment_by_index)
    excluded = {normalize_node_name(course_name), normalize_node_name(resource_name)}
    excluded.add(normalize_node_name(resource_name.rsplit(".", 1)[0]))
    excluded.discard("")
    resolved = _resolve_relations(relations, merged_nodes, segment_by_index, excluded)
    return {
        "nodes": [
            node for node in merged_nodes if normalize_node_name(node["name"]) not in excluded
        ],
        "relations": _dedupe_relations(resolved),
    }, error_message


def run_sync(
    course_name: str,
    resource_name: str,
    segments: list[SegmentPayload],
    mode: str = DEFAULT_EXTRACTION_MODE.value,
    on_progress: ProgressCallback | None = None,
) -> tuple[ExtractionResult, str | None]:
    return asyncio.run(run(course_name, resource_name, segments, mode, on_progress))


async def _run_llm(
    course_name: str,
    resource_name: str,
    segments: list[SegmentPayload],
    hints: dict[str, list[object]] | None = None,
    on_progress: ProgressCallback | None = None,
) -> dict[str, list[object]]:
    client = LLMClient()
    batches = _batch_segments(segments)
    result: dict[str, list[object]] = {"nodes": [], "relations": []}
    if on_progress:
        on_progress(0, len(batches), 0.0, "正在阅读资料，等待模型开始分析…")
    for batch_index, batch in enumerate(batches):
        messages = build_extraction_messages(
            course_name, resource_name, batch_index, batch, _batch_hints(hints, batch)
        )
        if on_progress:
            expected = _expected_output_chars(batch)

            def on_chunk(
                answer: str, thought: str, done: int = batch_index, size: int = expected
            ) -> None:
                on_progress(
                    done, len(batches), min(len(answer) / size, 0.95), _live_note(answer, thought)
                )

            raw = await client.extract_knowledge_graph(messages, on_chunk)
        else:
            raw = await client.extract_knowledge_graph(messages)
        data = await _parse_json(raw, client)
        result["nodes"].extend(_candidate_values(data, "nodes"))
        result["relations"].extend(_candidate_values(data, "relations"))
        if on_progress:
            on_progress(batch_index + 1, len(batches), 0.0, "本批分析完成，校验中…")
    return result


NAME_PATTERN = re.compile(r'"name"\s*:\s*"([^"]{1,40})"')


def _live_note(answer: str, thought: str) -> str:
    """What the model is visibly doing right now: its reasoning stream, else found items."""
    if thought and not answer:
        return "思考：" + thought.strip()[-120:]
    names = NAME_PATTERN.findall(answer)
    if not names:
        return "模型正在组织输出…"
    return f"已识别 {len(names)} 个知识点：" + "、".join(names[-3:])


def _expected_output_chars(batch: list[SegmentPayload]) -> int:
    """Rough size of the model's JSON answer, only used to pace the progress bar."""
    source_chars = sum(len(seg["content"]) for seg in batch)
    return max(4000, min(int(source_chars * 3), 12000))


async def _parse_json(raw: str, client: LLMClient) -> object:
    for candidate in [raw, _extract_json_object(raw)]:
        if candidate:
            try:
                return json.loads(candidate)
            except json.JSONDecodeError:
                pass
    salvaged = _salvage_truncated_json(raw)
    if salvaged is not None:
        return salvaged
    repaired = await client.repair_json(build_json_repair_messages(raw))
    return json.loads(repaired)


def _salvage_truncated_json(raw: str) -> object | None:
    """Keep the complete items of an output cut off mid-JSON (e.g. by the token limit)."""
    start = raw.find("{")
    if start < 0:
        return None
    text = raw[start:]
    for end in range(len(text) - 1, 0, -1):
        if text[end] != "}":
            continue
        for tail in ("]}", '],"relations":[]}', "}]}"):
            try:
                data = json.loads(text[: end + 1] + tail)
            except json.JSONDecodeError:
                continue
            if as_json_object(data) is not None:
                return data
    return None


def _batch_hints(
    hints: dict[str, list[object]] | None, batch: list[SegmentPayload]
) -> dict[str, list[dict[str, object]]] | None:
    if not hints:
        return None
    indexes = {seg["segment_index"] for seg in batch}

    def pick(items: list[object], fields: tuple[str, ...]) -> list[dict[str, object]]:
        return [
            {key: item[key] for key in fields if key in item}
            for item in items
            if isinstance(item, dict) and item.get("source_segment_index") in indexes
        ]

    return {
        "nodes": pick(hints["nodes"], ("name", "type", "source_segment_index")),
        "relations": pick(
            hints["relations"], ("source", "target", "relation_type", "source_segment_index")
        ),
    }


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
        # "进程控制块（PCB）" and "进程控制块" from different batches are one node.
        key = _node_key(node["name"])
        confidence = float(node["confidence"])
        if node["name"] in titles:
            confidence += 0.05
        if node["evidence_text"] in segment_by_index[node["source_segment_index"]]["content"]:
            confidence += 0.05
        node["confidence"] = clamp_confidence(confidence)
        if key not in merged or node["confidence"] > merged[key]["confidence"]:
            # Keep the longer spelling, which carries the abbreviation.
            if key in merged and len(merged[key]["name"]) > len(node["name"]):
                node["name"] = merged[key]["name"]
            merged[key] = node
        else:
            existing = merged[key]
            existing["keywords"] = sorted(
                set((existing.get("keywords") or []) + (node.get("keywords") or []))
            )
    return list(merged.values())



def _resolve_relations(
    relations: list[RelationCandidate],
    nodes: list[NodeCandidate],
    segment_by_index: dict[int, SegmentPayload],
    excluded_names: set[str],
) -> list[RelationCandidate]:
    """Point relation ends at the extracted nodes they mean, and drop ends that are not knowledge.

    The model often writes "时间片轮转" for the node "时间片轮转（RR）", or hangs relations on the
    course/document name. Unresolved ends that are not even in the source text are invented.
    """
    lookup: dict[str, str] = {}
    for node in nodes:
        name = node["name"]
        key = normalize_node_name(name)
        lookup.setdefault(key, name)
        bare = re.sub(r"\(.*?\)", "", key).strip()
        if bare:
            lookup.setdefault(bare, name)
        for abbreviation in re.findall(r"\((.*?)\)", key):
            if abbreviation.strip():
                lookup.setdefault(abbreviation.strip(), name)
    resolved: list[RelationCandidate] = []
    for rel in relations:
        ends: list[str] = []
        for end in (rel["source"], rel["target"]):
            key = normalize_node_name(end)
            bare = re.sub(r"\(.*?\)", "", key).strip()
            if key in excluded_names or bare in excluded_names:
                break
            match = lookup.get(key) or lookup.get(bare)
            if match is None:
                content = segment_by_index[rel["source_segment_index"]]["content"]
                if end not in content:
                    break
                rel["confidence"] = clamp_confidence(float(rel["confidence"]) - 0.1)
                match = end
            ends.append(match)
        if len(ends) != 2 or ends[0] == ends[1]:
            continue
        rel["source"], rel["target"] = ends
        resolved.append(rel)
    return resolved

def _node_key(name: str) -> str:
    key = normalize_node_name(name)
    return re.sub(r"\(.*?\)", "", key).strip() or key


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
