from dataclasses import dataclass

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.ai.llm_client import LLMClient, LLMError
from app.core.security import hash_password
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.models.knowledge import KnowledgeRelation
from app.models.resource import CourseResource, ResourceSegment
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


def test_intent_search_fallback_keeps_courses_isolated(
    client: TestClient,
    session_factory: sessionmaker[Session],
    monkeypatch,
) -> None:
    async def fail_parse_search_intent(_client, _messages) -> dict[str, object]:
        raise LLMError("LLM is not configured")

    monkeypatch.setattr(LLMClient, "parse_search_intent", fail_parse_search_intent)
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="intent-search-admin",
    )
    first_course = create_course(client, admin, "Search scope A")
    second_course = create_course(client, admin, "Search scope B")

    def add_node(course_id: int, name: str) -> int:
        response = client.post(
            f"/api/courses/{course_id}/nodes",
            headers=admin.headers,
            json={"name": name, "type": "概念"},
        )
        assert response.status_code == 200
        return response.json()["id"]

    course_nodes = [
        (first_course, add_node(first_course, "梯度下降"), add_node(first_course, "神经网络")),
        (second_course, add_node(second_course, "概率论"), add_node(second_course, "神经网络")),
    ]
    for course_id, source_node_id, target_node_id in course_nodes:
        response = client.post(
            f"/api/courses/{course_id}/relations",
            headers=admin.headers,
            json={
                "source_node_id": source_node_id,
                "target_node_id": target_node_id,
                "relation_type": "前置关系",
            },
        )
        assert response.status_code == 200

    response = client.post(
        f"/api/courses/{first_course}/search/intent",
        headers=admin.headers,
        json={"query": "学习神经网络之前需要学什么？"},
    )

    assert response.status_code == 200
    assert response.json()["intent"] == "prerequisite_search"
    assert response.json()["keyword"] == "神经网络"
    assert [result["name"] for result in response.json()["results"]] == ["梯度下降"]


def test_review_summary_and_candidates_keep_course_scope(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="review-summary-admin",
    )
    student = create_auth_context(
        client,
        session_factory,
        role="user",
        username="review-summary-student",
    )
    first_course = create_course(client, admin, "Review scope A")
    second_course = create_course(client, admin, "Review scope B")

    with session_factory() as session:
        resources = [
            CourseResource(
                course_id=first_course,
                filename="a.txt",
                original_filename="A source.txt",
                file_type="txt",
                file_path="test/a.txt",
                file_size=1,
                parse_status="parsed",
                uploaded_by=admin.user_id,
            ),
            CourseResource(
                course_id=second_course,
                filename="b.txt",
                original_filename="B source.txt",
                file_type="txt",
                file_path="test/b.txt",
                file_size=1,
                parse_status="parsed",
                uploaded_by=admin.user_id,
            ),
        ]
        session.add_all(resources)
        session.flush()
        first_task = ExtractionTask(
            course_id=first_course,
            resource_id=resources[0].id,
            mode="local",
            status="completed",
            created_by=admin.user_id,
        )
        second_task = ExtractionTask(
            course_id=second_course,
            resource_id=resources[1].id,
            mode="local",
            status="completed",
            created_by=admin.user_id,
        )
        session.add_all([first_task, second_task])
        session.flush()
        session.add_all(
            [
                ExtractionCandidateNode(
                    task_id=first_task.id,
                    course_id=first_course,
                    resource_id=resources[0].id,
                    name="A node",
                    type="概念",
                    confidence=0.9,
                    status="pending",
                ),
                ExtractionCandidateRelation(
                    task_id=first_task.id,
                    course_id=first_course,
                    resource_id=resources[0].id,
                    source_name="A source",
                    target_name="A target",
                    relation_type="前置关系",
                    confidence=0.8,
                    status="pending",
                ),
                ExtractionCandidateNode(
                    task_id=second_task.id,
                    course_id=second_course,
                    resource_id=resources[1].id,
                    name="B node",
                    type="概念",
                    confidence=0.95,
                    status="pending",
                ),
            ]
        )
        session.commit()
        first_task_id = first_task.id
        second_task_id = second_task.id

    summary = client.get(
        f"/api/courses/{first_course}/review-summary",
        headers=admin.headers,
    )
    assert summary.status_code == 200
    assert summary.json()["counts"] == {"pending": 2, "accepted": 0, "rejected": 0}
    assert summary.json()["node_counts"]["pending"] == 1
    assert summary.json()["relation_counts"]["pending"] == 1
    assert [task["id"] for task in summary.json()["tasks"]] == [first_task_id]
    assert summary.json()["tasks"][0]["pending_candidate_node_count"] == 1

    candidates = client.get(
        f"/api/courses/{first_course}/review-candidates/nodes",
        headers=admin.headers,
    )
    assert candidates.status_code == 200
    assert [item["name"] for item in candidates.json()["items"]] == ["A node"]

    relation_candidates = client.get(
        f"/api/courses/{first_course}/review-candidates/relations",
        headers=admin.headers,
    )
    assert relation_candidates.status_code == 200
    assert [item["source_name"] for item in relation_candidates.json()["items"]] == ["A source"]

    cross_course_task = client.get(
        f"/api/courses/{first_course}/review-candidates/nodes?task_id={second_task_id}",
        headers=admin.headers,
    )
    assert cross_course_task.status_code == 404
    assert cross_course_task.json()["detail"]["code"] == "TASK_NOT_FOUND"

    cross_course_relation_task = client.get(
        f"/api/courses/{first_course}/review-candidates/relations?task_id={second_task_id}",
        headers=admin.headers,
    )
    assert cross_course_relation_task.status_code == 404
    assert cross_course_relation_task.json()["detail"]["code"] == "TASK_NOT_FOUND"

    student_summary = client.get(
        f"/api/courses/{first_course}/review-summary",
        headers=student.headers,
    )
    assert student_summary.status_code == 403
    assert student_summary.json()["detail"]["code"] == "ADMIN_REQUIRED"


