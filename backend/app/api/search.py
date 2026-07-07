from fastapi import APIRouter, Query

from app.core.deps import CurrentUser, DbSession
from app.schemas.search import IntentSearchRequest, IntentSearchResponse, SearchResult
from app.services.search_service import intent_search, keyword_search

router = APIRouter(tags=["search"])


@router.get("/courses/{course_id}/search", response_model=list[SearchResult])
def search(course_id: int, _: CurrentUser, db: DbSession, keyword: str = Query(min_length=1)):
    return [item for item in keyword_search(db, course_id, keyword) if item]


@router.post("/courses/{course_id}/search/intent", response_model=IntentSearchResponse)
def intent(course_id: int, payload: IntentSearchRequest, _: CurrentUser, db: DbSession):
    data = intent_search(db, course_id, payload.query)
    data["results"] = [item for item in data["results"] if item]
    return data
