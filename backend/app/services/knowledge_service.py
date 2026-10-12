from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.contracts.knowledge import NodePayload, NodeUpdate, RelationPayload, RelationUpdate
from app.core.redis_cache import invalidate_course_graph_cache
from app.domain.errors import conflict, not_found
from app.domain.knowledge_rules import (
    validate_node_fields,
    validate_relation_endpoints,
    validate_relation_type,
)
from app.domain.knowledge_text import keywords_text
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.services.course_service import get_course
from app.services.knowledge_persistence import (
    build_knowledge_node,
    build_knowledge_relation,
    find_course_node_by_name,
)
from app.services.knowledge_queries import course_relation_criteria
from app.services.query import count_rows, paginate_statement


def list_nodes(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[KnowledgeNode], int]:
    get_course(db, course_id)
    total = count_rows(db, KnowledgeNode, KnowledgeNode.course_id == course_id)
    items = db.scalars(
        paginate_statement(
            select(KnowledgeNode)
            .where(KnowledgeNode.course_id == course_id)
            .order_by(KnowledgeNode.id.desc()),
            page,
            page_size,
        )
    ).all()
    return list(items), total


def create_node(
    db: Session,
    course_id: int,
    payload: NodePayload,
    user_id: int | None,
    *,
    created_by_ai: bool = False,
    source_resource_id: int | None = None,
    source_candidate_id: int | None = None,
) -> KnowledgeNode:
    get_course(db, course_id)
    validate_node_fields(payload.name, payload.type)
    existing = find_course_node_by_name(db, course_id, payload.name)
    if existing:
        raise conflict("Duplicate node name in course", "DUPLICATE_NODE")
    node = build_knowledge_node(
        course_id=course_id,
        name=payload.name,
        node_type=payload.type,
        chapter=payload.chapter,
        description=payload.description,
        keywords=payload.keywords,
        evidence_text=payload.evidence_text,
        user_id=user_id,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
    )
    db.add(node)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if find_course_node_by_name(db, course_id, payload.name):
            raise conflict("Duplicate node name in course", "DUPLICATE_NODE") from exc
        raise
    db.refresh(node)
    invalidate_course_graph_cache(course_id)
    return node


def get_node(db: Session, node_id: int) -> KnowledgeNode:
    node = db.get(KnowledgeNode, node_id)
    if not node:
        raise not_found("Node not found", "NODE_NOT_FOUND")
    return node


def update_node(db: Session, node_id: int, payload: NodeUpdate, user_id: int) -> KnowledgeNode:
    node = get_node(db, node_id)
    data = payload.model_dump(exclude_unset=True)
    node_type = data.get("type", node.type)
    name = data.get("name", node.name)
    validate_node_fields(name, node_type)
    if name != node.name:
        existing = find_course_node_by_name(db, node.course_id, name)
        if existing:
            raise conflict("Duplicate node name in course", "DUPLICATE_NODE")
    for key, value in data.items():
        setattr(node, key, value)
    if "keywords" in data:
        node.keywords_text = keywords_text(data["keywords"])
    node.updated_by = user_id
    course_id = node.course_id
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        duplicate = find_course_node_by_name(db, course_id, name)
        if duplicate and duplicate.id != node_id:
            raise conflict("Duplicate node name in course", "DUPLICATE_NODE") from exc
        raise
    db.refresh(node)
    invalidate_course_graph_cache(course_id)
    return node


def delete_node(db: Session, node_id: int) -> None:
    node = get_node(db, node_id)
    course_id = node.course_id
    db.delete(node)
    db.commit()
    invalidate_course_graph_cache(course_id)


def list_relations(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[KnowledgeRelation], int]:
    get_course(db, course_id)
    criteria = course_relation_criteria(course_id)
    total = count_rows(db, KnowledgeRelation, *criteria)
    items = db.scalars(
        paginate_statement(
            select(KnowledgeRelation).where(*criteria).order_by(KnowledgeRelation.id.desc()),
            page,
            page_size,
        )
    ).all()
    return list(items), total


def create_relation(
    db: Session,
    course_id: int,
    payload: RelationPayload,
    user_id: int | None,
    *,
    created_by_ai: bool = False,
    source_resource_id: int | None = None,
    source_candidate_id: int | None = None,
) -> KnowledgeRelation:
    source = get_node(db, payload.source_node_id)
    target = get_node(db, payload.target_node_id)
    _validate_relation(course_id, source, target, payload.relation_type)
    existing = find_course_relation(
        db,
        course_id,
        payload.source_node_id,
        payload.target_node_id,
        payload.relation_type,
    )
    if existing:
        raise conflict("Duplicate relation in course", "DUPLICATE_RELATION")
    relation = build_knowledge_relation(
        course_id=course_id,
        source_node_id=payload.source_node_id,
        target_node_id=payload.target_node_id,
        relation_type=payload.relation_type,
        confidence=payload.confidence,
        evidence_text=payload.evidence_text,
        user_id=user_id,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
    )
    db.add(relation)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        duplicate = find_course_relation(
            db,
            course_id,
            payload.source_node_id,
            payload.target_node_id,
            payload.relation_type,
        )
        if duplicate:
            raise conflict("Duplicate relation in course", "DUPLICATE_RELATION") from exc
        raise
    db.refresh(relation)
    invalidate_course_graph_cache(course_id)
    return relation


def get_relation(db: Session, relation_id: int) -> KnowledgeRelation:
    relation = db.get(KnowledgeRelation, relation_id)
    if not relation:
        raise not_found("Relation not found", "RELATION_NOT_FOUND")
    return relation


def find_course_relation(
    db: Session,
    course_id: int,
    source_node_id: int,
    target_node_id: int,
    relation_type: str,
) -> KnowledgeRelation | None:
    return db.scalar(
        select(KnowledgeRelation).where(
            KnowledgeRelation.course_id == course_id,
            KnowledgeRelation.source_node_id == source_node_id,
            KnowledgeRelation.target_node_id == target_node_id,
            KnowledgeRelation.relation_type == relation_type,
        )
    )


def update_relation(
    db: Session, relation_id: int, payload: RelationUpdate, user_id: int
) -> KnowledgeRelation:
    relation = get_relation(db, relation_id)
    data = payload.model_dump(exclude_unset=True)
    source = get_node(db, data.get("source_node_id", relation.source_node_id))
    target = get_node(db, data.get("target_node_id", relation.target_node_id))
    relation_type = data.get("relation_type", relation.relation_type)
    _validate_relation(relation.course_id, source, target, relation_type)
    unique_values = (relation.course_id, source.id, target.id, relation_type)
    for key, value in data.items():
        setattr(relation, key, value)
    relation.updated_by = user_id
    course_id = relation.course_id
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        duplicate = find_course_relation(db, *unique_values)
        if duplicate and duplicate.id != relation_id:
            raise conflict("Duplicate relation in course", "DUPLICATE_RELATION") from exc
        raise
    db.refresh(relation)
    invalidate_course_graph_cache(course_id)
    return relation


def delete_relation(db: Session, relation_id: int) -> None:
    relation = get_relation(db, relation_id)
    course_id = relation.course_id
    db.delete(relation)
    db.commit()
    invalidate_course_graph_cache(course_id)


def _validate_relation(
    course_id: int, source: KnowledgeNode, target: KnowledgeNode, relation_type: str
) -> None:
    validate_relation_endpoints(
        course_id=course_id,
        source_course_id=source.course_id,
        target_course_id=target.course_id,
        source_node_id=source.id,
        target_node_id=target.id,
    )
    validate_relation_type(relation_type)
