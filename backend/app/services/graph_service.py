import logging
from typing import Literal

from redis.exceptions import RedisError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.contracts.graph import (
    GraphEdge,
    GraphNode,
    GraphResponse,
    LearningPathResponse,
    NodeNeighborsResponse,
)
from app.contracts.knowledge import RelationRead
from app.core.config import settings
from app.core.redis_cache import get_redis_client, graph_data_key, graph_generation_key
from app.domain.constants import KnowledgeRelationType
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.services.knowledge_queries import course_node_ids, course_relation_criteria

NodeRelationGroup = Literal[
    "prerequisites", "successors", "related", "applications", "contains", "contained_by"
]
logger = logging.getLogger(__name__)


def get_course_graph_cached(db: Session, course_id: int) -> GraphResponse:
    client = get_redis_client()
    if client is None:
        return get_course_graph(db, course_id)

    try:
        generation_value = client.get(graph_generation_key(course_id))
        generation = generation_value if isinstance(generation_value, str) else "0"
        cache_key = graph_data_key(course_id, generation)
        cached = client.get(cache_key)
    except RedisError:
        logger.warning("Redis graph cache read failed for course %s", course_id)
        return get_course_graph(db, course_id)

    if isinstance(cached, str) and cached:
        try:
            return GraphResponse.model_validate_json(cached)
        except ValueError:
            logger.warning("Ignoring invalid Redis graph cache for course %s", course_id)

    graph = get_course_graph(db, course_id)
    try:
        client.set(cache_key, graph.model_dump_json(), ex=settings.graph_cache_ttl_seconds)
    except RedisError:
        logger.warning("Redis graph cache write failed for course %s", course_id)
    return graph


def get_course_graph(db: Session, course_id: int) -> GraphResponse:
    nodes = list(
        db.scalars(
            select(KnowledgeNode)
            .where(KnowledgeNode.course_id == course_id)
            .order_by(KnowledgeNode.id)
        ).all()
    )
    relations = list(
        db.scalars(
            select(KnowledgeRelation)
            .where(*course_relation_criteria(course_id))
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
    ]
    return GraphResponse(nodes=graph_nodes, edges=graph_edges)


def get_node_neighbors(db: Session, node_id: int) -> NodeNeighborsResponse:
    node = db.get(KnowledgeNode, node_id)
    if not node:
        return NodeNeighborsResponse(nodes=[], relations=[])
    relations = db.scalars(
        select(KnowledgeRelation).where(*course_relation_criteria(node.course_id, node.id))
    ).all()
    neighbor_ids = {node_id}
    for rel in relations:
        neighbor_ids.add(rel.source_node_id)
        neighbor_ids.add(rel.target_node_id)
    nodes = db.scalars(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == node.course_id,
            KnowledgeNode.id.in_(neighbor_ids),
        )
    ).all()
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
        current = db.scalar(
            select(KnowledgeNode).where(
                KnowledgeNode.id == current_id,
                KnowledgeNode.course_id == target.course_id,
            )
        )
        if current is None:
            return
        visited.add(current_id)
        prereq_relations = db.scalars(
            select(KnowledgeRelation)
            .where(
                KnowledgeRelation.course_id == target.course_id,
                KnowledgeRelation.source_node_id.in_(course_node_ids(target.course_id)),
                KnowledgeRelation.target_node_id.in_(course_node_ids(target.course_id)),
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
        ordered.append(current)

    visit(node_id, 0)
    return LearningPathResponse(
        target_node_id=node_id, path=[_to_graph_node(item) for item in ordered]
    )


def node_detail_groups(db: Session, node: KnowledgeNode) -> dict[str, list[KnowledgeNode]]:
    relations = db.scalars(
        select(KnowledgeRelation).where(*course_relation_criteria(node.course_id, node.id))
    ).all()
    group_names: tuple[NodeRelationGroup, ...] = (
        "prerequisites",
        "successors",
        "related",
        "applications",
        "contains",
        "contained_by",
    )
    groups: dict[str, list[KnowledgeNode]] = {group: [] for group in group_names}
    grouped_neighbor_ids: dict[NodeRelationGroup, list[int]] = {group: [] for group in group_names}

    for rel in relations:
        if (
            rel.relation_type == KnowledgeRelationType.PREREQUISITE.value
            and rel.target_node_id == node.id
        ):
            grouped_neighbor_ids["prerequisites"].append(rel.source_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.PREREQUISITE.value
            and rel.source_node_id == node.id
        ):
            grouped_neighbor_ids["successors"].append(rel.target_node_id)
        elif rel.relation_type == KnowledgeRelationType.RELATED.value:
            grouped_neighbor_ids["related"].append(
                rel.target_node_id if rel.source_node_id == node.id else rel.source_node_id
            )
        elif (
            rel.relation_type == KnowledgeRelationType.APPLICATION.value
            and rel.source_node_id == node.id
        ):
            grouped_neighbor_ids["applications"].append(rel.target_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.CONTAINS.value
            and rel.source_node_id == node.id
        ):
            grouped_neighbor_ids["contains"].append(rel.target_node_id)
        elif (
            rel.relation_type == KnowledgeRelationType.CONTAINS.value
            and rel.target_node_id == node.id
        ):
            grouped_neighbor_ids["contained_by"].append(rel.source_node_id)

    neighbor_ids = {node_id for ids in grouped_neighbor_ids.values() for node_id in ids}
    neighbors_by_id = {
        neighbor.id: neighbor
        for neighbor in db.scalars(
            select(KnowledgeNode).where(
                KnowledgeNode.course_id == node.course_id,
                KnowledgeNode.id.in_(neighbor_ids),
            )
        ).all()
    }
    for group, node_ids in grouped_neighbor_ids.items():
        groups[group].extend(
            neighbors_by_id[node_id] for node_id in node_ids if node_id in neighbors_by_id
        )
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
