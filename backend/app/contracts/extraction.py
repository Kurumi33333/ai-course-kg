from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, field_validator

from app.domain.constants import DEFAULT_EXTRACTION_MODE
from app.domain.statuses import CandidateStatus, ExtractionTaskStatus


class ReviewCandidateFilterStatus(StrEnum):
    PENDING = CandidateStatus.PENDING.value
    ACCEPTED = CandidateStatus.ACCEPTED.value
    REJECTED = CandidateStatus.REJECTED.value


class ExtractionStartRequest(BaseModel):
    mode: str = DEFAULT_EXTRACTION_MODE.value


class ExtractionTaskRead(BaseModel):
    id: int
    course_id: int
    resource_id: int
    mode: str
    status: ExtractionTaskStatus
    prompt_version: str | None
    model_name: str | None
    error_message: str | None
    progress_done: int | None = None
    progress_total: int | None = None
    progress_partial: float | None = None
    progress_note: str | None = None
    candidate_node_count: int = 0
    candidate_relation_count: int = 0
    pending_candidate_node_count: int = 0
    pending_candidate_relation_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ReviewCounts(BaseModel):
    pending: int = 0
    accepted: int = 0
    rejected: int = 0


class ReviewSummary(BaseModel):
    course_id: int
    counts: ReviewCounts
    node_counts: ReviewCounts
    relation_counts: ReviewCounts
    tasks: list[ExtractionTaskRead]


class CandidateNodeRead(BaseModel):
    id: int
    task_id: int
    course_id: int
    resource_id: int
    source_segment_id: int | None
    name: str
    type: str
    chapter: str | None
    description: str | None
    keywords: list[str] | None
    keywords_text: str | None
    confidence: float
    evidence_text: str | None
    status: CandidateStatus
    final_node_id: int | None
    reviewed_by: int | None
    reviewed_at: datetime | None
    edited_payload: dict[str, object] | None
    review_note: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CandidateRelationRead(BaseModel):
    id: int
    task_id: int
    course_id: int
    resource_id: int
    source_segment_id: int | None
    source_name: str
    target_name: str
    relation_type: str
    confidence: float
    evidence_text: str | None
    status: CandidateStatus
    final_relation_id: int | None
    reviewed_by: int | None
    reviewed_at: datetime | None
    edited_payload: dict[str, object] | None
    review_note: str | None
    auto_created_nodes: list[dict[str, object]] | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CandidateNodeEdit(BaseModel):
    name: str
    type: str
    chapter: str | None = None
    description: str | None = None
    keywords: list[str] | None = None
    evidence_text: str | None = None
    review_note: str | None = None

    @field_validator(
        "name", "chapter", "description", "evidence_text", "review_note", mode="before"
    )
    @classmethod
    def strip_optional_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class CandidateRelationEdit(BaseModel):
    source_name: str
    target_name: str
    relation_type: str
    confidence: float | None = None
    evidence_text: str | None = None
    review_note: str | None = None

    @field_validator(
        "source_name", "target_name", "relation_type", "evidence_text", "review_note", mode="before"
    )
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class RejectRequest(BaseModel):
    review_note: str | None = None


class BulkAcceptRequest(BaseModel):
    min_confidence: float = 0.85
    include_nodes: bool = True
    include_relations: bool = True


class BulkAcceptFailure(BaseModel):
    candidate_id: int
    reason: str


class BulkAcceptResponse(BaseModel):
    accepted_nodes: int
    accepted_relations: int
    failed_nodes: list[BulkAcceptFailure]
    failed_relations: list[BulkAcceptFailure]


class LLMStatus(BaseModel):
    """Whether the LLM provider is configured. Never carries the API key."""

    enabled: bool
    configured: bool
    provider_host: str | None = None
    model: str | None = None
    missing: list[str] = []


class LLMTestResult(BaseModel):
    ok: bool
    latency_ms: int | None = None
    message: str
