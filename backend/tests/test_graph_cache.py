import os
import secrets
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from time import sleep

import pytest
from redis import Redis
from redis.exceptions import ConnectionError as RedisConnectionError
from sqlalchemy.orm import Session, sessionmaker

from app.contracts.graph import GraphResponse
from app.contracts.knowledge import NodePayload, RelationPayload
from app.core.config import settings
from app.core.redis_cache import (
    GRAPH_CACHE_PREFIX,
    get_redis_client,
    graph_data_key,
    graph_generation_key,
)
from app.domain.constants import KnowledgeRelationType
from app.models.course import Course
from app.models.knowledge import KnowledgeNode
from app.services import graph_service, knowledge_service


@pytest.fixture
def redis_cache_context(monkeypatch: pytest.MonkeyPatch) -> Iterator[tuple[Redis, list[int]]]:
    redis_url = os.getenv("REDIS_TEST_URL")
    if not redis_url:
        pytest.skip("Set REDIS_TEST_URL to run Redis integration tests")

    client = Redis.from_url(redis_url, decode_responses=True)
    try:
        client.ping()
    except RedisConnectionError:
        client.close()
        pytest.skip("Redis test service is unavailable")

    monkeypatch.setattr(settings, "redis_url", redis_url)
    get_redis_client.cache_clear()
    course_ids: list[int] = []
    try:
        yield client, course_ids
    finally:
        for course_id in course_ids:
            for key in client.scan_iter(match=f"{GRAPH_CACHE_PREFIX}:course:{course_id}:*"):
                client.delete(key)
        client.close()
        get_redis_client.cache_clear()


def _course_id(course_ids: list[int]) -> int:
    course_id = 1_000_000_000 + secrets.randbelow(1_000_000_000)
    course_ids.append(course_id)
    return course_id


def _create_course(db: Session, course_id: int, name: str) -> None:
    db.add(Course(id=course_id, name=name))
    db.commit()


def test_graph_cache_hits_and_write_invalidates_course_only(
    monkeypatch: pytest.MonkeyPatch,
    redis_cache_context: tuple[Redis, list[int]],
    session_factory: sessionmaker[Session],
) -> None:
    client, course_ids = redis_cache_context
    first_course_id = _course_id(course_ids)
    second_course_id = _course_id(course_ids)
    with session_factory() as db:
        _create_course(db, first_course_id, "Cache first")
        _create_course(db, second_course_id, "Cache second")
        knowledge_service.create_node(
            db, first_course_id, NodePayload(name="First node", type="概念"), None
        )
        knowledge_service.create_node(
            db, second_course_id, NodePayload(name="Second node", type="概念"), None
        )

        original = graph_service.get_course_graph
        query_count = 0

        def count_query(session: Session, course_id: int):
            nonlocal query_count
            query_count += 1
            return original(session, course_id)

        monkeypatch.setattr(graph_service, "get_course_graph", count_query)
        first = graph_service.get_course_graph_cached(db, first_course_id)
        cached = graph_service.get_course_graph_cached(db, first_course_id)
        other = graph_service.get_course_graph_cached(db, second_course_id)

        assert [node.label for node in first.nodes] == ["First node"]
        assert cached == first
        assert [node.label for node in other.nodes] == ["Second node"]
        assert query_count == 2

        generation_value = client.get(graph_generation_key(first_course_id))
        generation = generation_value if isinstance(generation_value, str) else "0"
        key = graph_data_key(first_course_id, generation)
        ttl = client.ttl(key)
        assert isinstance(ttl, int)
        assert 0 < ttl <= settings.graph_cache_ttl_seconds

        knowledge_service.create_node(
            db, first_course_id, NodePayload(name="Added node", type="概念"), None
        )
        refreshed = graph_service.get_course_graph_cached(db, first_course_id)
        unchanged_other = graph_service.get_course_graph_cached(db, second_course_id)

        assert {node.label for node in refreshed.nodes} == {"First node", "Added node"}
        assert [node.label for node in unchanged_other.nodes] == ["Second node"]
        assert query_count == 3


def test_concurrent_graph_cache_reads_return_consistent_data(
    redis_cache_context: tuple[Redis, list[int]],
    session_factory: sessionmaker[Session],
) -> None:
    _, course_ids = redis_cache_context
    course_id = _course_id(course_ids)
    with session_factory() as db:
        _create_course(db, course_id, "Concurrent cache")
        knowledge_service.create_node(
            db, course_id, NodePayload(name="Stable node", type="概念"), None
        )
        expected = graph_service.get_course_graph_cached(db, course_id)

    with ThreadPoolExecutor(max_workers=32) as executor:

        def read_cached_graph(_index: int) -> GraphResponse:
            with session_factory() as db:
                return graph_service.get_course_graph_cached(db, course_id)

        results = list(executor.map(read_cached_graph, range(96)))

    assert all(result == expected for result in results)


