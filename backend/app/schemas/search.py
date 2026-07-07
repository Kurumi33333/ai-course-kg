from pydantic import BaseModel


class SearchResult(BaseModel):
    node_id: int
    name: str
    type: str
    chapter: str | None = None
    relation_type: str | None = None


class IntentSearchRequest(BaseModel):
    query: str


class IntentSearchResponse(BaseModel):
    intent: str
    keyword: str
    results: list[SearchResult]
