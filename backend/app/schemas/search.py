from pydantic import BaseModel, Field


class SearchResult(BaseModel):
    node_id: int
    name: str
    type: str
    chapter: str | None = None
    relation_type: str | None = None


class IntentSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)


class IntentSearchResponse(BaseModel):
    intent: str
    keyword: str
    results: list[SearchResult]
