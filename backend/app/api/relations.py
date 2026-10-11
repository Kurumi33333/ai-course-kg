from fastapi import APIRouter, Query

from app.contracts.common import OkResponse, Page
from app.contracts.knowledge import RelationPayload, RelationRead, RelationUpdate
from app.core.deps import AdminUser, CurrentUser, DbSession
from app.services.knowledge_service import (
    create_relation,
    delete_relation,
    list_relations,
    update_relation,
)

router = APIRouter(tags=["relations"])


@router.get("/courses/{course_id}/relations", response_model=Page[RelationRead])
def relations(
    course_id: int,
    _: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=300),
):
    items, total = list_relations(db, course_id, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("/courses/{course_id}/relations", response_model=RelationRead)
def create(course_id: int, payload: RelationPayload, admin: AdminUser, db: DbSession):
    return create_relation(db, course_id, payload, admin.id)


@router.patch("/relations/{relation_id}", response_model=RelationRead)
def update(relation_id: int, payload: RelationUpdate, admin: AdminUser, db: DbSession):
    return update_relation(db, relation_id, payload, admin.id)


@router.delete("/relations/{relation_id}", response_model=OkResponse)
def delete(relation_id: int, _: AdminUser, db: DbSession):
    delete_relation(db, relation_id)
    return {"ok": True}
