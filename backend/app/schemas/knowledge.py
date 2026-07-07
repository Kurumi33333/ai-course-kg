from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class NodePayload(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    type: str
    chapter: str | None = None
    description: str | None = None
    keywords: list[str] | None = None
    evidence_text: str | None = None


class NodeUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    type: str | None = None
    chapter: str | None = None
    description: str | None = None
    keywords: list[str] | None = None
    evidence_text: str | None = None


class NodeRead(NodePayload):
    id: int
    course_id: int
    keywords_text: str | None
    source_resource_id: int | None
    source_candidate_id: int | None
    created_by_ai: bool
    created_by: int | None
    updated_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RelationPayload(BaseModel):
    source_node_id: int
    target_node_id: int
    relation_type: str
    confidence: float | None = None
    evidence_text: str | None = None


class RelationUpdate(BaseModel):
    source_node_id: int | None = None
    target_node_id: int | None = None
    relation_type: str | None = None
    confidence: float | None = None
    evidence_text: str | None = None


class RelationRead(RelationPayload):
    id: int
    course_id: int
    source_resource_id: int | None
    source_candidate_id: int | None
    created_by_ai: bool
    created_by: int | None
    updated_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NodeDetail(NodeRead):
    prerequisites: list[NodeRead] = []
    successors: list[NodeRead] = []
    related: list[NodeRead] = []
    applications: list[NodeRead] = []
    contains: list[NodeRead] = []
    contained_by: list[NodeRead] = []
