from pydantic import BaseModel


class GraphNode(BaseModel):
    id: str
    node_id: int
    label: str
    type: str
    chapter: str | None = None
    description: str | None = None


class GraphEdge(BaseModel):
    id: str
    relation_id: int
    source: str
    target: str
    label: str
    relation_type: str


class GraphResponse(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]


class LearningPathResponse(BaseModel):
    target_node_id: int
    path: list[GraphNode]
