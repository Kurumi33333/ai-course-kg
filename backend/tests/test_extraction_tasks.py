from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app import tasks
from app.models.course import Course
from app.models.extraction import (
    ExtractionCandidateNode,
    ExtractionCandidateRelation,
    ExtractionTask,
)
from app.models.resource import CourseResource, ResourceSegment
from app.models.user import User
from app.services import extraction_service


def test_background_extraction_persists_candidates_for_human_review(
    monkeypatch,
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(tasks, "SessionLocal", session_factory)
    monkeypatch.setattr(
        extraction_service,
        "run_sync",
        lambda *_args: (
            {
                "nodes": [
                    {
                        "source_segment_index": 0,
                        "name": "算法",
                        "type": "概念",
                        "confidence": 0.95,
                        "evidence_text": "算法用于解决问题。",
                        "keywords": ["计算"],
                    }
                ],
                "relations": [
                    {
                        "source_segment_index": 0,
                        "source": "算法",
                        "target": "问题",
                        "relation_type": "应用关系",
                        "confidence": 0.85,
                        "evidence_text": "算法用于解决问题。",
                    }
                ],
            },
            None,
        ),
    )

    with session_factory() as db:
        user = User(
            username="extraction-worker",
            email="extraction-worker@example.com",
            password_hash="not-used",
            role="admin",
        )
        db.add(user)
        db.flush()

        course = Course(name="Extraction course", created_by=user.id)
        db.add(course)
        db.flush()

        resource = CourseResource(
            course_id=course.id,
            filename="source.txt",
            original_filename="source.txt",
            file_type="txt",
            file_path="test/source.txt",
            file_size=28,
            parse_status="parsed",
            uploaded_by=user.id,
        )
        db.add(resource)
        db.flush()

        segment = ResourceSegment(
            course_id=course.id,
            resource_id=resource.id,
            segment_index=0,
            title="第一节",
            content="算法用于解决问题。",
            position_label="第一节",
            char_count=10,
        )
        task = ExtractionTask(
            course_id=course.id,
            resource_id=resource.id,
            mode="local",
            status="running",
            created_by=user.id,
        )
        db.add_all([segment, task])
        db.commit()
        task_id = task.id
        segment_id = segment.id

    tasks.run_extraction_task(task_id)

    with session_factory() as db:
        task = db.get(ExtractionTask, task_id)
        nodes = list(db.scalars(select(ExtractionCandidateNode)).all())
        relations = list(db.scalars(select(ExtractionCandidateRelation)).all())

    assert task is not None
    assert task.status == "completed"
    assert len(nodes) == 1
    assert nodes[0].source_segment_id == segment_id
    assert nodes[0].status == "pending"
    assert len(relations) == 1
    assert relations[0].source_segment_id == segment_id
    assert relations[0].status == "pending"
