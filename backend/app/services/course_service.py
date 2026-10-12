import logging
import shutil
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from app.contracts.course import CourseCreate, CourseRead, CourseUpdate
from app.core.config import settings
from app.core.redis_cache import invalidate_course_graph_cache
from app.domain.errors import not_found
from app.models.course import Course
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.models.resource import CourseResource
from app.services.query import count_rows, paginate_statement

logger = logging.getLogger(__name__)


def _course_metric_columns() -> tuple[
    ColumnElement[int],
    ColumnElement[int],
    ColumnElement[int],
]:
    return (
        select(func.count(CourseResource.id))
        .where(CourseResource.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
        .label("resource_count"),
        select(func.count(KnowledgeNode.id))
        .where(KnowledgeNode.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
        .label("node_count"),
        select(func.count(KnowledgeRelation.id))
        .where(KnowledgeRelation.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
        .label("relation_count"),
    )


def create_course(db: Session, payload: CourseCreate, user_id: int) -> Course:
    course = Course(**payload.model_dump(), created_by=user_id)
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


def list_courses(db: Session, page: int, page_size: int) -> tuple[list[CourseRead], int]:
    total = count_rows(db, Course)
    rows = db.execute(
        paginate_statement(
            select(Course, *_course_metric_columns()).order_by(Course.id.desc()),
            page,
            page_size,
        )
    ).all()

    items: list[CourseRead] = []
    for course, resources, nodes, relations in rows:
        item = CourseRead.model_validate(course)
        item.resource_count = resources
        item.node_count = nodes
        item.relation_count = relations
        items.append(item)
    return items, total


def get_course(db: Session, course_id: int) -> Course:
    course = db.get(Course, course_id)
    if not course:
        raise not_found("Course not found", "COURSE_NOT_FOUND")
    return course


def get_course_read(db: Session, course_id: int) -> CourseRead:
    return course_to_read(db, get_course(db, course_id))


def update_course(db: Session, course_id: int, payload: CourseUpdate) -> Course:
    course = get_course(db, course_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, key, value)
    db.commit()
    db.refresh(course)
    return course


def delete_course(db: Session, course_id: int) -> None:
    course = get_course(db, course_id)
    db.delete(course)
    db.commit()
    invalidate_course_graph_cache(course_id)
    upload_directory = Path(settings.upload_dir) / str(course_id)
    try:
        if upload_directory.is_symlink() or upload_directory.is_file():
            upload_directory.unlink(missing_ok=True)
        elif upload_directory.exists():
            shutil.rmtree(upload_directory)
    except OSError:
        logger.exception("Failed to remove uploads for deleted course %s", course_id)


def course_to_read(db: Session, course: Course) -> CourseRead:
    data = CourseRead.model_validate(course)
    metrics = db.execute(
        select(*_course_metric_columns()).select_from(Course).where(Course.id == course.id)
    ).one()
    data.resource_count, data.node_count, data.relation_count = metrics
    return data
