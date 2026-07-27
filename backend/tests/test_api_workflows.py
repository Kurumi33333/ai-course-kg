from dataclasses import dataclass

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import hash_password
from app.models.extraction import ExtractionCandidateNode, ExtractionTask
from app.models.resource import CourseResource
from app.models.user import User


@dataclass(frozen=True)
class AuthContext:
    user_id: int
    headers: dict[str, str]


def create_auth_context(
    client: TestClient,
    session_factory: sessionmaker[Session],
    *,
    role: str,
    username: str,
) -> AuthContext:
    password = "strong-pass-123"
    with session_factory() as session:
        user = User(
            username=username,
            email=f"{username}@example.com",
            password_hash=hash_password(password),
            role=role,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        user_id = user.id

    response = client.post(
        "/api/auth/login",
        json={"username": username, "password": password},
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    return AuthContext(user_id=user_id, headers={"Authorization": f"Bearer {token}"})


def create_course(client: TestClient, auth: AuthContext, name: str) -> int:
    response = client.post(
        "/api/courses",
        headers=auth.headers,
        json={"name": name},
    )
    assert response.status_code == 200
    return response.json()["id"]


def test_regular_user_cannot_call_admin_write_endpoint(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    auth = create_auth_context(
        client,
        session_factory,
        role="user",
        username="student",
    )

    response = client.post(
        "/api/courses",
        headers=auth.headers,
        json={"name": "Unauthorized course"},
    )

    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "ADMIN_REQUIRED"


def test_graph_endpoint_keeps_courses_isolated(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="graph-admin",
    )
    first_course = create_course(client, admin, "Course A")
    second_course = create_course(client, admin, "Course B")

    for course_id, name in [(first_course, "Node A"), (second_course, "Node B")]:
        response = client.post(
            f"/api/courses/{course_id}/nodes",
            headers=admin.headers,
            json={"name": name, "type": "概念"},
        )
        assert response.status_code == 200

    response = client.get(
        f"/api/courses/{first_course}/graph",
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert [node["label"] for node in response.json()["nodes"]] == ["Node A"]


def test_course_list_returns_aggregated_graph_counts(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="course-count-admin",
    )
    course_id = create_course(client, admin, "Counted course")
    node_ids: list[int] = []
    for name in ["Source", "Target"]:
        response = client.post(
            f"/api/courses/{course_id}/nodes",
            headers=admin.headers,
            json={"name": name, "type": "概念"},
        )
        assert response.status_code == 200
        node_ids.append(response.json()["id"])

    relation = client.post(
        f"/api/courses/{course_id}/relations",
        headers=admin.headers,
        json={
            "source_node_id": node_ids[0],
            "target_node_id": node_ids[1],
            "relation_type": "前置关系",
        },
    )
    assert relation.status_code == 200

    response = client.get("/api/courses", headers=admin.headers)

    assert response.status_code == 200
    course = next(item for item in response.json()["items"] if item["id"] == course_id)
    assert course["resource_count"] == 0
    assert course["node_count"] == 2
    assert course["relation_count"] == 1


def test_candidate_enters_formal_graph_only_after_admin_review(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="review-admin",
    )
    course_id = create_course(client, admin, "Review course")

    with session_factory() as session:
        resource = CourseResource(
            course_id=course_id,
            filename="source.txt",
            original_filename="source.txt",
            file_type="txt",
            file_path="test/source.txt",
            file_size=32,
            parse_status="parsed",
            uploaded_by=admin.user_id,
        )
        session.add(resource)
        session.flush()
        task = ExtractionTask(
            course_id=course_id,
            resource_id=resource.id,
            mode="local",
            status="completed",
            created_by=admin.user_id,
        )
        session.add(task)
        session.flush()
        candidate = ExtractionCandidateNode(
            task_id=task.id,
            course_id=course_id,
            resource_id=resource.id,
            name="Reviewed node",
            type="概念",
            confidence=0.95,
            evidence_text="Reviewed node appears in source.",
            status="pending",
        )
        session.add(candidate)
        session.commit()
        candidate_id = candidate.id

    graph_before = client.get(
        f"/api/courses/{course_id}/graph",
        headers=admin.headers,
    )
    assert graph_before.status_code == 200
    assert graph_before.json()["nodes"] == []

    review_response = client.post(
        f"/api/candidate-nodes/{candidate_id}/accept",
        headers=admin.headers,
    )
    assert review_response.status_code == 200
    assert review_response.json()["status"] == "accepted"

    graph_after = client.get(
        f"/api/courses/{course_id}/graph",
        headers=admin.headers,
    )
    assert graph_after.status_code == 200
    assert [node["label"] for node in graph_after.json()["nodes"]] == ["Reviewed node"]
