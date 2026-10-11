from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.domain.errors import ApplicationError, ErrorKind

_STATUS_BY_ERROR_KIND = {
    ErrorKind.BAD_REQUEST: HTTPStatus.BAD_REQUEST,
    ErrorKind.FORBIDDEN: HTTPStatus.FORBIDDEN,
    ErrorKind.NOT_FOUND: HTTPStatus.NOT_FOUND,
    ErrorKind.CONFLICT: HTTPStatus.CONFLICT,
}


async def _handle_application_error(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, ApplicationError):
        raise error
    return JSONResponse(
        status_code=_STATUS_BY_ERROR_KIND[error.kind],
        content={"detail": {"detail": error.message, "code": error.code}},
    )


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ApplicationError, _handle_application_error)
