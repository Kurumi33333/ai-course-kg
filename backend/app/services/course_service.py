from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import not_found
from app.models.course import Course
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.models.resource import CourseResource
from app.schemas.course import CourseCreate, CourseRead, CourseUpdate
from app.services.query import count_rows


def create_course(db: Session, payload: CourseCreate, user_id: int) -> Course:
    course = Course(**payload.model_dump(), created_by=user_id)
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


def list_courses(db: Session, page: int, page_size: int) -> tuple[list[CourseRead], int]:
    total = count_rows(db, Course)
    resource_count = (
        select(func.count())
        .where(CourseResource.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
    )
    node_count = (
        select(func.count())
        .where(KnowledgeNode.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
    )
    relation_count = (
        select(func.count())
        .where(KnowledgeRelation.course_id == Course.id)
        .correlate(Course)
        .scalar_subquery()
    )
    rows = db.execute(
        select(
            Course,
            resource_count.label("resource_count"),
            node_count.label("node_count"),
            relation_count.label("relation_count"),
        )
        .order_by(Course.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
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


def course_to_read(db: Session, course: Course) -> CourseRead:
    data = CourseRead.model_validate(course)
    data.resource_count = count_rows(db, CourseResource, CourseResource.course_id == course.id)
    data.node_count = count_rows(db, KnowledgeNode, KnowledgeNode.course_id == course.id)
    data.relation_count = count_rows(
        db, KnowledgeRelation, KnowledgeRelation.course_id == course.id
    )
    return data
