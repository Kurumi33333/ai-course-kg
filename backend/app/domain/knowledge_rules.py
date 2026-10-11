"""Pure validation rules for formal knowledge nodes and relations."""

from .constants import NODE_TYPES, RELATION_TYPES
from .errors import bad_request


def validate_node_fields(
    name: str | None,
    node_type: str | None,
    *,
    empty_name_message: str = "Node name is required",
) -> None:
    if not isinstance(name, str) or not name.strip():
        raise bad_request(empty_name_message, "INVALID_NODE_NAME")
    if node_type not in NODE_TYPES:
        raise bad_request("Invalid node type", "INVALID_NODE_TYPE")


def validate_relation_type(relation_type: str) -> None:
    if relation_type not in RELATION_TYPES:
        raise bad_request("Invalid relation type", "INVALID_RELATION_TYPE")


def validate_relation_endpoints(
    *,
    course_id: int,
    source_course_id: int,
    target_course_id: int,
    source_node_id: int,
    target_node_id: int,
) -> None:
    if source_course_id != course_id or target_course_id != course_id:
        raise bad_request("Relation nodes must belong to same course", "COURSE_MISMATCH")
    if source_node_id == target_node_id:
        raise bad_request("source_node_id and target_node_id cannot be same", "INVALID_RELATION")
