from fastapi import APIRouter, BackgroundTasks, Query

from app.contracts.common import Page
from app.contracts.extraction import ExtractionStartRequest, ExtractionTaskRead
from app.core.deps import AdminUser, CurrentUser, DbSession
from app.services.extraction_service import (
    get_task,
    list_tasks,
    start_extraction,
    task_to_read,
    tasks_to_read,
)
from app.tasks import run_extraction_task

router = APIRouter(tags=["extraction"])


@router.post("/resources/{resource_id}/extract", response_model=ExtractionTaskRead)
def extract(
    resource_id: int,
    payload: ExtractionStartRequest,
    background_tasks: BackgroundTasks,
    admin: AdminUser,
    db: DbSession,
):
    task = start_extraction(db, resource_id, payload.mode, admin.id)
    background_tasks.add_task(run_extraction_task, task.id)
    return task_to_read(db, task)


@router.get("/extraction-tasks/{task_id}", response_model=ExtractionTaskRead)
def task(task_id: int, _: CurrentUser, db: DbSession):
    return task_to_read(db, get_task(db, task_id))


@router.get("/courses/{course_id}/extraction-tasks", response_model=Page[ExtractionTaskRead])
def tasks(
    course_id: int,
    _: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = list_tasks(db, course_id, page, page_size)
    return Page(
        items=tasks_to_read(db, items),
        total=total,
        page=page,
        page_size=page_size,
    )
