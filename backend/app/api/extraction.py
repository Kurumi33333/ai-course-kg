from fastapi import APIRouter, BackgroundTasks, Query

from app.core.deps import AdminUser, CurrentUser, DbSession
from app.schemas.common import Page
from app.schemas.extraction import ExtractionStartRequest, ExtractionTaskRead
from app.services.extraction_service import (
    count_pending_task_candidates,
    count_task_candidates,
    get_task,
    list_tasks,
    run_extraction_task,
    start_extraction,
)

router = APIRouter(tags=["extraction"])


def _task_read(db: DbSession, task) -> ExtractionTaskRead:
    nodes, relations = count_task_candidates(db, task.id)
    pending_nodes, pending_relations = count_pending_task_candidates(db, task.id)
    data = ExtractionTaskRead.model_validate(task)
    data.candidate_node_count = nodes
    data.candidate_relation_count = relations
    data.pending_candidate_node_count = pending_nodes
    data.pending_candidate_relation_count = pending_relations
    return data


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
    return _task_read(db, task)


@router.get("/extraction-tasks/{task_id}", response_model=ExtractionTaskRead)
def task(task_id: int, _: CurrentUser, db: DbSession):
    return _task_read(db, get_task(db, task_id))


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
        items=[_task_read(db, item) for item in items], total=total, page=page, page_size=page_size
    )
