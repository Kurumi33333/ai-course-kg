import time

from sqlalchemy import case, func, select, update
from sqlalchemy.orm import Session

from app.ai.extraction_pipeline import run_sync
from app.ai.prompts import PROMPT_VERSION
from app.ai.types import SegmentPayload
from app.contracts.extraction import ExtractionTaskRead
from app.core.config import settings
from app.core.time import utc_now_naive
from app.domain.constants import EXTRACTION_MODES
from app.domain.errors import bad_request, not_found
from app.domain.knowledge_text import keywords_text
from app.domain.statuses import CandidateStatus, ExtractionTaskStatus, ResourceParseStatus
from app.models.course import Course
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.models.resource import CourseResource, ResourceSegment
from app.services.candidate_types import CandidateModel
from app.services.query import count_rows, paginate_statement
from app.services.resource_service import get_resource


def start_extraction(db: Session, resource_id: int, mode: str, user_id: int) -> ExtractionTask:
    if mode not in EXTRACTION_MODES:
        raise bad_request("Invalid extraction mode", "INVALID_EXTRACTION_MODE")
    resource = get_resource(db, resource_id)
    if resource.parse_status not in {
        ResourceParseStatus.PARSED.value,
        ResourceParseStatus.COMPLETED.value,
    }:
        raise bad_request("Resource must be parsed before extraction", "RESOURCE_NOT_PARSED")
    task = ExtractionTask(
        course_id=resource.course_id,
        resource_id=resource.id,
        mode=mode,
        status=ExtractionTaskStatus.RUNNING.value,
        prompt_version=PROMPT_VERSION,
        created_by=user_id,
        started_at=utc_now_naive(),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def process_extraction_task(db: Session, task_id: int) -> None:
    try:
        task = db.get(ExtractionTask, task_id)
        if not task:
            return
        resource = db.get(CourseResource, task.resource_id)
        course = db.get(Course, task.course_id)
        segments = db.scalars(
            select(ResourceSegment)
            .where(ResourceSegment.resource_id == task.resource_id)
            .order_by(ResourceSegment.segment_index)
        ).all()
        segment_payloads: list[SegmentPayload] = [
            {
                "segment_index": seg.segment_index,
                "title": seg.title,
                "content": seg.content,
                "position_label": seg.position_label,
            }
            for seg in segments
        ]
        segment_id_by_index = {seg.segment_index: seg.id for seg in segments}
        result, warning = run_sync(
            course.name if course else "",
            resource.original_filename if resource else "",
            segment_payloads,
            task.mode,
            ProgressSaver(db, task),
        )
        for node in result["nodes"]:
            db.add(
                ExtractionCandidateNode(
                    task_id=task.id,
                    course_id=task.course_id,
                    resource_id=task.resource_id,
                    source_segment_id=segment_id_by_index.get(node["source_segment_index"]),
                    name=node["name"],
                    type=node["type"],
                    chapter=node.get("chapter"),
                    description=node.get("description"),
                    keywords=node.get("keywords") or [],
                    keywords_text=keywords_text(node.get("keywords")),
                    confidence=node["confidence"],
                    evidence_text=node["evidence_text"],
                    status=CandidateStatus.PENDING.value,
                )
            )
        for rel in result["relations"]:
            db.add(
                ExtractionCandidateRelation(
                    task_id=task.id,
                    course_id=task.course_id,
                    resource_id=task.resource_id,
                    source_segment_id=segment_id_by_index.get(rel["source_segment_index"]),
                    source_name=rel["source"],
                    target_name=rel["target"],
                    relation_type=rel["relation_type"],
                    confidence=rel["confidence"],
                    evidence_text=rel["evidence_text"],
                    status=CandidateStatus.PENDING.value,
                )
            )
        _supersede_earlier_pending(db, task)
        task.status = ExtractionTaskStatus.COMPLETED.value
        task.error_message = warning
        if warning is None and task.mode != "local" and settings.llm_enabled:
            task.model_name = settings.llm_model or None
        task.finished_at = utc_now_naive()
    except Exception as exc:
        db.rollback()
        failed_task = db.get(ExtractionTask, task_id)
        if failed_task:
            failed_task.status = ExtractionTaskStatus.FAILED.value
            failed_task.error_message = str(exc)
            failed_task.finished_at = utc_now_naive()
    db.commit()


class ProgressSaver:
    """Persists streamed progress, skipping updates too small or too frequent to matter."""

    def __init__(self, db: Session, task: ExtractionTask) -> None:
        self.db = db
        self.task = task
        self.last_saved = 0.0

    def __call__(self, done: int, total: int, partial: float, note: str) -> None:
        task = self.task
        now = time.monotonic()
        same_batch = (task.progress_done, task.progress_total) == (done, total)
        if same_batch and partial > 0 and now - self.last_saved < 0.8:
            return
        if same_batch and partial > 0 and note == task.progress_note:
            return
        task.progress_done = done
        task.progress_total = total
        task.progress_partial = partial
        task.progress_note = note
        self.db.commit()
        self.last_saved = now


def _supersede_earlier_pending(db: Session, task: ExtractionTask) -> None:
    """A newer run of the same resource replaces its earlier unreviewed candidates."""
    for model in (ExtractionCandidateNode, ExtractionCandidateRelation):
        db.execute(
            update(model)
            .where(
                model.resource_id == task.resource_id,
                model.task_id != task.id,
                model.status == CandidateStatus.PENDING.value,
            )
            .values(
                status=CandidateStatus.REJECTED.value,
                reviewed_by=task.created_by,
                reviewed_at=utc_now_naive(),
                review_note="已被同一资料的新一轮抽取取代",
            )
        )


def get_task(db: Session, task_id: int) -> ExtractionTask:
    task = db.get(ExtractionTask, task_id)
    if not task:
        raise not_found("Extraction task not found", "TASK_NOT_FOUND")
    return task


def list_tasks(
    db: Session, course_id: int, page: int, page_size: int
) -> tuple[list[ExtractionTask], int]:
    total = count_rows(db, ExtractionTask, ExtractionTask.course_id == course_id)
    items = db.scalars(
        paginate_statement(
            select(ExtractionTask)
            .where(ExtractionTask.course_id == course_id)
            .order_by(ExtractionTask.updated_at.desc(), ExtractionTask.id.desc()),
            page,
            page_size,
        )
    ).all()
    return list(items), total


def _candidate_counts_by_task(
    db: Session,
    model: type[CandidateModel],
    task_ids: list[int],
) -> dict[int, tuple[int, int]]:
    rows = db.execute(
        select(
            model.task_id,
            func.count(model.id),
            func.sum(case((model.status == CandidateStatus.PENDING.value, 1), else_=0)),
        )
        .where(model.task_id.in_(task_ids))
        .group_by(model.task_id)
    ).all()
    return {task_id: (int(total), int(pending or 0)) for task_id, total, pending in rows}


def tasks_to_read(db: Session, tasks: list[ExtractionTask]) -> list[ExtractionTaskRead]:
    if not tasks:
        return []

    task_ids = [task.id for task in tasks]
    node_counts = _candidate_counts_by_task(db, ExtractionCandidateNode, task_ids)
    relation_counts = _candidate_counts_by_task(db, ExtractionCandidateRelation, task_ids)
    return [_task_to_read(task, node_counts, relation_counts) for task in tasks]


def _task_to_read(
    task: ExtractionTask,
    node_counts: dict[int, tuple[int, int]],
    relation_counts: dict[int, tuple[int, int]],
) -> ExtractionTaskRead:
    candidate_nodes, pending_nodes = node_counts.get(task.id, (0, 0))
    candidate_relations, pending_relations = relation_counts.get(task.id, (0, 0))
    data = ExtractionTaskRead.model_validate(task)
    data.candidate_node_count = candidate_nodes
    data.candidate_relation_count = candidate_relations
    data.pending_candidate_node_count = pending_nodes
    data.pending_candidate_relation_count = pending_relations
    return data


def task_to_read(db: Session, task: ExtractionTask) -> ExtractionTaskRead:
    return tasks_to_read(db, [task])[0]
