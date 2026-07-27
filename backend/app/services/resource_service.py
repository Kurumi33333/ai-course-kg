import os
import uuid
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import bad_request, not_found
from app.models.course import Course
from app.models.resource import CourseResource, ResourceSegment
from app.services.query import count_rows
from app.utils.file_parser import parse_text_file
from app.utils.text_splitter import split_text

ALLOWED_TYPES = {"txt", "docx", "pdf"}


def create_resource_from_upload(
    db: Session,
    course_id: int,
    original_filename: str,
    content: bytes,
    user_id: int,
) -> CourseResource:
    if not db.get(Course, course_id):
        raise not_found("Course not found", "COURSE_NOT_FOUND")
    suffix = Path(original_filename).suffix.lower().lstrip(".")
    if suffix not in ALLOWED_TYPES:
        raise bad_request("Only txt/docx/pdf files are supported", "UNSUPPORTED_FILE_TYPE")
    if len(content) > settings.max_upload_size_bytes:
        raise bad_request("File exceeds upload size limit", "FILE_TOO_LARGE")

    upload_root = Path(settings.upload_dir) / str(course_id)
    upload_root.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{suffix}"
    file_path = upload_root / filename
    file_path.write_bytes(content)

    resource = CourseResource(
        course_id=course_id,
        filename=filename,
        original_filename=original_filename,
        file_type=suffix,
        file_path=str(file_path),
        file_size=len(content),
        parse_status="pending",
        uploaded_by=user_id,
    )
    db.add(resource)
    db.commit()
    db.refresh(resource)

    try:
        text = parse_text_file(str(file_path), suffix)
        segments = split_text(text)
        if not segments:
            raise ValueError("No valid text segment found")
        for item in segments:
            db.add(ResourceSegment(course_id=course_id, resource_id=resource.id, **item))
        resource.parse_status = "parsed"
        db.commit()
    except Exception:
        db.rollback()
        failed_resource = db.get(CourseResource, resource.id)
        if failed_resource is None:
            raise
        failed_resource.parse_status = "failed"
        db.commit()
        raise
    db.refresh(resource)
    return resource


def list_resources(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[CourseResource], int]:
    if not db.get(Course, course_id):
        raise not_found("Course not found", "COURSE_NOT_FOUND")
    query = (
        select(CourseResource)
        .where(CourseResource.course_id == course_id)
        .order_by(CourseResource.id.desc())
    )
    total = count_rows(db, CourseResource, CourseResource.course_id == course_id)
    items = db.scalars(query.offset((page - 1) * page_size).limit(page_size)).all()
    return list(items), total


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
