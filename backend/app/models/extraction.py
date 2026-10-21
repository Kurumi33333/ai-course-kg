from datetime import datetime

from sqlalchemy import (
    JSON,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.domain.statuses import CandidateStatus, ExtractionTaskStatus


class ExtractionTask(Base):
    __tablename__ = "extraction_tasks"
    __table_args__ = (
        Index("idx_tasks_course_id", "course_id"),
        Index("idx_tasks_resource_id", "resource_id"),
        Index("idx_tasks_status", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    resource_id: Mapped[int] = mapped_column(
        ForeignKey("course_resources.id", ondelete="CASCADE"), nullable=False
    )
    mode: Mapped[str] = mapped_column(String(32), nullable=False, default="hybrid")
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=ExtractionTaskStatus.PENDING.value
    )
    prompt_version: Mapped[str | None] = mapped_column(String(64))
    model_name: Mapped[str | None] = mapped_column(String(255))
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    started_at: Mapped[datetime | None] = mapped_column(DateTime)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime)
    error_message: Mapped[str | None] = mapped_column(Text)
    progress_done: Mapped[int | None] = mapped_column(Integer)
    progress_total: Mapped[int | None] = mapped_column(Integer)
    progress_partial: Mapped[float | None] = mapped_column(Float)
    progress_note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class ExtractionCandidateNode(Base):
    __tablename__ = "extraction_candidate_nodes"
    __table_args__ = (
        Index("idx_candidate_nodes_task_id", "task_id"),
        Index("idx_candidate_nodes_course_id", "course_id"),
        Index("idx_candidate_nodes_status", "status"),
        Index("idx_candidate_nodes_name", "name"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    task_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_tasks.id", ondelete="CASCADE"), nullable=False
    )
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    resource_id: Mapped[int] = mapped_column(
        ForeignKey("course_resources.id", ondelete="CASCADE"), nullable=False
    )
    source_segment_id: Mapped[int | None] = mapped_column(
        ForeignKey("resource_segments.id", ondelete="SET NULL")
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    chapter: Mapped[str | None] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    keywords: Mapped[list[str] | None] = mapped_column(JSON)
    keywords_text: Mapped[str | None] = mapped_column(String(1000))
    confidence: Mapped[float] = mapped_column(Numeric(5, 4), nullable=False, default=0)
    evidence_text: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=CandidateStatus.PENDING.value
    )
    final_node_id: Mapped[int | None] = mapped_column(
        ForeignKey("knowledge_nodes.id", ondelete="SET NULL")
    )
    reviewed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime)
    edited_payload: Mapped[dict[str, object] | None] = mapped_column(JSON)
    review_note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class ExtractionCandidateRelation(Base):
    __tablename__ = "extraction_candidate_relations"
    __table_args__ = (
        Index("idx_candidate_relations_task_id", "task_id"),
        Index("idx_candidate_relations_course_id", "course_id"),
        Index("idx_candidate_relations_status", "status"),
        Index("idx_candidate_relations_source_target", "source_name", "target_name"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    task_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_tasks.id", ondelete="CASCADE"), nullable=False
    )
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    resource_id: Mapped[int] = mapped_column(
        ForeignKey("course_resources.id", ondelete="CASCADE"), nullable=False
    )
    source_segment_id: Mapped[int | None] = mapped_column(
        ForeignKey("resource_segments.id", ondelete="SET NULL")
    )
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    target_name: Mapped[str] = mapped_column(String(255), nullable=False)
    relation_type: Mapped[str] = mapped_column(String(32), nullable=False)
    confidence: Mapped[float] = mapped_column(Numeric(5, 4), nullable=False, default=0)
    evidence_text: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=CandidateStatus.PENDING.value
    )
    final_relation_id: Mapped[int | None] = mapped_column(
        ForeignKey("knowledge_relations.id", ondelete="SET NULL")
    )
    reviewed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime)
    edited_payload: Mapped[dict[str, object] | None] = mapped_column(JSON)
    review_note: Mapped[str | None] = mapped_column(Text)
    auto_created_nodes: Mapped[list[dict[str, object]] | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
