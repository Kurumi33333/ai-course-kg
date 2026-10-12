from sqlalchemy import Select, or_, select
from sqlalchemy.sql.elements import ColumnElement

from app.models.knowledge import KnowledgeNode, KnowledgeRelation


def course_node_ids(course_id: int) -> Select[tuple[int]]:
    return select(KnowledgeNode.id).where(KnowledgeNode.course_id == course_id)


def course_relation_criteria(
    course_id: int,
    node_id: int | None = None,
) -> tuple[ColumnElement[bool], ...]:
    node_ids = course_node_ids(course_id)
    criteria: list[ColumnElement[bool]] = [
        KnowledgeRelation.course_id == course_id,
        KnowledgeRelation.source_node_id.in_(node_ids),
        KnowledgeRelation.target_node_id.in_(node_ids),
    ]
    if node_id is not None:
        criteria.append(
            or_(
                KnowledgeRelation.source_node_id == node_id,
                KnowledgeRelation.target_node_id == node_id,
            )
        )
    return tuple(criteria)
