from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.normalizer import keywords_text
from app.core.errors import bad_request, conflict, not_found
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.schemas.common import NODE_TYPES, RELATION_TYPES
from app.schemas.extraction import BulkAcceptRequest, CandidateNodeEdit, CandidateRelationEdit
from app.services.course_service import get_course
from app.services.knowledge_service import find_or_create_min_node
from app.services.query import count_rows


def list_candidate_nodes(
    db: Session, task_id: int, status: str | None, page: int, page_size: int
) -> tuple[list[ExtractionCandidateNode], int]:
    criteria = [ExtractionCandidateNode.task_id == task_id]
    if status:
        criteria.append(ExtractionCandidateNode.status == status)
    total = count_rows(db, ExtractionCandidateNode, *criteria)
    items = db.scalars(
        select(ExtractionCandidateNode)
        .where(*criteria)
        .order_by(ExtractionCandidateNode.confidence.desc(), ExtractionCandidateNode.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def list_candidate_relations(
    db: Session, task_id: int, status: str | None, page: int, page_size: int
) -> tuple[list[ExtractionCandidateRelation], int]:
    criteria = [ExtractionCandidateRelation.task_id == task_id]
    if status:
        criteria.append(ExtractionCandidateRelation.status == status)
    total = count_rows(db, ExtractionCandidateRelation, *criteria)
    items = db.scalars(
        select(ExtractionCandidateRelation)
        .where(*criteria)
        .order_by(ExtractionCandidateRelation.confidence.desc(), ExtractionCandidateRelation.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def _status_criteria(model, status: str | None):
    if not status:
        return []
    if status == "accepted":
        return [model.status.in_(["accepted", "edited"])]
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


def list_course_candidate_nodes(
    db: Session,
    course_id: int,
    status: str | None,
    task_id: int | None,
    page: int,
    page_size: int,
) -> tuple[list[ExtractionCandidateNode], int]:
    get_course(db, course_id)
    criteria = [ExtractionCandidateNode.course_id == course_id]
    if task_id is not None:
        ensure_task_in_course(db, course_id, task_id)
        criteria.append(ExtractionCandidateNode.task_id == task_id)
    criteria.extend(_status_criteria(ExtractionCandidateNode, status))
    total = count_rows(db, ExtractionCandidateNode, *criteria)
    items = db.scalars(
        select(ExtractionCandidateNode)
        .where(*criteria)
        .order_by(ExtractionCandidateNode.confidence.desc(), ExtractionCandidateNode.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def list_course_candidate_relations(
    db: Session,
    course_id: int,
    status: str | None,
    task_id: int | None,
    page: int,
    page_size: int,
) -> tuple[list[ExtractionCandidateRelation], int]:
    get_course(db, course_id)
    criteria = [ExtractionCandidateRelation.course_id == course_id]
    if task_id is not None:
        ensure_task_in_course(db, course_id, task_id)
        criteria.append(ExtractionCandidateRelation.task_id == task_id)
    criteria.extend(_status_criteria(ExtractionCandidateRelation, status))
    total = count_rows(db, ExtractionCandidateRelation, *criteria)
    items = db.scalars(
        select(ExtractionCandidateRelation)
        .where(*criteria)
        .order_by(ExtractionCandidateRelation.confidence.desc(), ExtractionCandidateRelation.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def _candidate_status_counts(db: Session, model, course_id: int) -> dict[str, int]:
    return {
        "pending": count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status == "pending",
        ),
        "accepted": count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status.in_(["accepted", "edited"]),
        ),
        "rejected": count_rows(
            db,
            model,
            model.course_id == course_id,
            model.status == "rejected",
        ),
    }


def get_review_summary(
    db: Session, course_id: int
) -> tuple[dict[str, int], dict[str, int], dict[str, int], list[ExtractionTask]]:
    get_course(db, course_id)
    node_counts = _candidate_status_counts(db, ExtractionCandidateNode, course_id)
    relation_counts = _candidate_status_counts(db, ExtractionCandidateRelation, course_id)
    counts = {
        status: node_counts[status] + relation_counts[status]
        for status in ("pending", "accepted", "rejected")
    }
    tasks = db.scalars(
        select(ExtractionTask)
        .where(ExtractionTask.course_id == course_id)
        .order_by(ExtractionTask.id.desc())
    ).all()
    return counts, node_counts, relation_counts, list(tasks)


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
    if not payload.name.strip():
        raise bad_request("Node name cannot be empty", "INVALID_NODE_NAME")
    if payload.type not in NODE_TYPES:
        raise bad_request("Invalid node type", "INVALID_NODE_TYPE")
    node = db.scalar(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == cand.course_id, KnowledgeNode.name == payload.name
        )
    )
    if not node:
        node = KnowledgeNode(
            course_id=cand.course_id,
            name=payload.name,
            type=payload.type,
            chapter=payload.chapter,
            description=payload.description,
            keywords=payload.keywords or [],
            keywords_text=keywords_text(payload.keywords),
            evidence_text=payload.evidence_text,
            source_resource_id=cand.resource_id,
            source_candidate_id=cand.id,
            created_by_ai=True,
            created_by=user_id,
            updated_by=user_id,
        )
        db.add(node)
        db.flush()
    cand.status = "edited" if edit else "accepted"
    cand.final_node_id = node.id
    cand.reviewed_by = user_id
    cand.reviewed_at = datetime.utcnow()
    cand.edited_payload = edit.model_dump() if edit else None
    cand.review_note = edit.review_note if edit else None
    db.commit()
    db.refresh(cand)
    return cand


def reject_node(
    db: Session, candidate_id: int, user_id: int, note: str | None
) -> ExtractionCandidateNode:
    cand = _get_pending_node(db, candidate_id)
    cand.status = "rejected"
    cand.reviewed_by = user_id
    cand.reviewed_at = datetime.utcnow()
    cand.review_note = note
    db.commit()
    db.refresh(cand)
    return cand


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
    if relation_type not in RELATION_TYPES:
        raise bad_request("Invalid relation type", "INVALID_RELATION_TYPE")
    if source_name == target_name:
        raise bad_request("source and target cannot be same", "INVALID_RELATION")
    if confidence is not None and not 0 <= float(confidence) <= 1:
        raise bad_request("confidence must be between 0 and 1", "INVALID_CONFIDENCE")
    source, created_source = find_or_create_min_node(
        db, cand.course_id, source_name, user_id, cand.resource_id, cand.id
    )
    target, created_target = find_or_create_min_node(
        db, cand.course_id, target_name, user_id, cand.resource_id, cand.id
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
        relation = KnowledgeRelation(
            course_id=cand.course_id,
            source_node_id=source.id,
            target_node_id=target.id,
            relation_type=relation_type,
            confidence=confidence,
            evidence_text=evidence_text,
            source_resource_id=cand.resource_id,
            source_candidate_id=cand.id,
            created_by_ai=True,
            created_by=user_id,
            updated_by=user_id,
        )
        db.add(relation)
        db.flush()
    created = []
    if created_source:
        created.append({"id": source.id, "name": source.name, "type": source.type})
    if created_target:
        created.append({"id": target.id, "name": target.name, "type": target.type})
    cand.status = "edited" if edit else "accepted"
    cand.final_relation_id = relation.id
    cand.reviewed_by = user_id
    cand.reviewed_at = datetime.utcnow()
    cand.edited_payload = edit.model_dump() if edit else None
    cand.review_note = edit.review_note if edit else None
    cand.auto_created_nodes = created
    db.commit()
    db.refresh(cand)
    return cand


def reject_relation(
    db: Session, candidate_id: int, user_id: int, note: str | None
) -> ExtractionCandidateRelation:
    cand = _get_pending_relation(db, candidate_id)
    cand.status = "rejected"
    cand.reviewed_by = user_id
    cand.reviewed_at = datetime.utcnow()
    cand.review_note = note
    db.commit()
    db.refresh(cand)
    return cand


def bulk_accept(db: Session, task_id: int, payload: BulkAcceptRequest, user_id: int) -> dict:
    if not 0 <= payload.min_confidence <= 1:
        raise bad_request("confidence must be between 0 and 1", "INVALID_CONFIDENCE")
    accepted_nodes = 0
    accepted_relations = 0
    failed_nodes: list[dict] = []
    failed_relations: list[dict] = []
    if payload.include_nodes:
        nodes = db.scalars(
            select(ExtractionCandidateNode).where(
                ExtractionCandidateNode.task_id == task_id,
                ExtractionCandidateNode.status == "pending",
                ExtractionCandidateNode.confidence >= payload.min_confidence,
            )
        ).all()
        for cand in nodes:
            try:
                accept_node(db, cand.id, user_id)
                accepted_nodes += 1
            except Exception as exc:
                db.rollback()
                failed_nodes.append({"candidate_id": cand.id, "reason": str(exc)})
    if payload.include_relations:
        relations = db.scalars(
            select(ExtractionCandidateRelation).where(
                ExtractionCandidateRelation.task_id == task_id,
                ExtractionCandidateRelation.status == "pending",
                ExtractionCandidateRelation.confidence >= payload.min_confidence,
            )
        ).all()
        for cand in relations:
            try:
                accept_relation(db, cand.id, user_id)
                accepted_relations += 1
            except Exception as exc:
                db.rollback()
                failed_relations.append({"candidate_id": cand.id, "reason": str(exc)})
    return {
        "accepted_nodes": accepted_nodes,
        "accepted_relations": accepted_relations,
        "failed_nodes": failed_nodes,
        "failed_relations": failed_relations,
    }


def _get_pending_node(db: Session, candidate_id: int) -> ExtractionCandidateNode:
    cand = db.get(ExtractionCandidateNode, candidate_id)
    if not cand:
        raise not_found("Candidate node not found", "CANDIDATE_NODE_NOT_FOUND")
    if cand.status != "pending":
        raise conflict("Candidate already reviewed", "CANDIDATE_REVIEWED")
    return cand


def _get_pending_relation(db: Session, candidate_id: int) -> ExtractionCandidateRelation:
    cand = db.get(ExtractionCandidateRelation, candidate_id)
    if not cand:
        raise not_found("Candidate relation not found", "CANDIDATE_RELATION_NOT_FOUND")
    if cand.status != "pending":
        raise conflict("Candidate already reviewed", "CANDIDATE_REVIEWED")
    return cand
