from fastapi import APIRouter, Query

from app.contracts.search import IntentSearchRequest, IntentSearchResponse, SearchResult
from app.core.deps import CurrentUser, DbSession
from app.services.search_service import intent_search, keyword_search

router = APIRouter(tags=["search"])


@router.get("/courses/{course_id}/search", response_model=list[SearchResult])
def search(course_id: int, _: CurrentUser, db: DbSession, keyword: str = Query(min_length=1)):
    return keyword_search(db, course_id, keyword)


@router.post("/courses/{course_id}/search/intent", response_model=IntentSearchResponse)
def intent(course_id: int, payload: IntentSearchRequest, _: CurrentUser, db: DbSession):
    return intent_search(db, course_id, payload.query)
