from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.schemas.graph import GraphEdge, GraphNode, GraphResponse, LearningPathResponse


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


def get_node_neighbors(db: Session, node_id: int) -> dict:
    node = db.get(KnowledgeNode, node_id)
    if not node:
        return {"nodes": [], "relations": []}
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
    return {"nodes": [_to_graph_node(item) for item in nodes], "relations": list(relations)}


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
                KnowledgeRelation.relation_type == "前置关系",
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
    groups = {
        "prerequisites": [],
        "successors": [],
        "related": [],
        "applications": [],
        "contains": [],
        "contained_by": [],
    }
    for rel in relations:
        if rel.relation_type == "前置关系" and rel.target_node_id == node.id:
            groups["prerequisites"].append(db.get(KnowledgeNode, rel.source_node_id))
        elif rel.relation_type == "前置关系" and rel.source_node_id == node.id:
            groups["successors"].append(db.get(KnowledgeNode, rel.target_node_id))
        elif rel.relation_type == "相关关系":
            groups["related"].append(
                db.get(
                    KnowledgeNode,
                    rel.target_node_id if rel.source_node_id == node.id else rel.source_node_id,
                )
            )
        elif rel.relation_type == "应用关系" and rel.source_node_id == node.id:
            groups["applications"].append(db.get(KnowledgeNode, rel.target_node_id))
        elif rel.relation_type == "包含关系" and rel.source_node_id == node.id:
            groups["contains"].append(db.get(KnowledgeNode, rel.target_node_id))
        elif rel.relation_type == "包含关系" and rel.target_node_id == node.id:
            groups["contained_by"].append(db.get(KnowledgeNode, rel.source_node_id))
    return {key: [item for item in value if item] for key, value in groups.items()}


def _to_graph_node(node: KnowledgeNode) -> GraphNode:
    return GraphNode(
        id=f"node-{node.id}",
        node_id=node.id,
        label=node.name,
        type=node.type,
        chapter=node.chapter,
        description=node.description,
    )