def test_course_list_and_detail_return_aggregated_counts(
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
    with session_factory() as session:
        session.add(
            CourseResource(
                course_id=course_id,
                filename="source.txt",
                original_filename="source.txt",
                file_type="txt",
                file_path="test/source.txt",
                file_size=1,
                parse_status="parsed",
                uploaded_by=admin.user_id,
            )
        )
        session.commit()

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
    listed_course = next(item for item in response.json()["items"] if item["id"] == course_id)
    detail_response = client.get(f"/api/courses/{course_id}", headers=admin.headers)

    assert detail_response.status_code == 200
    expected_counts = {"resource_count": 1, "node_count": 2, "relation_count": 1}
    for course in (listed_course, detail_response.json()):
        assert {key: course[key] for key in expected_counts} == expected_counts


def test_relation_cannot_connect_nodes_from_different_courses(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="cross-course-relation-admin",
    )
    source_course_id = create_course(client, admin, "Source course")
    target_course_id = create_course(client, admin, "Target course")
    source = client.post(
        f"/api/courses/{source_course_id}/nodes",
        headers=admin.headers,
        json={"name": "Source node", "type": "概念"},
    )
    target = client.post(
        f"/api/courses/{target_course_id}/nodes",
        headers=admin.headers,
        json={"name": "Target node", "type": "概念"},
    )

    assert source.status_code == 200
    assert target.status_code == 200
    response = client.post(
        f"/api/courses/{source_course_id}/relations",
        headers=admin.headers,
        json={
            "source_node_id": source.json()["id"],
            "target_node_id": target.json()["id"],
            "relation_type": "前置关系",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "COURSE_MISMATCH"


def test_graph_node_reads_hide_mis_scoped_relation_endpoints(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="mis-scoped-graph-admin",
    )
    first_course_id = create_course(client, admin, "Graph course A")
    second_course_id = create_course(client, admin, "Graph course B")
    course_node = client.post(
        f"/api/courses/{first_course_id}/nodes",
        headers=admin.headers,
        json={"name": "Course A node", "type": "概念"},
    )
    foreign_node = client.post(
        f"/api/courses/{second_course_id}/nodes",
        headers=admin.headers,
        json={"name": "Course B node", "type": "概念"},
    )
    assert course_node.status_code == 200
    assert foreign_node.status_code == 200

    with session_factory() as session:
        session.add(
            KnowledgeRelation(
                course_id=first_course_id,
                source_node_id=foreign_node.json()["id"],
                target_node_id=course_node.json()["id"],
                relation_type="前置关系",
            )
        )
        session.commit()

    neighbors = client.get(
        f"/api/nodes/{course_node.json()['id']}/neighbors",
        headers=admin.headers,
    )
    relations = client.get(
        f"/api/courses/{first_course_id}/relations",
        headers=admin.headers,
    )
    graph = client.get(
        f"/api/courses/{first_course_id}/graph",
        headers=admin.headers,
    )
    detail = client.get(
        f"/api/nodes/{course_node.json()['id']}",
        headers=admin.headers,
    )
    learning_path = client.get(
        f"/api/nodes/{course_node.json()['id']}/learning-path",
        headers=admin.headers,
    )

    assert (
        neighbors.status_code
        == relations.status_code
        == graph.status_code
        == detail.status_code
        == learning_path.status_code
        == 200
    )
    assert [node["label"] for node in neighbors.json()["nodes"]] == ["Course A node"]
    assert neighbors.json()["relations"] == []
    assert relations.json()["items"] == []
    assert relations.json()["total"] == 0
    assert graph.json()["edges"] == []
    assert detail.json()["prerequisites"] == []
    assert [node["label"] for node in learning_path.json()["path"]] == ["Course A node"]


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


def test_review_rejects_invalid_edits_and_reports_bulk_failures(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="review-validation-admin",
    )
    course_id = create_course(client, admin, "Review validation course")

    with session_factory() as session:
        resource = CourseResource(
            course_id=course_id,
            filename="validation.txt",
            original_filename="validation.txt",
            file_type="txt",
            file_path="test/validation.txt",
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
        node_candidate = ExtractionCandidateNode(
            task_id=task.id,
            course_id=course_id,
            resource_id=resource.id,
            name="Validated node",
            type="不支持",
            confidence=0.98,
            status="pending",
        )
        relation_candidate = ExtractionCandidateRelation(
            task_id=task.id,
            course_id=course_id,
            resource_id=resource.id,
            source_name="Source",
            target_name="Target",
            relation_type="前置关系",
            confidence=0.98,
            status="pending",
        )
        session.add_all([node_candidate, relation_candidate])
        session.commit()
        node_id = node_candidate.id
        relation_id = relation_candidate.id
        task_id = task.id

    invalid_node = client.post(
        f"/api/candidate-nodes/{node_id}/accept-with-edit",
        headers=admin.headers,
        json={"name": "", "type": "概念"},
    )
    assert invalid_node.status_code == 400
    assert invalid_node.json()["detail"]["code"] == "INVALID_NODE_NAME"

    invalid_relation = client.post(
        f"/api/candidate-relations/{relation_id}/accept-with-edit",
        headers=admin.headers,
        json={
            "source_name": "Source",
            "target_name": "Source",
            "relation_type": "前置关系",
        },
    )
    assert invalid_relation.status_code == 400
    assert invalid_relation.json()["detail"]["code"] == "INVALID_RELATION"

    bulk = client.post(
        f"/api/extraction-tasks/{task_id}/bulk-accept",
        headers=admin.headers,
        json={"min_confidence": 0.9, "include_nodes": True, "include_relations": False},
    )
    assert bulk.status_code == 200
    assert bulk.json()["accepted_nodes"] == 0
    assert bulk.json()["failed_nodes"][0]["candidate_id"] == node_id


def test_admin_can_toggle_another_users_active_status(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="status-admin",
    )
    student = create_auth_context(
        client,
        session_factory,
        role="user",
        username="status-student",
    )

    disabled = client.patch(
        f"/api/users/{student.user_id}/status",
        headers=admin.headers,
        json={"is_active": False},
    )
    assert disabled.status_code == 200
    assert disabled.json()["is_active"] is False

    self_change = client.patch(
        f"/api/users/{admin.user_id}/status",
        headers=admin.headers,
        json={"is_active": False},
    )
    assert self_change.status_code == 400
    assert self_change.json()["detail"]["code"] == "SELF_STATUS_CHANGE_FORBIDDEN"

    enabled = client.patch(
        f"/api/users/{student.user_id}/status",
        headers=admin.headers,
        json={"is_active": True},
    )
    assert enabled.status_code == 200
    assert enabled.json()["is_active"] is True


def test_resource_list_returns_preview_from_first_segment(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="resource-preview-admin",
    )
    course_id = create_course(client, admin, "Resource preview course")
    content = "人工智能基础 第一章 基础：机器学习用于分析数据。后续内容不应进入预览。"

    with session_factory() as session:
        resource = CourseResource(
            course_id=course_id,
            filename="ai.txt",
            original_filename="人工智能基础.txt",
            file_type="txt",
            file_path="test/ai.txt",
            file_size=len(content),
            parse_status="parsed",
            uploaded_by=admin.user_id,
        )
        session.add(resource)
        session.flush()
        session.add(
            ResourceSegment(
                course_id=course_id,
                resource_id=resource.id,
                segment_index=0,
                title="第一章 基础",
                content=content,
                position_label="第一章 基础",
                char_count=len(content),
            )
        )
        session.commit()

    response = client.get(
        f"/api/courses/{course_id}/resources",
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["items"][0]["preview_text"] == "机器学习用于分析数据。"


def test_resource_open_returns_external_links_and_local_files(
    client: TestClient,
    session_factory: sessionmaker[Session],
    tmp_path,
) -> None:
    admin = create_auth_context(
        client,
        session_factory,
        role="admin",
        username="resource-open-admin",
    )
    course_id = create_course(client, admin, "Resource open course")
    local_file = tmp_path / "lesson.txt"
    local_file.write_text("resource content", encoding="utf-8")

    with session_factory() as session:
        link = CourseResource(
            course_id=course_id,
            filename="guide.url",
            original_filename="网页指南",
            file_type="link",
            file_path="https://example.com/guide",
            file_size=0,
            parse_status="completed",
            uploaded_by=admin.user_id,
        )
        local = CourseResource(
            course_id=course_id,
            filename="lesson.txt",
            original_filename="lesson.txt",
            file_type="txt",
            file_path=str(local_file),
            file_size=16,
            parse_status="parsed",
            uploaded_by=admin.user_id,
        )
        session.add_all([link, local])
        session.commit()
        session.refresh(link)
        session.refresh(local)
        link_id = link.id
        local_id = local.id

    link_response = client.get(f"/api/resources/{link_id}/open", headers=admin.headers)
    assert link_response.status_code == 200
    assert link_response.json() == {"kind": "external", "url": "https://example.com/guide"}

    file_response = client.get(f"/api/resources/{local_id}/open", headers=admin.headers)
    assert file_response.status_code == 200
    assert file_response.text == "resource content"
