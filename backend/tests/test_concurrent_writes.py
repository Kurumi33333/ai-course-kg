from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Lock, get_ident

from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker

from app.contracts.knowledge import NodePayload, RelationPayload
from app.core.database import Base
from app.domain.constants import KnowledgeNodeType, KnowledgeRelationType
from app.domain.errors import ApplicationError
from app.models.course import Course
from app.models.knowledge import KnowledgeNode, KnowledgeRelation
from app.services import knowledge_service


def test_racing_node_creates_return_one_success_and_one_conflict(
    monkeypatch,
    tmp_path,
) -> None:
    engine = create_engine(
        f"sqlite:///{tmp_path / 'concurrent-nodes.db'}",
        connect_args={"check_same_thread": False, "timeout": 10},
        pool_size=5,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory() as db:
        course = Course(name="Concurrent node course")
        db.add(course)
        db.commit()
        course_id = course.id

    original_find = knowledge_service.find_course_node_by_name
    barrier = Barrier(2)
    first_call_lock = Lock()
    first_call_threads: set[int] = set()

    def synchronized_find(db: Session, course_id: int, name: str) -> KnowledgeNode | None:
        node = original_find(db, course_id, name)
        thread_id = get_ident()
        with first_call_lock:
            should_wait = thread_id not in first_call_threads
            first_call_threads.add(thread_id)
        if should_wait:
            barrier.wait(timeout=10)
        return node

    monkeypatch.setattr(knowledge_service, "find_course_node_by_name", synchronized_find)

    def create_node() -> str:
        with factory() as db:
            try:
                knowledge_service.create_node(
                    db,
                    course_id,
                    NodePayload(name="Same concurrent node", type="概念"),
                    None,
                )
            except ApplicationError as exc:
                return exc.code
            return "created"

    try:
        with ThreadPoolExecutor(max_workers=2) as executor:
            outcomes = list(executor.map(lambda _: create_node(), range(2)))

        assert sorted(outcomes) == ["DUPLICATE_NODE", "created"]
        with factory() as db:
            count = db.scalar(
                select(func.count(KnowledgeNode.id)).where(
                    KnowledgeNode.course_id == course_id,
                    KnowledgeNode.name == "Same concurrent node",
                )
            )
        assert count == 1

        with factory() as db:
            source = KnowledgeNode(
                course_id=course_id,
                name="Relation source",
                type=KnowledgeNodeType.CONCEPT.value,
            )
            target = KnowledgeNode(
                course_id=course_id,
                name="Relation target",
                type=KnowledgeNodeType.CONCEPT.value,
            )
            db.add_all([source, target])
            db.commit()
            source_id, target_id = source.id, target.id

        original_find_relation = knowledge_service.find_course_relation
        relation_barrier = Barrier(2)
        relation_first_call_lock = Lock()
        relation_first_call_threads: set[int] = set()

        def synchronized_find_relation(
            db: Session,
            current_course_id: int,
            source_node_id: int,
            target_node_id: int,
            relation_type: str,
        ) -> KnowledgeRelation | None:
            relation = original_find_relation(
                db, current_course_id, source_node_id, target_node_id, relation_type
            )
            thread_id = get_ident()
            with relation_first_call_lock:
                should_wait = thread_id not in relation_first_call_threads
                relation_first_call_threads.add(thread_id)
            if should_wait:
                relation_barrier.wait(timeout=10)
            return relation

        monkeypatch.setattr(knowledge_service, "find_course_relation", synchronized_find_relation)

        def create_relation() -> str:
            with factory() as db:
                try:
                    knowledge_service.create_relation(
                        db,
                        course_id,
                        RelationPayload(
                            source_node_id=source_id,
                            target_node_id=target_id,
                            relation_type=KnowledgeRelationType.RELATED.value,
                        ),
                        None,
                    )
                except ApplicationError as exc:
                    return exc.code
                return "created"

        with ThreadPoolExecutor(max_workers=2) as executor:
            relation_outcomes = list(executor.map(lambda _: create_relation(), range(2)))
        assert sorted(relation_outcomes) == ["DUPLICATE_RELATION", "created"]
        with factory() as db:
            relation_count = db.scalar(
                select(func.count(KnowledgeRelation.id)).where(
                    KnowledgeRelation.course_id == course_id,
                    KnowledgeRelation.source_node_id == source_id,
                    KnowledgeRelation.target_node_id == target_id,
                    KnowledgeRelation.relation_type == KnowledgeRelationType.RELATED.value,
                )
            )
        assert relation_count == 1
    finally:
        Base.metadata.drop_all(engine)
        engine.dispose()
