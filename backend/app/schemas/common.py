from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")

USER_ROLES = {"user", "admin"}
NODE_TYPES = {"概念", "算法", "模型", "应用", "章节"}
RELATION_TYPES = {"包含关系", "前置关系", "相关关系", "应用关系"}
TASK_STATUSES = {"pending", "running", "completed", "failed"}
CANDIDATE_STATUSES = {"pending", "accepted", "rejected", "edited"}
EXTRACTION_MODES = {"local", "llm", "hybrid"}
SEARCH_INTENTS = {
    "keyword_search",
    "prerequisite_search",
    "successor_search",
    "related_search",
    "application_search",
}


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
