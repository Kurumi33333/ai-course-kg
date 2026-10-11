from typing import Any, TypeVar

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy.sql import Select
from sqlalchemy.sql.elements import ColumnElement

_Row = TypeVar("_Row", bound=tuple[Any, ...])


def count_rows(
    db: Session,
    entity: type[Any],
    *criteria: ColumnElement[bool],
) -> int:
    statement = select(func.count()).select_from(entity)
    if criteria:
        statement = statement.where(*criteria)
    return db.scalar(statement) or 0


def paginate_statement(statement: Select[_Row], page: int, page_size: int) -> Select[_Row]:
    return statement.offset((page - 1) * page_size).limit(page_size)
