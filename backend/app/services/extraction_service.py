from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.extraction_pipeline import run_sync
from app.ai.normalizer import keywords_text
from app.ai.prompts import PROMPT_VERSION
from app.core.database import SessionLocal
from app.core.errors import bad_request, not_found
from app.models.course import Course
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.models.resource import CourseResource, ResourceSegment
from app.schemas.common import EXTRACTION_MODES
from app.services.query import count_rows


def start_extraction(db: Session, resource_id: int, mode: str, user_id: int) -> ExtractionTask:
    if mode not in EXTRACTION_MODES:
        raise bad_request("Invalid extraction mode", "INVALID_EXTRACTION_MODE")
    resource = db.get(CourseResource, resource_id)
    if not resource:
        raise not_found("Resource not found", "RESOURCE_NOT_FOUND")
    if resource.parse_status not in {"parsed", "completed"}:
        raise bad_request("Resource must be parsed before extraction", "RESOURCE_NOT_PARSED")
    task = ExtractionTask(
        course_id=resource.course_id,
        resource_id=resource.id,
        mode=mode,
        status="running",
        prompt_version=PROMPT_VERSION,
        created_by=user_id,
        started_at=datetime.utcnow(),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def run_extraction_task(task_id: int) -> None:
    db = SessionLocal()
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
        segment_payloads = [
            {
                "id": seg.id,
                "course_id": seg.course_id,
                "resource_id": seg.resource_id,
                "segment_index": seg.segment_index,
                "title": seg.title,
                "content": seg.content,
                "position_label": seg.position_label,
                "char_count": seg.char_count,
            }
            for seg in segments
        ]
        segment_id_by_index = {seg.segment_index: seg.id for seg in segments}
        try:
            result, warning = run_sync(
                course.name if course else "",
                resource.original_filename if resource else "",
                segment_payloads,
                task.mode,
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
                        status="pending",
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
                        status="pending",
                    )
                )
            task.status = "completed"
            task.error_message = warning
            task.finished_at = datetime.utcnow()
        except Exception as exc:
            db.rollback()
            failed_task = db.get(ExtractionTask, task_id)
            if failed_task:
                failed_task.status = "failed"
                failed_task.error_message = str(exc)
                failed_task.finished_at = datetime.utcnow()
        db.commit()
    finally:
        db.close()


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
        select(ExtractionTask)
        .where(ExtractionTask.course_id == course_id)
        .order_by(ExtractionTask.updated_at.desc(), ExtractionTask.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def count_task_candidates(db: Session, task_id: int) -> tuple[int, int]:
    nodes = count_rows(
        db,
        ExtractionCandidateNode,
        ExtractionCandidateNode.task_id == task_id,
    )
    relations = count_rows(
        db,
        ExtractionCandidateRelation,
        ExtractionCandidateRelation.task_id == task_id,
    )
    return nodes, relations


def count_pending_task_candidates(db: Session, task_id: int) -> tuple[int, int]:
    nodes = count_rows(
        db,
        ExtractionCandidateNode,
        ExtractionCandidateNode.task_id == task_id,
        ExtractionCandidateNode.status == "pending",
    )
    relations = count_rows(
        db,
        ExtractionCandidateRelation,
        ExtractionCandidateRelation.task_id == task_id,
        ExtractionCandidateRelation.status == "pending",
    )
    return nodes, relations
