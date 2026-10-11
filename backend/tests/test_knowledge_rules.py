import pytest

from app.domain.errors import ApplicationError
from app.domain.knowledge_rules import validate_relation_endpoints


def test_relation_endpoints_must_belong_to_the_same_course() -> None:
    with pytest.raises(ApplicationError) as error:
        validate_relation_endpoints(
            course_id=1,
            source_course_id=1,
            target_course_id=2,
            source_node_id=10,
            target_node_id=20,
        )

    assert error.value.code == "COURSE_MISMATCH"


def test_relation_endpoints_must_reference_distinct_nodes() -> None:
    with pytest.raises(ApplicationError) as error:
        validate_relation_endpoints(
            course_id=1,
            source_course_id=1,
            target_course_id=1,
            source_node_id=10,
            target_node_id=10,
        )

    assert error.value.code == "INVALID_RELATION"
