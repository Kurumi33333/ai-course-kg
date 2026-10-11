from enum import StrEnum


class ErrorKind(StrEnum):
    BAD_REQUEST = "bad_request"
    FORBIDDEN = "forbidden"
    NOT_FOUND = "not_found"
    CONFLICT = "conflict"


class ApplicationError(Exception):
    def __init__(self, kind: ErrorKind, message: str, code: str) -> None:
        super().__init__(message)
        self.kind = kind
        self.message = message
        self.code = code


def bad_request(message: str, code: str = "BAD_REQUEST") -> ApplicationError:
    return ApplicationError(ErrorKind.BAD_REQUEST, message, code)


def forbidden(message: str = "Forbidden", code: str = "FORBIDDEN") -> ApplicationError:
    return ApplicationError(ErrorKind.FORBIDDEN, message, code)


def not_found(message: str = "Not found", code: str = "NOT_FOUND") -> ApplicationError:
    return ApplicationError(ErrorKind.NOT_FOUND, message, code)


def conflict(message: str, code: str = "CONFLICT") -> ApplicationError:
    return ApplicationError(ErrorKind.CONFLICT, message, code)
