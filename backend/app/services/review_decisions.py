import logging
from collections.abc import Callable, Iterable

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.contracts.extraction import (
    BulkAcceptFailure,
    BulkAcceptRequest,
    BulkAcceptResponse,
    CandidateNodeEdit,
    CandidateRelationEdit,
)
from app.core.redis_cache import invalidate_course_graph_cache
from app.core.time import utc_now_naive
from app.domain.errors import ApplicationError, bad_request, conflict, not_found
from app.domain.knowledge_rules import (
    validate_node_fields,
    validate_relation_endpoints,
    validate_relation_type,
)
from app.domain.statuses import CandidateStatus
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
)
from app.models.knowledge import KnowledgeRelation
from app.services.candidate_types import CandidateModel
from app.services.knowledge_persistence import (
    build_knowledge_node,
    build_knowledge_relation,
    find_course_node_by_name,
    find_or_create_min_node,
)

logger = logging.getLogger(__name__)


def _validate_confidence(confidence: float | None) -> None:
    if confidence is not None and not 0 <= confidence <= 1:
        raise bad_request("confidence must be between 0 and 1", "INVALID_CONFIDENCE")


def _commit_candidate_decision(
    db: Session,
    candidate: CandidateModel,
    user_id: int,
    status: CandidateStatus,
    *,
    edited_payload: dict[str, object] | None = None,
    review_note: str | None = None,
) -> CandidateModel:
    candidate.status = status.value
    candidate.reviewed_by = user_id
    candidate.reviewed_at = utc_now_naive()
    candidate.edited_payload = edited_payload
    candidate.review_note = review_note
    db.commit()
    db.refresh(candidate)
    if status in {CandidateStatus.ACCEPTED, CandidateStatus.EDITED}:
        invalidate_course_graph_cache(candidate.course_id)
    return candidate


def accept_node(
    db: Session, candidate_id: int, user_id: int, edit: CandidateNodeEdit | None = None
) -> ExtractionCandidateNode:
    cand = _get_pending_node(db, candidate_id)
    payload = edit or CandidateNodeEdit(
        name=cand.name,
        type=cand.type,
        chapter=cand.chapter,
        description=cand.description,
        keywords=cand.keywords or [],
        evidence_text=cand.evidence_text,
    )
    validate_node_fields(
        payload.name,
        payload.type,
        empty_name_message="Node name cannot be empty",
    )
    node = find_course_node_by_name(db, cand.course_id, payload.name)
    if not node:
        node = build_knowledge_node(
            course_id=cand.course_id,
            name=payload.name,
            node_type=payload.type,
            chapter=payload.chapter,
            description=payload.description,
            keywords=payload.keywords,
            evidence_text=payload.evidence_text,
            user_id=user_id,
            source_resource_id=cand.resource_id,
            source_candidate_id=cand.id,
            created_by_ai=True,
        )
        db.add(node)
        db.flush()
    cand.final_node_id = node.id
    return _commit_candidate_decision(
        db,
        cand,
        user_id,
        CandidateStatus.EDITED if edit else CandidateStatus.ACCEPTED,
        edited_payload=edit.model_dump() if edit else None,
        review_note=edit.review_note if edit else None,
    )


def reject_node(
    db: Session, candidate_id: int, user_id: int, note: str | None
) -> ExtractionCandidateNode:
    cand = _get_pending_node(db, candidate_id)
    return _reject_candidate(db, cand, user_id, note)


def accept_relation(
    db: Session, candidate_id: int, user_id: int, edit: CandidateRelationEdit | None = None
) -> ExtractionCandidateRelation:
    cand = _get_pending_relation(db, candidate_id)
    source_name = (edit.source_name if edit else cand.source_name).strip()
    target_name = (edit.target_name if edit else cand.target_name).strip()
    relation_type = (edit.relation_type if edit else cand.relation_type).strip()
    evidence_text = edit.evidence_text if edit else cand.evidence_text
    confidence = edit.confidence if edit else cand.confidence
    if not source_name or not target_name:
        raise bad_request("source and target cannot be empty", "INVALID_RELATION_NAME")
    validate_relation_type(relation_type)
    if source_name == target_name:
        raise bad_request("source and target cannot be same", "INVALID_RELATION")
    _validate_confidence(confidence)
    source, created_source = find_or_create_min_node(
        db, cand.course_id, source_name, user_id, cand.resource_id, cand.id
    )
    target, created_target = find_or_create_min_node(
        db, cand.course_id, target_name, user_id, cand.resource_id, cand.id
    )
    validate_relation_endpoints(
        course_id=cand.course_id,
        source_course_id=source.course_id,
        target_course_id=target.course_id,
        source_node_id=source.id,
        target_node_id=target.id,
    )
    existing = db.scalar(
        select(KnowledgeRelation).where(
            KnowledgeRelation.course_id == cand.course_id,
            KnowledgeRelation.source_node_id == source.id,
            KnowledgeRelation.target_node_id == target.id,
            KnowledgeRelation.relation_type == relation_type,
        )
    )
    if existing:
        relation = existing
    else:
        relation = build_knowledge_relation(
            course_id=cand.course_id,
            source_node_id=source.id,
            target_node_id=target.id,
            relation_type=relation_type,
            confidence=confidence,
            evidence_text=evidence_text,
            user_id=user_id,
            source_resource_id=cand.resource_id,
            source_candidate_id=cand.id,
            created_by_ai=True,
        )
        db.add(relation)
        db.flush()
    created: list[dict[str, object]] = []
    if created_source:
        created.append({"id": source.id, "name": source.name, "type": source.type})
    if created_target:
        created.append({"id": target.id, "name": target.name, "type": target.type})
    cand.final_relation_id = relation.id
    cand.auto_created_nodes = created
    return _commit_candidate_decision(
        db,
        cand,
        user_id,
        CandidateStatus.EDITED if edit else CandidateStatus.ACCEPTED,
        edited_payload=edit.model_dump() if edit else None,
        review_note=edit.review_note if edit else None,
    )


