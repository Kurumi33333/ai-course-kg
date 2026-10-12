from pathlib import Path

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.models.course import Course
from app.models.resource import CourseResource, ResourceSegment
from app.models.user import User
from app.services import course_service, resource_parsing, resource_service


def test_parse_failure_rolls_back_partial_segments(
    monkeypatch,
    tmp_path: Path,
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    monkeypatch.setattr(resource_parsing, "parse_text_file", lambda *_args: "source")
    monkeypatch.setattr(
        resource_parsing,
        "split_text",
        lambda _text: [
            {
                "segment_index": 0,
                "title": "Valid",
                "content": "valid segment",
                "position_label": "Valid",
                "char_count": 13,
            },
            {
                "segment_index": 1,
                "title": "Broken",
                "position_label": "Broken",
                "char_count": 0,
            },
        ],
    )

    with session_factory() as session:
        user = User(
            username="transaction-admin",
            email="transaction@example.com",
            password_hash="not-used",
            role="admin",
        )
        course = Course(name="Transaction course")
        session.add_all([user, course])
        session.commit()

        with pytest.raises(IntegrityError):
            resource_service.create_resource_from_upload(
                session,
                course.id,
                "source.txt",
                b"source",
                user_id=user.id,
            )

        resource = session.scalar(select(CourseResource))
        segments = list(session.scalars(select(ResourceSegment)).all())

        assert resource is not None
        assert resource.parse_status == "failed"
        assert segments == []


def test_delete_course_removes_its_upload_directory_after_commit(
    monkeypatch,
    tmp_path: Path,
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    with session_factory() as session:
        course = Course(name="Delete course")
        other_course = Course(name="Keep course")
        session.add_all([course, other_course])
        session.commit()
        course_id = course.id
        other_course_id = other_course.id

        deleted_uploads = tmp_path / str(course_id)
        preserved_uploads = tmp_path / str(other_course_id)
        deleted_uploads.mkdir()
        preserved_uploads.mkdir()
        deleted_resource_file = deleted_uploads / "resource.txt"
        deleted_resource_file.write_text("delete", encoding="utf-8")
        (preserved_uploads / "resource.txt").write_text("keep", encoding="utf-8")
        resource = CourseResource(
            course_id=course_id,
            filename="resource.txt",
            original_filename="resource.txt",
            file_type="txt",
            file_path=str(deleted_resource_file),
            file_size=6,
            parse_status="failed",
        )
        session.add(resource)
        session.commit()
        resource_id = resource.id

        course_service.delete_course(session, course_id)

        assert not deleted_uploads.exists()
        assert (preserved_uploads / "resource.txt").read_text(encoding="utf-8") == "keep"
        assert session.get(Course, course_id) is None
        assert (
            session.scalar(select(CourseResource).where(CourseResource.id == resource_id)) is None
        )


def test_delete_course_commit_failure_keeps_uploads(
    monkeypatch,
    tmp_path: Path,
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    with session_factory() as session:
        course = Course(name="Failed delete course")
        session.add(course)
        session.commit()
        course_id = course.id
        course_uploads = tmp_path / str(course_id)
        course_uploads.mkdir()
        resource_file = course_uploads / "resource.txt"
        resource_file.write_text("keep until commit", encoding="utf-8")

        def fail_commit() -> None:
            raise RuntimeError("database commit failed")

        monkeypatch.setattr(session, "commit", fail_commit)
        with pytest.raises(RuntimeError, match="database commit failed"):
            course_service.delete_course(session, course_id)

        assert resource_file.read_text(encoding="utf-8") == "keep until commit"
        monkeypatch.undo()
        session.rollback()


def test_delete_resource_removes_its_file_after_commit(
    monkeypatch,
    tmp_path: Path,
    session_factory: sessionmaker[Session],
) -> None:
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    with session_factory() as session:
        course = Course(name="Delete resource course")
        session.add(course)
        session.commit()
        resource_file = tmp_path / str(course.id) / "resource.txt"
        resource_file.parent.mkdir()
        resource_file.write_text("delete", encoding="utf-8")
        resource = CourseResource(
            course_id=course.id,
            filename="resource.txt",
            original_filename="resource.txt",
            file_type="txt",
            file_path=str(resource_file),
            file_size=6,
            parse_status="failed",
        )
        session.add(resource)
        session.commit()
        resource_id = resource.id

        resource_service.delete_resource(session, resource_id)

        assert not resource_file.exists()
        assert session.get(CourseResource, resource_id) is None
