from enum import StrEnum


class UserRole(StrEnum):
    USER = "user"
    ADMIN = "admin"


class KnowledgeNodeType(StrEnum):
    CONCEPT = "概念"
    ALGORITHM = "算法"
    MODEL = "模型"
    APPLICATION = "应用"
    CHAPTER = "章节"


class KnowledgeRelationType(StrEnum):
    CONTAINS = "包含关系"
    PREREQUISITE = "前置关系"
    RELATED = "相关关系"
    APPLICATION = "应用关系"


class ExtractionMode(StrEnum):
    LOCAL = "local"
    LLM = "llm"
    HYBRID = "hybrid"


DEFAULT_EXTRACTION_MODE = ExtractionMode.HYBRID


class SearchIntent(StrEnum):
    KEYWORD_SEARCH = "keyword_search"
    PREREQUISITE_SEARCH = "prerequisite_search"
    SUCCESSOR_SEARCH = "successor_search"
    RELATED_SEARCH = "related_search"
    APPLICATION_SEARCH = "application_search"


USER_ROLES = frozenset(role.value for role in UserRole)
NODE_TYPES = frozenset(node_type.value for node_type in KnowledgeNodeType)
RELATION_TYPES = frozenset(relation_type.value for relation_type in KnowledgeRelationType)
EXTRACTION_MODES = frozenset(mode.value for mode in ExtractionMode)
SEARCH_INTENTS = frozenset(intent.value for intent in SearchIntent)
