from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.normalizer import keywords_text
from app.core.errors import bad_request, conflict, not_found
from app.models.course import Course
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.schemas.common import NODE_TYPES, RELATION_TYPES
from app.schemas.knowledge import NodePayload, NodeUpdate, RelationPayload, RelationUpdate
from app.services.query import count_rows


def list_nodes(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[KnowledgeNode], int]:
    _require_course(db, course_id)
    total = count_rows(db, KnowledgeNode, KnowledgeNode.course_id == course_id)
    items = db.scalars(
        select(KnowledgeNode)
        .where(KnowledgeNode.course_id == course_id)
        .order_by(KnowledgeNode.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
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
    _require_course(db, course_id)
    _validate_node_payload(payload.name, payload.type)
    existing = db.scalar(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == course_id, KnowledgeNode.name == payload.name
        )
    )
    if existing:
        raise conflict("Duplicate node name in course", "DUPLICATE_NODE")
    node = KnowledgeNode(
        course_id=course_id,
        name=payload.name,
        type=payload.type,
        chapter=payload.chapter,
        description=payload.description,
        keywords=payload.keywords or [],
        keywords_text=keywords_text(payload.keywords),
        evidence_text=payload.evidence_text,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
        created_by=user_id,
        updated_by=user_id,
    )
    db.add(node)
    db.commit()
    db.refresh(node)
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
    _validate_node_payload(name, node_type)
    if name != node.name:
        existing = db.scalar(
            select(KnowledgeNode).where(
                KnowledgeNode.course_id == node.course_id, KnowledgeNode.name == name
            )
        )
        if existing:
            raise conflict("Duplicate node name in course", "DUPLICATE_NODE")
    for key, value in data.items():
        setattr(node, key, value)
    if "keywords" in data:
        node.keywords_text = keywords_text(data["keywords"])
    node.updated_by = user_id
    db.commit()
    db.refresh(node)
    return node


def delete_node(db: Session, node_id: int) -> None:
    node = get_node(db, node_id)
    db.delete(node)
    db.commit()


def list_relations(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[KnowledgeRelation], int]:
    _require_course(db, course_id)
    total = count_rows(db, KnowledgeRelation, KnowledgeRelation.course_id == course_id)
    items = db.scalars(
        select(KnowledgeRelation)
        .where(KnowledgeRelation.course_id == course_id)
        .order_by(KnowledgeRelation.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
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
    existing = db.scalar(
        select(KnowledgeRelation).where(
            KnowledgeRelation.course_id == course_id,
            KnowledgeRelation.source_node_id == payload.source_node_id,
            KnowledgeRelation.target_node_id == payload.target_node_id,
            KnowledgeRelation.relation_type == payload.relation_type,
        )
    )
    if existing:
        raise conflict("Duplicate relation in course", "DUPLICATE_RELATION")
    relation = KnowledgeRelation(
        course_id=course_id,
        source_node_id=payload.source_node_id,
        target_node_id=payload.target_node_id,
        relation_type=payload.relation_type,
        confidence=payload.confidence,
        evidence_text=payload.evidence_text,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=created_by_ai,
        created_by=user_id,
        updated_by=user_id,
    )
    db.add(relation)
    db.commit()
    db.refresh(relation)
    return relation


def get_relation(db: Session, relation_id: int) -> KnowledgeRelation:
    relation = db.get(KnowledgeRelation, relation_id)
    if not relation:
        raise not_found("Relation not found", "RELATION_NOT_FOUND")
    return relation


def update_relation(
    db: Session, relation_id: int, payload: RelationUpdate, user_id: int
) -> KnowledgeRelation:
    relation = get_relation(db, relation_id)
    data = payload.model_dump(exclude_unset=True)
    source = get_node(db, data.get("source_node_id", relation.source_node_id))
    target = get_node(db, data.get("target_node_id", relation.target_node_id))
    relation_type = data.get("relation_type", relation.relation_type)
    _validate_relation(relation.course_id, source, target, relation_type)
    for key, value in data.items():
        setattr(relation, key, value)
    relation.updated_by = user_id
    db.commit()
    db.refresh(relation)
    return relation


def delete_relation(db: Session, relation_id: int) -> None:
    relation = get_relation(db, relation_id)
    db.delete(relation)
    db.commit()


def find_or_create_min_node(
    db: Session,
    course_id: int,
    name: str,
    user_id: int | None,
    source_resource_id: int | None,
    source_candidate_id: int | None,
) -> tuple[KnowledgeNode, bool]:
    node = db.scalar(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == course_id, KnowledgeNode.name == name
        )
    )
    if node:
        return node, False
    node = KnowledgeNode(
        course_id=course_id,
        name=name,
        type="概念",
        keywords=[],
        keywords_text=None,
        source_resource_id=source_resource_id,
        source_candidate_id=source_candidate_id,
        created_by_ai=True,
        created_by=user_id,
        updated_by=user_id,
    )
    db.add(node)
    db.flush()
    return node, True


def _require_course(db: Session, course_id: int) -> None:
    if not db.get(Course, course_id):
        raise not_found("Course not found", "COURSE_NOT_FOUND")


def _validate_node_payload(name: str, node_type: str) -> None:
    if not name.strip():
        raise bad_request("Node name is required", "INVALID_NODE_NAME")
    if node_type not in NODE_TYPES:
        raise bad_request("Invalid node type", "INVALID_NODE_TYPE")


def _validate_relation(
    course_id: int, source: KnowledgeNode, target: KnowledgeNode, relation_type: str
) -> None:
    if source.course_id != course_id or target.course_id != course_id:
        raise bad_request("Relation nodes must belong to same course", "COURSE_MISMATCH")
    if source.id == target.id:
        raise bad_request("source_node_id and target_node_id cannot be same", "INVALID_RELATION")
    if relation_type not in RELATION_TYPES:
        raise bad_request("Invalid relation type", "INVALID_RELATION_TYPE")
