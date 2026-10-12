from fastapi import APIRouter, Query

from app.contracts.graph import GraphResponse, LearningPathResponse, NodeNeighborsResponse
from app.core.config import settings
from app.core.deps import CurrentUser, DbSession
from app.services.graph_service import (
    get_course_graph_cached,
    get_learning_path,
    get_node_neighbors,
)

router = APIRouter(tags=["graph"])


@router.get("/courses/{course_id}/graph", response_model=GraphResponse)
def graph(course_id: int, _: CurrentUser, db: DbSession):
    return get_course_graph_cached(db, course_id)


@router.get("/nodes/{node_id}/neighbors", response_model=NodeNeighborsResponse)
def neighbors(node_id: int, _: CurrentUser, db: DbSession):
    return get_node_neighbors(db, node_id)


@router.get("/nodes/{node_id}/learning-path", response_model=LearningPathResponse)
def learning_path(
    node_id: int,
    _: CurrentUser,
    db: DbSession,
    max_depth: int = Query(default=settings.learning_path_max_depth, ge=1, le=20),
):
    return get_learning_path(db, node_id, max_depth)
