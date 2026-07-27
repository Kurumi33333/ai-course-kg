from typing import Annotated

from fastapi import APIRouter, File, Query, UploadFile
from starlette.exceptions import HTTPException

from app.core.deps import AdminUser, CurrentUser, DbSession
from app.core.errors import bad_request
from app.schemas.common import Page
from app.schemas.resource import ResourceRead
from app.services.resource_service import (
    create_resource_from_upload,
    delete_resource,
    get_resource,
    list_resources,
)

router = APIRouter(tags=["resources"])


@router.post("/courses/{course_id}/resources", response_model=ResourceRead)
async def upload(
    course_id: int,
    admin: AdminUser,
    db: DbSession,
    file: Annotated[UploadFile, File()],
):
    content = await file.read()
    try:
        return create_resource_from_upload(
            db, course_id, file.filename or "upload", content, admin.id
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise bad_request(str(exc), "PARSE_FAILED") from exc


@router.get("/courses/{course_id}/resources", response_model=Page[ResourceRead])
def resources(
    course_id: int,
    _: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = list_resources(db, course_id, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get("/resources/{resource_id}", response_model=ResourceRead)
def resource(resource_id: int, _: CurrentUser, db: DbSession):
    return get_resource(db, resource_id)


@router.delete("/resources/{resource_id}")
def delete(resource_id: int, _: AdminUser, db: DbSession):
    delete_resource(db, resource_id)
    return {"ok": True}
