"""track extraction batch progress

Revision ID: 0003_extraction_progress
Revises: 0002_refine_query_indexes
Create Date: 2026-10-21
"""

import sqlalchemy as sa
from alembic import op

revision = "0003_extraction_progress"
down_revision = "0002_refine_query_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("extraction_tasks", sa.Column("progress_done", sa.Integer(), nullable=True))
    op.add_column("extraction_tasks", sa.Column("progress_total", sa.Integer(), nullable=True))
    op.add_column("extraction_tasks", sa.Column("progress_partial", sa.Float(), nullable=True))
    op.add_column("extraction_tasks", sa.Column("progress_note", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("extraction_tasks", "progress_note")
    op.drop_column("extraction_tasks", "progress_partial")
    op.drop_column("extraction_tasks", "progress_total")
    op.drop_column("extraction_tasks", "progress_done")
