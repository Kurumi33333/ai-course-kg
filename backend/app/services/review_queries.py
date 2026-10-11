from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from app.contracts.extraction import ReviewCounts
from app.domain.errors import not_found
from app.domain.statuses import CandidateStatus
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.services.candidate_types import CandidateModel
from app.services.course_service import get_course
from app.services.query import count_rows, paginate_statement


def _list_candidates(
    db: Session,
    model: type[CandidateModel],
    criteria: list[ColumnElement[bool]],
    page: int,
    page_size: int,
) -> tuple[list[CandidateModel], int]:
    total = count_rows(db, model, *criteria)
    items = db.scalars(
        paginate_statement(
            select(model).where(*criteria).order_by(model.confidence.desc(), model.id),
            page,
            page_size,
        )
    ).all()
    return list(items), total


def _list_task_candidates(
    db: Session,
    model: type[CandidateModel],
    task_id: int,
    status: str | None,
    page: int,
    page_size: int,
) -> tuple[list[CandidateModel], int]:
    criteria: list[ColumnElement[bool]] = [model.task_id == task_id]
    if status:
        criteria.append(model.status == status)
    return _list_candidates(db, model, criteria, page, page_size)


def list_candidate_nodes(
    db: Session, task_id: int, status: str | None, page: int, page_size: int
) -> tuple[list[ExtractionCandidateNode], int]:
    return _list_task_candidates(db, ExtractionCandidateNode, task_id, status, page, page_size)


def list_candidate_relations(
    db: Session, task_id: int, status: str | None, page: int, page_size: int
) -> tuple[list[ExtractionCandidateRelation], int]:
    return _list_task_candidates(db, ExtractionCandidateRelation, task_id, status, page, page_size)


def _status_criteria(model: type[CandidateModel], status: str | None) -> list[ColumnElement[bool]]:
    if not status:
        return []
    if status == CandidateStatus.ACCEPTED:
        return [model.status.in_([CandidateStatus.ACCEPTED.value, CandidateStatus.EDITED.value])]
    return [model.status == status]


def ensure_task_in_course(db: Session, course_id: int, task_id: int) -> ExtractionTask:
    task = db.scalar(
        select(ExtractionTask).where(
            ExtractionTask.id == task_id,
            ExtractionTask.course_id == course_id,
        )
    )
    if not task:
        # Do not expose whether a task exists in another course.
        raise not_found("Extraction task not found", "TASK_NOT_FOUND")
    return task


def _list_course_candidates(
    db: Session,
    model: type[CandidateModel],
    course_id: int,
    status: str | None,
    task_id: int | None,
    page: int,
    page_size: int,
) -> tuple[list[CandidateModel], int]:
    get_course(db, course_id)
    criteria: list[ColumnElement[bool]] = [model.course_id == course_id]
    if task_id is not None:
        ensure_task_in_course(db, course_id, task_id)
        criteria.append(model.task_id == task_id)
    criteria.extend(_status_criteria(model, status))
    return _list_candidates(db, model, criteria, page, page_size)


def list_course_candidate_nodes(
    db: Session,
    course_id: int,
    status: str | None,
    task_id: int | None,
    page: int,
    page_size: int,
) -> tuple[list[ExtractionCandidateNode], int]:
    return _list_course_candidates(
        db, ExtractionCandidateNode, course_id, status, task_id, page, page_size
    )


def list_course_candidate_relations(
    db: Session,
    course_id: int,
    status: str | None,
    task_id: int | None,
    page: int,
    page_size: int,
) -> tuple[list[ExtractionCandidateRelation], int]:
    return _list_course_candidates(
        db, ExtractionCandidateRelation, course_id, status, task_id, page, page_size
    )


def _candidate_status_counts(
    db: Session, model: type[CandidateModel], course_id: int
) -> ReviewCounts:
    return ReviewCounts(
        pending=count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status == CandidateStatus.PENDING.value,
        ),
        accepted=count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status.in_([CandidateStatus.ACCEPTED.value, CandidateStatus.EDITED.value]),
        ),
        rejected=count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status == CandidateStatus.REJECTED.value,
        ),
    )


def get_review_summary(
    db: Session, course_id: int
) -> tuple[ReviewCounts, ReviewCounts, ReviewCounts, list[ExtractionTask]]:
    get_course(db, course_id)
    node_counts = _candidate_status_counts(db, ExtractionCandidateNode, course_id)
    relation_counts = _candidate_status_counts(db, ExtractionCandidateRelation, course_id)
    counts = ReviewCounts(
        pending=node_counts.pending + relation_counts.pending,
        accepted=node_counts.accepted + relation_counts.accepted,
        rejected=node_counts.rejected + relation_counts.rejected,
    )
    tasks = db.scalars(
        select(ExtractionTask)
        .where(ExtractionTask.course_id == course_id)
        .order_by(ExtractionTask.id.desc())
    ).all()
    return counts, node_counts, relation_counts, list(tasks)
