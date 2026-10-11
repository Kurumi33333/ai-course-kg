from pathlib import Path

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.models.course import Course
from app.models.resource import CourseResource, ResourceSegment
from app.models.user import User
from app.services import resource_parsing, resource_service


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
