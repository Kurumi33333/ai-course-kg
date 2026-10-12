"""refine query indexes

Revision ID: 0002_refine_query_indexes
Revises: 0001_initial
Create Date: 2026-10-11
"""

from alembic import op
from sqlalchemy import inspect

revision = "0002_refine_query_indexes"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def _index_names(table_name: str) -> set[str]:
    return {index["name"] for index in inspect(op.get_bind()).get_indexes(table_name)}


def upgrade() -> None:
    segment_indexes = _index_names("resource_segments")
    if "idx_segments_course_resource" in segment_indexes:
        op.drop_index("idx_segments_course_resource", table_name="resource_segments")
    if "idx_segments_resource_index" not in segment_indexes:
        op.create_index(
            "idx_segments_resource_index",
            "resource_segments",
            ["resource_id", "segment_index"],
        )

    if "idx_users_email" in _index_names("users"):
        op.drop_index("idx_users_email", table_name="users")


def downgrade() -> None:
    segment_indexes = _index_names("resource_segments")
    if "idx_segments_resource_index" in segment_indexes:
        op.drop_index("idx_segments_resource_index", table_name="resource_segments")
    if "idx_segments_course_resource" not in segment_indexes:
        op.create_index(
            "idx_segments_course_resource",
            "resource_segments",
            ["course_id", "resource_id"],
        )

    if "idx_users_email" not in _index_names("users"):
        op.create_index("idx_users_email", "users", ["email"])
