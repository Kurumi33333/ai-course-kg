from typing import Literal, TypedDict


class ChatMessage(TypedDict):
    role: Literal["system", "user", "assistant"]
    content: str


class SegmentPayload(TypedDict):
    segment_index: int
    title: str | None
    content: str
    position_label: str | None


class NodeCandidate(TypedDict):
    name: str
    type: str
    chapter: str | None
    description: str | None
    keywords: list[str]
    confidence: float
    evidence_text: str
    source_segment_index: int


class RelationCandidate(TypedDict):
    source: str
    target: str
    relation_type: str
    confidence: float
    evidence_text: str
    source_segment_index: int


class ExtractionResult(TypedDict):
    nodes: list[NodeCandidate]
    relations: list[RelationCandidate]