def reject_relation(
    db: Session, candidate_id: int, user_id: int, note: str | None
) -> ExtractionCandidateRelation:
    cand = _get_pending_relation(db, candidate_id)
    return _reject_candidate(db, cand, user_id, note)


def _reject_candidate(
    db: Session,
    candidate: CandidateModel,
    user_id: int,
    note: str | None,
) -> CandidateModel:
    return _commit_candidate_decision(
        db,
        candidate,
        user_id,
        CandidateStatus.REJECTED,
        review_note=note,
    )


def _bulk_accept_candidates(
    db: Session,
    candidates: Iterable[CandidateModel],
    user_id: int,
    accept_candidate: Callable[[Session, int, int], CandidateModel],
) -> tuple[int, list[BulkAcceptFailure]]:
    accepted = 0
    failures: list[BulkAcceptFailure] = []
    for candidate in candidates:
        try:
            accept_candidate(db, candidate.id, user_id)
            accepted += 1
        except ApplicationError as exc:
            db.rollback()
            failures.append(BulkAcceptFailure(candidate_id=candidate.id, reason=exc.message))
        except Exception:
            db.rollback()
            logger.exception("Bulk review failed for candidate %s", candidate.id)
            failures.append(
                BulkAcceptFailure(candidate_id=candidate.id, reason="处理失败，请稍后重试。")
            )
    return accepted, failures


def bulk_accept(
    db: Session, task_id: int, payload: BulkAcceptRequest, user_id: int
) -> BulkAcceptResponse:
    _validate_confidence(payload.min_confidence)
    accepted_nodes = 0
    accepted_relations = 0
    failed_nodes: list[BulkAcceptFailure] = []
    failed_relations: list[BulkAcceptFailure] = []
    if payload.include_nodes:
        nodes = db.scalars(
            select(ExtractionCandidateNode).where(
                ExtractionCandidateNode.task_id == task_id,
                ExtractionCandidateNode.status == CandidateStatus.PENDING.value,
                ExtractionCandidateNode.confidence >= payload.min_confidence,
            )
        ).all()
        accepted_nodes, failed_nodes = _bulk_accept_candidates(db, nodes, user_id, accept_node)
    if payload.include_relations:
        relations = db.scalars(
            select(ExtractionCandidateRelation).where(
                ExtractionCandidateRelation.task_id == task_id,
                ExtractionCandidateRelation.status == CandidateStatus.PENDING.value,
                ExtractionCandidateRelation.confidence >= payload.min_confidence,
            )
        ).all()
        accepted_relations, failed_relations = _bulk_accept_candidates(
            db, relations, user_id, accept_relation
        )
    return BulkAcceptResponse(
        accepted_nodes=accepted_nodes,
        accepted_relations=accepted_relations,
        failed_nodes=failed_nodes,
        failed_relations=failed_relations,
    )


def _get_pending_node(db: Session, candidate_id: int) -> ExtractionCandidateNode:
    return _get_pending_candidate(
        db,
        ExtractionCandidateNode,
        candidate_id,
        "Candidate node not found",
        "CANDIDATE_NODE_NOT_FOUND",
    )


def _get_pending_relation(db: Session, candidate_id: int) -> ExtractionCandidateRelation:
    return _get_pending_candidate(
        db,
        ExtractionCandidateRelation,
        candidate_id,
        "Candidate relation not found",
        "CANDIDATE_RELATION_NOT_FOUND",
    )


def _get_pending_candidate(
    db: Session,
    model: type[CandidateModel],
    candidate_id: int,
    not_found_message: str,
    not_found_code: str,
) -> CandidateModel:
    candidate = db.get(model, candidate_id)
    if candidate is None:
        raise not_found(not_found_message, not_found_code)
    if candidate.status != CandidateStatus.PENDING.value:
        raise conflict("Candidate already reviewed", "CANDIDATE_REVIEWED")
    return candidate
