"""Transaction-scoped persistence helpers for formal knowledge entities."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.constants import KnowledgeNodeType
from app.domain.knowledge_text import keywords_text
from app.models.knowledge import KnowledgeNode, KnowledgeRelation


def find_course_node_by_name(db: Session, course_id: int, name: str) -> KnowledgeNode | None:
    return db.scalar(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == course_id,
            KnowledgeNode.name == name,
        )
    )


def find_or_create_min_node(
    db: Session,
    course_id: int,
    name: str,
    user_id: int | None,
    source_resource_id: int | None,
    source_candidate_id: int | None,
) -> tuple[KnowledgeNode, bool]:
    node = find_course_node_by_name(db, course_id, name)
    if node:
        return node, False
    node = build_knowledge_node(
        course_id=course_id,
        name=name,
        node_type=KnowledgeNodeType.CONCEPT.value,
        chapter=None,
        description=None,
        keywords=[],
        evidence_text=None,
        user_id=user_id,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=True,
    )
    db.add(node)
    db.flush()
    return node, True


def build_knowledge_node(
    *,
    course_id: int,
    name: str,
    node_type: str,
    chapter: str | None,
    description: str | None,
    keywords: list[str] | None,
    evidence_text: str | None,
    user_id: int | None,
    created_by_ai: bool = False,
    source_resource_id: int | None = None,
    source_candidate_id: int | None = None,
) -> KnowledgeNode:
    return KnowledgeNode(
        course_id=course_id,
        name=name,
        type=node_type,
        chapter=chapter,
        description=description,
        keywords=keywords or [],
        keywords_text=keywords_text(keywords),
        evidence_text=evidence_text,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
        created_by=user_id,
        updated_by=user_id,
    )


def build_knowledge_relation(
    *,
    course_id: int,
    source_node_id: int,
    target_node_id: int,
    relation_type: str,
    confidence: float | None,
    evidence_text: str | None,
    user_id: int | None,
    created_by_ai: bool = False,
    source_resource_id: int | None = None,
    source_candidate_id: int | None = None,
) -> KnowledgeRelation:
    return KnowledgeRelation(
        course_id=course_id,
        source_node_id=source_node_id,
        target_node_id=target_node_id,
        relation_type=relation_type,
        confidence=confidence,
        evidence_text=evidence_text,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
        created_by=user_id,
        updated_by=user_id,
    )
