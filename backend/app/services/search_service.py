import asyncio
from collections.abc import Iterable
from typing import Literal

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.ai.llm_client import LLMClient, LLMError
from app.ai.prompt_builder import build_search_intent_messages
from app.contracts.search import IntentSearchResponse, SearchResult
from app.domain.constants import SEARCH_INTENTS, KnowledgeRelationType, SearchIntent
from app.domain.search_intent import infer_search_intent, strip_search_question
from app.models.knowledge import KnowledgeNode, KnowledgeRelation

RelationDirection = Literal["incoming", "outgoing"]

_DIRECTIONAL_RELATION_SEARCHES: dict[str, tuple[KnowledgeRelationType, RelationDirection]] = {
    SearchIntent.PREREQUISITE_SEARCH.value: (KnowledgeRelationType.PREREQUISITE, "incoming"),
    SearchIntent.SUCCESSOR_SEARCH.value: (KnowledgeRelationType.PREREQUISITE, "outgoing"),
    SearchIntent.APPLICATION_SEARCH.value: (KnowledgeRelationType.APPLICATION, "outgoing"),
}


def keyword_search(
    db: Session, course_id: int, keyword: str, limit: int = 20
) -> list[SearchResult]:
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
    return _results(nodes)


def intent_search(db: Session, course_id: int, query: str) -> IntentSearchResponse:
    try:
        intent_payload = asyncio.run(
            LLMClient().parse_search_intent(build_search_intent_messages(query))
        )
        raw_intent = intent_payload.get("intent")
        raw_keyword = intent_payload.get("keyword")
        intent = raw_intent if isinstance(raw_intent, str) else "keyword_search"
        keyword = raw_keyword if isinstance(raw_keyword, str) else query
        if intent not in SEARCH_INTENTS:
            raise ValueError("invalid intent")
    except (LLMError, ValueError):
        intent = infer_search_intent(query)
        keyword = strip_search_question(query)
    results = _run_intent(db, course_id, intent, keyword)
    return IntentSearchResponse(
        intent=intent,
        keyword=keyword,
        results=results,
    )


def _run_intent(db: Session, course_id: int, intent: str, keyword: str) -> list[SearchResult]:
    if intent == SearchIntent.KEYWORD_SEARCH.value:
        return keyword_search(db, course_id, keyword)
    target = db.scalar(
        select(KnowledgeNode).where(
            KnowledgeNode.course_id == course_id, KnowledgeNode.name.like(f"%{keyword}%")
        )
    )
    if not target:
        return keyword_search(db, course_id, keyword)
    directional_search = _DIRECTIONAL_RELATION_SEARCHES.get(intent)
    if directional_search:
        relation_type, direction = directional_search
        return _search_directional_relations(
            db,
            course_id,
            target.id,
            relation_type,
            direction,
        )
    if intent == SearchIntent.RELATED_SEARCH.value:
        related_nodes = db.scalars(
            select(KnowledgeNode)
            .join(
                KnowledgeRelation,
                or_(
                    and_(
                        KnowledgeRelation.source_node_id == target.id,
                        KnowledgeRelation.target_node_id == KnowledgeNode.id,
                    ),
                    and_(
                        KnowledgeRelation.target_node_id == target.id,
                        KnowledgeRelation.source_node_id == KnowledgeNode.id,
                    ),
                ),
            )
            .where(
                KnowledgeRelation.course_id == course_id,
                KnowledgeRelation.relation_type == KnowledgeRelationType.RELATED.value,
                KnowledgeNode.course_id == course_id,
            )
        ).all()
        return _results(
            related_nodes,
            KnowledgeRelationType.RELATED.value,
        )
    return keyword_search(db, course_id, keyword)


def _search_directional_relations(
    db: Session,
    course_id: int,
    target_node_id: int,
    relation_type: KnowledgeRelationType,
    direction: RelationDirection,
) -> list[SearchResult]:
    is_incoming = direction == "incoming"
    neighbor_id = (
        KnowledgeRelation.source_node_id if is_incoming else KnowledgeRelation.target_node_id
    )
    target_id = (
        KnowledgeRelation.target_node_id if is_incoming else KnowledgeRelation.source_node_id
    )
    neighbors = db.scalars(
        select(KnowledgeNode)
        .join(KnowledgeRelation, neighbor_id == KnowledgeNode.id)
        .where(
            KnowledgeRelation.course_id == course_id,
            KnowledgeRelation.relation_type == relation_type.value,
            target_id == target_node_id,
            KnowledgeNode.course_id == course_id,
        )
    ).all()
    return _results(
        neighbors,
        relation_type.value,
    )


def _results(
    nodes: Iterable[KnowledgeNode | None], relation_type: str | None = None
) -> list[SearchResult]:
    results = (_result(node, relation_type) for node in nodes)
    return [result for result in results if result is not None]


def _result(node: KnowledgeNode | None, relation_type: str | None = None) -> SearchResult | None:
    if node is None:
        return None
    return SearchResult(
        node_id=node.id,
        name=node.name,
        type=node.type,
        chapter=node.chapter,
        relation_type=relation_type,
    )