def test_relation_write_invalidates_cached_graph(
    redis_cache_context: tuple[Redis, list[int]],
    session_factory: sessionmaker[Session],
) -> None:
    _, course_ids = redis_cache_context
    course_id = _course_id(course_ids)
    with session_factory() as db:
        _create_course(db, course_id, "Relation cache")
        source = knowledge_service.create_node(
            db, course_id, NodePayload(name="Source", type="概念"), None
        )
        target = knowledge_service.create_node(
            db, course_id, NodePayload(name="Target", type="概念"), None
        )

        before = graph_service.get_course_graph_cached(db, course_id)
        assert before.edges == []

        knowledge_service.create_relation(
            db,
            course_id,
            RelationPayload(
                source_node_id=source.id,
                target_node_id=target.id,
                relation_type=KnowledgeRelationType.RELATED.value,
            ),
            None,
        )
        after = graph_service.get_course_graph_cached(db, course_id)

    assert len(after.edges) == 1


def test_graph_cache_reloads_after_ttl(
    monkeypatch: pytest.MonkeyPatch,
    redis_cache_context: tuple[Redis, list[int]],
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(settings, "graph_cache_ttl_seconds", 1)
    _, course_ids = redis_cache_context
    course_id = _course_id(course_ids)
    with session_factory() as db:
        _create_course(db, course_id, "Cache expiration")
        knowledge_service.create_node(
            db, course_id, NodePayload(name="Expiring node", type="概念"), None
        )
        first = graph_service.get_course_graph_cached(db, course_id)
        sleep(1.1)
        second = graph_service.get_course_graph_cached(db, course_id)

    assert second == first


def test_stale_inflight_graph_write_cannot_replace_new_generation(
    monkeypatch: pytest.MonkeyPatch,
    redis_cache_context: tuple[Redis, list[int]],
    session_factory: sessionmaker[Session],
) -> None:
    _, course_ids = redis_cache_context
    course_id = _course_id(course_ids)
    with session_factory() as db:
        _create_course(db, course_id, "Cache race")
        knowledge_service.create_node(
            db, course_id, NodePayload(name="Before write", type="概念"), None
        )
        stale_snapshot = graph_service.get_course_graph(db, course_id)
        query_started = Event()
        release_query = Event()

        def delayed_stale_query(_db: Session, _course_id: int) -> GraphResponse:
            query_started.set()
            if not release_query.wait(timeout=10):
                raise TimeoutError("stale graph query was not released")
            return stale_snapshot

        original_query = graph_service.get_course_graph
        monkeypatch.setattr(graph_service, "get_course_graph", delayed_stale_query)

        def read_stale_graph() -> GraphResponse:
            with session_factory() as request_db:
                return graph_service.get_course_graph_cached(request_db, course_id)

        try:
            with ThreadPoolExecutor(max_workers=1) as executor:
                stale_request = executor.submit(read_stale_graph)
                assert query_started.wait(timeout=10)
                knowledge_service.create_node(
                    db, course_id, NodePayload(name="After write", type="概念"), None
                )
                release_query.set()
                assert stale_request.result(timeout=10) == stale_snapshot
        finally:
            release_query.set()
            monkeypatch.setattr(graph_service, "get_course_graph", original_query)

        current = graph_service.get_course_graph_cached(db, course_id)

    assert {node.label for node in current.nodes} == {"Before write", "After write"}


def test_graph_cache_falls_back_to_database_when_redis_is_unavailable(
    monkeypatch: pytest.MonkeyPatch,
    session_factory: sessionmaker[Session],
) -> None:
    class UnavailableRedis:
        def get(self, _key: str) -> None:
            raise RedisConnectionError("redis unavailable")

    monkeypatch.setattr(graph_service, "get_redis_client", lambda: UnavailableRedis())
    with session_factory() as db:
        course = Course(name="Cache fallback")
        db.add(course)
        db.commit()
        db.add(KnowledgeNode(course_id=course.id, name="DB node", type="concept"))
        db.commit()

        result = graph_service.get_course_graph_cached(db, course.id)

    assert [node.label for node in result.nodes] == ["DB node"]
