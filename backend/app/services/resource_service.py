import logging
import os
import re
import uuid
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.domain.errors import bad_request, not_found
from app.domain.statuses import ResourceParseStatus
from app.models.resource import CourseResource, ResourceSegment
from app.services.course_service import get_course
from app.services.query import count_rows, paginate_statement
from app.services.resource_parsing import parse_and_persist_resource_segments

ALLOWED_TYPES = {"txt", "docx", "pdf"}
logger = logging.getLogger(__name__)


def _remove_uncommitted_upload_file(file_path: Path) -> None:
    try:
        file_path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Failed to remove uncommitted upload file")


def create_resource_from_upload(
    db: Session,
    course_id: int,
    original_filename: str,
    content: bytes,
    user_id: int,
) -> CourseResource:
    get_course(db, course_id)
    suffix = Path(original_filename).suffix.lower().lstrip(".")
    if suffix not in ALLOWED_TYPES:
        raise bad_request("Only txt/docx/pdf files are supported", "UNSUPPORTED_FILE_TYPE")
    if len(content) > settings.max_upload_size_bytes:
        raise bad_request("File exceeds upload size limit", "FILE_TOO_LARGE")

    upload_root = Path(settings.upload_dir) / str(course_id)
    upload_root.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{suffix}"
    file_path = upload_root / filename
    try:
        file_path.write_bytes(content)
    except OSError:
        _remove_uncommitted_upload_file(file_path)
        raise

    resource = CourseResource(
        course_id=course_id,
        filename=filename,
        original_filename=original_filename,
        file_type=suffix,
        file_path=str(file_path),
        file_size=len(content),
        parse_status=ResourceParseStatus.PENDING.value,
        uploaded_by=user_id,
    )
    db.add(resource)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        _remove_uncommitted_upload_file(file_path)
        raise
    db.refresh(resource)

    parse_and_persist_resource_segments(db, resource)
    return resource


def list_resources(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[CourseResource], int]:
    get_course(db, course_id)
    query = (
        select(CourseResource)
        .where(CourseResource.course_id == course_id)
        .order_by(CourseResource.id.desc())
    )
    total = count_rows(db, CourseResource, CourseResource.course_id == course_id)
    items = db.scalars(paginate_statement(query, page, page_size)).all()
    return list(items), total


def get_resource_previews(db: Session, resources: list[CourseResource]) -> dict[int, str]:
    if not resources:
        return {}

    resources_by_id = {resource.id: resource for resource in resources}
    rows = db.execute(
        select(ResourceSegment.resource_id, ResourceSegment.title, ResourceSegment.content)
        .where(ResourceSegment.resource_id.in_(resources_by_id))
        .order_by(ResourceSegment.resource_id, ResourceSegment.segment_index)
    ).all()

    previews: dict[int, str] = {}
    for resource_id, title, content in rows:
        if resource_id in previews:
            continue
        text = " ".join((content or "").split())
        resource_name = Path(resources_by_id[resource_id].original_filename).stem
        for prefix in (resource_name, title):
            if prefix and text.startswith(prefix):
                text = text[len(prefix) :].lstrip(" ：:，、")
        text = re.split(r"(?<=[。！？])", text, maxsplit=1)[0]
        if len(text) > 42:
            text = f"{text[:39].rstrip()}…"
        if text:
            previews[resource_id] = text
    return previews


def get_resource(db: Session, resource_id: int) -> CourseResource:
    resource = db.get(CourseResource, resource_id)
    if not resource:
        raise not_found("Resource not found", "RESOURCE_NOT_FOUND")
    return resource


def delete_resource(db: Session, resource_id: int) -> None:
    resource = get_resource(db, resource_id)
    path = resource.file_path
    db.delete(resource)
    db.commit()
    if path and os.path.exists(path):
        os.remove(path)


def get_segments(db: Session, resource_id: int) -> list[ResourceSegment]:
    return list(
        db.scalars(
            select(ResourceSegment)
            .where(ResourceSegment.resource_id == resource_id)
            .order_by(ResourceSegment.segment_index)
        ).all()
    )
