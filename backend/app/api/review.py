from fastapi import APIRouter, Query

from app.contracts.common import Page
from app.contracts.extraction import (
    BulkAcceptRequest,
    BulkAcceptResponse,
    CandidateNodeEdit,
    CandidateNodeRead,
    CandidateRelationEdit,
    CandidateRelationRead,
    RejectRequest,
    ReviewCandidateFilterStatus,
    ReviewSummary,
)
from app.core.deps import AdminUser, DbSession
from app.services.extraction_service import tasks_to_read
from app.services.review_decisions import (
    accept_node,
    accept_relation,
    bulk_accept,
    reject_node,
    reject_relation,
)
from app.services.review_queries import (
    get_review_summary,
    list_candidate_nodes,
    list_candidate_relations,
    list_course_candidate_nodes,
    list_course_candidate_relations,
)

router = APIRouter(tags=["review"])


@router.get("/courses/{course_id}/review-summary", response_model=ReviewSummary)
def review_summary(course_id: int, _: AdminUser, db: DbSession):
    counts, node_counts, relation_counts, tasks = get_review_summary(db, course_id)
    task_reads = tasks_to_read(db, tasks)
    return {
        "course_id": course_id,
        "counts": counts,
        "node_counts": node_counts,
        "relation_counts": relation_counts,
        "tasks": task_reads,
    }


@router.get("/courses/{course_id}/review-candidates/nodes", response_model=Page[CandidateNodeRead])
def course_candidate_nodes(
    course_id: int,
    _: AdminUser,
    db: DbSession,
    status: ReviewCandidateFilterStatus | None = ReviewCandidateFilterStatus.PENDING,
    task_id: int | None = Query(default=None, ge=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
):
    items, total = list_course_candidate_nodes(
        db, course_id, status.value if status else None, task_id, page, page_size
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get(
    "/courses/{course_id}/review-candidates/relations",
    response_model=Page[CandidateRelationRead],
)
def course_candidate_relations(
    course_id: int,
    _: AdminUser,
    db: DbSession,
    status: ReviewCandidateFilterStatus | None = ReviewCandidateFilterStatus.PENDING,
    task_id: int | None = Query(default=None, ge=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
):
    items, total = list_course_candidate_relations(
        db, course_id, status.value if status else None, task_id, page, page_size
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get("/extraction-tasks/{task_id}/candidate-nodes", response_model=Page[CandidateNodeRead])
def candidate_nodes(
    task_id: int,
    _: AdminUser,
    db: DbSession,
    status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
):
    items, total = list_candidate_nodes(db, task_id, status, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get(
    "/extraction-tasks/{task_id}/candidate-relations", response_model=Page[CandidateRelationRead]
)
def candidate_relations(
    task_id: int,
    _: AdminUser,
    db: DbSession,
    status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
):
    items, total = list_candidate_relations(db, task_id, status, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("/candidate-nodes/{candidate_id}/accept", response_model=CandidateNodeRead)
def accept_candidate_node(candidate_id: int, admin: AdminUser, db: DbSession):
    return accept_node(db, candidate_id, admin.id)


@router.post("/candidate-nodes/{candidate_id}/accept-with-edit", response_model=CandidateNodeRead)
def edit_candidate_node(
    candidate_id: int, payload: CandidateNodeEdit, admin: AdminUser, db: DbSession
):
    return accept_node(db, candidate_id, admin.id, payload)


@router.post("/candidate-nodes/{candidate_id}/reject", response_model=CandidateNodeRead)
def reject_candidate_node(
    candidate_id: int, payload: RejectRequest, admin: AdminUser, db: DbSession
):
    return reject_node(db, candidate_id, admin.id, payload.review_note)


@router.post("/candidate-relations/{candidate_id}/accept", response_model=CandidateRelationRead)
def accept_candidate_relation(candidate_id: int, admin: AdminUser, db: DbSession):
    return accept_relation(db, candidate_id, admin.id)


@router.post(
    "/candidate-relations/{candidate_id}/accept-with-edit", response_model=CandidateRelationRead
)
def edit_candidate_relation(
    candidate_id: int, payload: CandidateRelationEdit, admin: AdminUser, db: DbSession
):
    return accept_relation(db, candidate_id, admin.id, payload)


@router.post("/candidate-relations/{candidate_id}/reject", response_model=CandidateRelationRead)
def reject_candidate_relation(
    candidate_id: int, payload: RejectRequest, admin: AdminUser, db: DbSession
):
    return reject_relation(db, candidate_id, admin.id, payload.review_note)


@router.post("/extraction-tasks/{task_id}/bulk-accept", response_model=BulkAcceptResponse)
def bulk(task_id: int, payload: BulkAcceptRequest, admin: AdminUser, db: DbSession):
    return bulk_accept(db, task_id, payload, admin.id)
