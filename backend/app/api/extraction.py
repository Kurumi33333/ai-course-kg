from fastapi import APIRouter, BackgroundTasks, Query

from app.ai.llm_client import LLMClient, LLMError, llm_missing_settings, llm_provider_host
from app.contracts.common import Page
from app.contracts.extraction import (
    ExtractionStartRequest,
    ExtractionTaskRead,
    LLMStatus,
    LLMTestResult,
)
from app.core.config import settings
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


@router.get("/extraction/llm", response_model=LLMStatus)
def llm_status(_: CurrentUser):
    missing = llm_missing_settings()
    return LLMStatus(
        enabled=settings.llm_enabled,
        configured=settings.llm_enabled and not missing,
        provider_host=llm_provider_host(),
        model=settings.llm_model or None,
        missing=missing,
    )


@router.post("/extraction/llm/test", response_model=LLMTestResult)
async def llm_test(_: AdminUser):
    if not settings.llm_enabled or llm_missing_settings():
        return LLMTestResult(ok=False, message="大模型尚未配置，请检查后端 LLM_* 环境变量。")
    try:
        latency_ms = await LLMClient().ping()
    except LLMError as exc:
        return LLMTestResult(ok=False, message=f"调用失败：{exc}")
    return LLMTestResult(ok=True, latency_ms=latency_ms, message="大模型连接正常。")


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
