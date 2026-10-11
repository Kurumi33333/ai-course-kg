from typing import Literal

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.contracts.graph import (
    GraphEdge,
    GraphNode,
    GraphResponse,
    LearningPathResponse,
    NodeNeighborsResponse,
)
from app.contracts.knowledge import RelationRead
from app.domain.constants import KnowledgeRelationType
from app.models.knowledge import KnowledgeNode, KnowledgeRelation

NodeRelationGroup = Literal[
    "prerequisites", "successors", "related", "applications", "contains", "contained_by"
]


def get_course_graph(db: Session, course_id: int) -> GraphResponse:
    nodes = list(
        db.scalars(
            select(KnowledgeNode)
            .where(KnowledgeNode.course_id == course_id)
            .order_by(KnowledgeNode.id)
        ).all()
    )
    node_ids = {node.id for node in nodes}
    relations = list(
        db.scalars(
            select(KnowledgeRelation)
            .where(KnowledgeRelation.course_id == course_id)
            .order_by(KnowledgeRelation.id)
        ).all()
    )
    graph_nodes = [_to_graph_node(node) for node in nodes]
    graph_edges = [
        GraphEdge(
            id=f"edge-{rel.id}",
            relation_id=rel.id,
            source=f"node-{rel.source_node_id}",
            target=f"node-{rel.target_node_id}",
            label=rel.relation_type,
            relation_type=rel.relation_type,
        )
        for rel in relations
        if rel.source_node_id in node_ids and rel.target_node_id in node_ids
    ]
    return GraphResponse(nodes=graph_nodes, edges=graph_edges)


def get_node_neighbors(db: Session, node_id: int) -> NodeNeighborsResponse:
    node = db.get(KnowledgeNode, node_id)
    if not node:
        return NodeNeighborsResponse(nodes=[], relations=[])
    relations = db.scalars(
        select(KnowledgeRelation).where(
            KnowledgeRelation.course_id == node.course_id,
            or_(
                KnowledgeRelation.source_node_id == node_id,
                KnowledgeRelation.target_node_id == node_id,
            ),
        )
    ).all()
    neighbor_ids = {node_id}
    for rel in relations:
        neighbor_ids.add(rel.source_node_id)
        neighbor_ids.add(rel.target_node_id)
    nodes = db.scalars(select(KnowledgeNode).where(KnowledgeNode.id.in_(neighbor_ids))).all()
    return NodeNeighborsResponse(
        nodes=[_to_graph_node(item) for item in nodes],
        relations=[RelationRead.model_validate(relation) for relation in relations],
    )


def get_learning_path(db: Session, node_id: int, max_depth: int) -> LearningPathResponse:
    target = db.get(KnowledgeNode, node_id)
    if not target:
        return LearningPathResponse(target_node_id=node_id, path=[])
    visited: set[int] = set()
    ordered: list[KnowledgeNode] = []

    def visit(current_id: int, depth: int) -> None:
        if depth > max_depth or current_id in visited:
            return
        visited.add(current_id)
        prereq_relations = db.scalars(
            select(KnowledgeRelation)
            .where(
                KnowledgeRelation.course_id == target.course_id,
                KnowledgeRelation.target_node_id == current_id,
                KnowledgeRelation.relation_type == KnowledgeRelationType.PREREQUISITE.value,
            )
            .order_by(
                KnowledgeRelation.source_node_id,
                KnowledgeRelation.target_node_id,
                KnowledgeRelation.id,
            )
        ).all()
        for rel in prereq_relations:
            visit(rel.source_node_id, depth + 1)
        node = db.get(KnowledgeNode, current_id)
        if node:
            ordered.append(node)

    visit(node_id, 0)
    return LearningPathResponse(
        target_node_id=node_id, path=[_to_graph_node(item) for item in ordered]
    )


def node_detail_groups(db: Session, node: KnowledgeNode) -> dict[str, list[KnowledgeNode]]:
    relations = db.scalars(
        select(KnowledgeRelation).where(
            KnowledgeRelation.course_id == node.course_id,
            or_(
                KnowledgeRelation.source_node_id == node.id,
                KnowledgeRelation.target_node_id == node.id,
            ),
        )
    ).all()
    groups: dict[str, list[KnowledgeNode]] = {
        "prerequisites": [],
        "successors": [],
        "related": [],
        "applications": [],
        "contains": [],
        "contained_by": [],
    }

    def append_neighbor(group: NodeRelationGroup, node_id: int) -> None:
        neighbor = db.get(KnowledgeNode, node_id)
        if neighbor is not None:
            groups[group].append(neighbor)

    for rel in relations:
        if (
            rel.relation_type == KnowledgeRelationType.PREREQUISITE.value
            and rel.target_node_id == node.id
        ):
            append_neighbor("prerequisites", rel.source_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.PREREQUISITE.value
            and rel.source_node_id == node.id
        ):
            append_neighbor("successors", rel.target_node_id)
        elif rel.relation_type == KnowledgeRelationType.RELATED.value:
            append_neighbor(
                "related",
                rel.target_node_id if rel.source_node_id == node.id else rel.source_node_id,
            )
        elif (
            rel.relation_type == KnowledgeRelationType.APPLICATION.value
            and rel.source_node_id == node.id
        ):
            append_neighbor("applications", rel.target_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.CONTAINS.value
            and rel.source_node_id == node.id
        ):
            append_neighbor("contains", rel.target_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.CONTAINS.value
            and rel.target_node_id == node.id
        ):
            append_neighbor("contained_by", rel.source_node_id)
    return groups


def _to_graph_node(node: KnowledgeNode) -> GraphNode:
    return GraphNode(
        id=f"node-{node.id}",
        node_id=node.id,
        label=node.name,
        type=node.type,
        chapter=node.chapter,
        description=node.description,
    )
