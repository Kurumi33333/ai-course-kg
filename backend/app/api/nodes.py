from fastapi import APIRouter, Query

from app.contracts.common import OkResponse, Page
from app.contracts.knowledge import NodeDetail, NodePayload, NodeRead, NodeUpdate
from app.core.deps import AdminUser, CurrentUser, DbSession
from app.services.graph_service import node_detail_groups
from app.services.knowledge_service import (
    create_node,
    delete_node,
    get_node,
    list_nodes,
    update_node,
)

router = APIRouter(tags=["nodes"])


@router.get("/courses/{course_id}/nodes", response_model=Page[NodeRead])
def nodes(
    course_id: int,
    _: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
):
    items, total = list_nodes(db, course_id, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("/courses/{course_id}/nodes", response_model=NodeRead)
def create(course_id: int, payload: NodePayload, admin: AdminUser, db: DbSession):
    return create_node(db, course_id, payload, admin.id)


@router.get("/nodes/{node_id}", response_model=NodeDetail)
def detail(node_id: int, _: CurrentUser, db: DbSession):
    node = get_node(db, node_id)
    data = NodeRead.model_validate(node).model_dump()
    data.update(node_detail_groups(db, node))
    return data


@router.patch("/nodes/{node_id}", response_model=NodeRead)
def update(node_id: int, payload: NodeUpdate, admin: AdminUser, db: DbSession):
    return update_node(db, node_id, payload, admin.id)


@router.delete("/nodes/{node_id}", response_model=OkResponse)
def delete(node_id: int, _: AdminUser, db: DbSession):
    delete_node(db, node_id)
    return {"ok": True}
