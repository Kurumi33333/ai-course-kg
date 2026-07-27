from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class KnowledgeNode(Base):
    __tablename__ = "knowledge_nodes"
    __table_args__ = (
        UniqueConstraint("course_id", "name", name="uq_nodes_course_name"),
        Index("idx_nodes_course_id", "course_id"),
        Index("idx_nodes_type", "type"),
        Index("idx_nodes_name", "name"),
        Index("idx_nodes_keywords_text", "keywords_text"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    chapter: Mapped[str | None] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    keywords: Mapped[list[str] | None] = mapped_column(JSON)
    keywords_text: Mapped[str | None] = mapped_column(String(1000))
    source_resource_id: Mapped[int | None] = mapped_column(
        ForeignKey("course_resources.id", ondelete="SET NULL")
    )
    source_candidate_id: Mapped[int | None] = mapped_column(nullable=True)
    evidence_text: Mapped[str | None] = mapped_column(Text)
    created_by_ai: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    updated_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class KnowledgeRelation(Base):
    __tablename__ = "knowledge_relations"
    __table_args__ = (
        UniqueConstraint(
            "course_id",
            "source_node_id",
            "target_node_id",
            "relation_type",
            name="uq_relations_unique",
        ),
        Index("idx_relations_course_id", "course_id"),
        Index("idx_relations_source", "source_node_id"),
        Index("idx_relations_target", "target_node_id"),
        Index("idx_relations_type", "relation_type"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    source_node_id: Mapped[int] = mapped_column(
        ForeignKey("knowledge_nodes.id", ondelete="CASCADE"), nullable=False
    )
    target_node_id: Mapped[int] = mapped_column(
        ForeignKey("knowledge_nodes.id", ondelete="CASCADE"), nullable=False
    )
    relation_type: Mapped[str] = mapped_column(String(32), nullable=False)
    confidence: Mapped[float | None] = mapped_column(Numeric(5, 4))
    evidence_text: Mapped[str | None] = mapped_column(Text)
    source_resource_id: Mapped[int | None] = mapped_column(
        ForeignKey("course_resources.id", ondelete="SET NULL")
    )
    source_candidate_id: Mapped[int | None] = mapped_column(nullable=True)
    created_by_ai: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    updated_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
