from fastapi import APIRouter, Query

from app.contracts.common import OkResponse, Page
from app.contracts.course import CourseCreate, CourseRead, CourseUpdate
from app.core.deps import AdminUser, CurrentUser, DbSession
from app.services.course_service import (
    create_course,
    delete_course,
    get_course_read,
    list_courses,
    update_course,
)

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("", response_model=Page[CourseRead])
def courses(
    _: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = list_courses(db, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=CourseRead)
def create(payload: CourseCreate, admin: AdminUser, db: DbSession):
    course = create_course(db, payload, admin.id)
    return get_course_read(db, course.id)


@router.get("/{course_id}", response_model=CourseRead)
def detail(course_id: int, _: CurrentUser, db: DbSession):
    return get_course_read(db, course_id)


@router.patch("/{course_id}", response_model=CourseRead)
def update(course_id: int, payload: CourseUpdate, _: AdminUser, db: DbSession):
    course = update_course(db, course_id, payload)
    return get_course_read(db, course.id)


@router.delete("/{course_id}", response_model=OkResponse)
def delete(course_id: int, _: AdminUser, db: DbSession):
    delete_course(db, course_id)
    return {"ok": True}
