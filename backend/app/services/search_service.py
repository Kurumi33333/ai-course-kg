import asyncio

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.ai.llm_client import LLMClient
from app.ai.prompt_builder import build_search_intent_messages
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.schemas.common import SEARCH_INTENTS


def keyword_search(db: Session, course_id: int, keyword: str, limit: int = 20) -> list[dict]:
    kw = f"%{keyword}%"
    nodes = db.scalars(
        select(KnowledgeNode)
        .where(
            KnowledgeNode.course_id == course_id,
            or_(
                KnowledgeNode.name.like(kw),
                KnowledgeNode.description.like(kw),
                KnowledgeNode.chapter.like(kw),
                KnowledgeNode.keywords_text.like(kw),
            ),
        )
        .limit(limit)
    ).all()
    return [_result(node) for node in nodes]


def intent_search(db: Session, course_id: int, query: str) -> dict:
    try:
        intent_payload = asyncio.run(LLMClient().parse_search_intent(build_search_intent_messages(query)))
        intent = intent_payload.get("intent", "keyword_search")
        keyword = intent_payload.get("keyword", query)
        if intent not in SEARCH_INTENTS:
            raise ValueError("invalid intent")
    except Exception:
        intent = _local_intent(query)
        keyword = _strip_question(query)
    return {"intent": intent, "keyword": keyword, "results": _run_intent(db, course_id, intent, keyword)}


def _run_intent(db: Session, course_id: int, intent: str, keyword: str) -> list[dict]:
    if intent == "keyword_search":
        return keyword_search(db, course_id, keyword)
    target = db.scalar(select(KnowledgeNode).where(KnowledgeNode.course_id == course_id, KnowledgeNode.name.like(f"%{keyword}%")))
    if not target:
        return keyword_search(db, course_id, keyword)
    if intent == "prerequisite_search":
        rels = db.scalars(select(KnowledgeRelation).where(KnowledgeRelation.course_id == course_id, KnowledgeRelation.target_node_id == target.id, KnowledgeRelation.relation_type == "前置关系")).all()
        return [_result(db.get(KnowledgeNode, rel.source_node_id), "前置关系") for rel in rels]
    if intent == "successor_search":
        rels = db.scalars(select(KnowledgeRelation).where(KnowledgeRelation.course_id == course_id, KnowledgeRelation.source_node_id == target.id, KnowledgeRelation.relation_type == "前置关系")).all()
        return [_result(db.get(KnowledgeNode, rel.target_node_id), "前置关系") for rel in rels]
    if intent == "related_search":
        rels = db.scalars(select(KnowledgeRelation).where(KnowledgeRelation.course_id == course_id, KnowledgeRelation.relation_type == "相关关系", or_(KnowledgeRelation.source_node_id == target.id, KnowledgeRelation.target_node_id == target.id))).all()
        return [_result(db.get(KnowledgeNode, rel.target_node_id if rel.source_node_id == target.id else rel.source_node_id), "相关关系") for rel in rels]
    if intent == "application_search":
        rels = db.scalars(select(KnowledgeRelation).where(KnowledgeRelation.course_id == course_id, KnowledgeRelation.source_node_id == target.id, KnowledgeRelation.relation_type == "应用关系")).all()
        return [_result(db.get(KnowledgeNode, rel.target_node_id), "应用关系") for rel in rels]
    return keyword_search(db, course_id, keyword)


def _result(node: KnowledgeNode | None, relation_type: str | None = None) -> dict:
    if not node:
        return {}
    return {"node_id": node.id, "name": node.name, "type": node.type, "chapter": node.chapter, "relation_type": relation_type}


def _local_intent(query: str) -> str:
    if "之前" in query or "前置" in query or "先学" in query:
        return "prerequisite_search"
    if "之后" in query or "后续" in query:
        return "successor_search"
    if "相关" in query:
        return "related_search"
    if "应用" in query or "用于" in query:
        return "application_search"
    return "keyword_search"


def _strip_question(query: str) -> str:
    for token in ["学", "学习", "之前", "之后", "要", "需要", "什么", "有哪些", "？", "?"]:
        query = query.replace(token, "")
    return query.strip() or query
