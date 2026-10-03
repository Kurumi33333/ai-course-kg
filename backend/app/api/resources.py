import mimetypes
import re
from pathlib import Path
from typing import Annotated
from urllib.parse import urlparse

from fastapi import APIRouter, File, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from starlette.exceptions import HTTPException

from app.core.deps import AdminUser, CurrentUser, DbSession
from app.core.errors import bad_request
from app.models.resource import ResourceSegment
from app.schemas.common import Page
from app.schemas.resource import ResourceRead, SegmentRead
from app.services.resource_service import (
    create_resource_from_upload,
    delete_resource,
    get_segments,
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
    previews: dict[int, str] = {}
    resource_ids = [item.id for item in items]
    if resource_ids:
        preview_rows = db.execute(
            select(ResourceSegment.resource_id, ResourceSegment.title, ResourceSegment.content)
            .where(ResourceSegment.resource_id.in_(resource_ids))
            .order_by(ResourceSegment.resource_id, ResourceSegment.segment_index)
        ).all()
        resource_by_id = {item.id: item for item in items}
        for resource_id, title, content in preview_rows:
            if resource_id in previews:
                continue
            text = " ".join((content or "").split())
            resource_name = Path(resource_by_id[resource_id].original_filename).stem
            for prefix in (resource_name, title):
                if prefix and text.startswith(prefix):
                    text = text[len(prefix) :].lstrip(" ：:，、")
            text = re.split(r"(?<=[。！？])", text, maxsplit=1)[0]
            if len(text) > 42:
                text = f"{text[:39].rstrip()}…"
            if text:
                previews[resource_id] = text

    return Page(
        items=[
            ResourceRead.model_validate(item).model_copy(
                update={"preview_text": previews.get(item.id)}
            )
            for item in items
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/resources/{resource_id}", response_model=ResourceRead)
def resource(resource_id: int, _: CurrentUser, db: DbSession):
    return get_resource(db, resource_id)


@router.get("/resources/{resource_id}/segments", response_model=list[SegmentRead])
def resource_segments(resource_id: int, _: CurrentUser, db: DbSession):
    get_resource(db, resource_id)
    return get_segments(db, resource_id)


@router.get("/resources/{resource_id}/open")
def open_resource(resource_id: int, _: CurrentUser, db: DbSession):
    current = get_resource(db, resource_id)
    if current.file_type == "link":
        parsed = urlparse(current.file_path)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise bad_request("Resource link is invalid", "INVALID_RESOURCE_LINK")
        return {"kind": "external", "url": current.file_path}

    path = Path(current.file_path)
    if not path.is_absolute():
        path = Path.cwd() / path
    if not path.is_file():
        raise bad_request("Resource file is unavailable", "RESOURCE_FILE_UNAVAILABLE")
    media_type = mimetypes.guess_type(current.original_filename)[0] or "application/octet-stream"
    return FileResponse(path, media_type=media_type, filename=current.original_filename)


@router.delete("/resources/{resource_id}")
def delete(resource_id: int, _: AdminUser, db: DbSession):
    delete_resource(db, resource_id)
    return {"ok": True}
