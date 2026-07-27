from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement


def count_rows(
    db: Session,
    entity: type[Any],
    *criteria: ColumnElement[bool],
) -> int:
    statement = select(func.count()).select_from(entity)
    if criteria:
        statement = statement.where(*criteria)
    return db.scalar(statement) or 0
