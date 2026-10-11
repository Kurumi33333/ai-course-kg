from sqlalchemy.orm import Session

from app.domain.errors import bad_request
from app.domain.statuses import ResourceParseStatus
from app.models.resource import CourseResource, ResourceSegment
from app.utils.file_parser import FileParseError, parse_text_file
from app.utils.text_splitter import split_text


def parse_and_persist_resource_segments(db: Session, resource: CourseResource) -> None:
    try:
        text = parse_text_file(resource.file_path, resource.file_type)
        segments = split_text(text)
        if not segments:
            raise FileParseError("No valid text segment found")
        for item in segments:
            db.add(ResourceSegment(course_id=resource.course_id, resource_id=resource.id, **item))
        resource.parse_status = ResourceParseStatus.PARSED.value
        db.commit()
    except Exception as exc:
        db.rollback()
        failed_resource = db.get(CourseResource, resource.id)
        if failed_resource is None:
            raise
        failed_resource.parse_status = ResourceParseStatus.FAILED.value
        db.commit()
        if isinstance(exc, FileParseError):
            raise bad_request(str(exc), "PARSE_FAILED") from exc
        raise
    db.refresh(resource)
