from fastapi import HTTPException, status


def bad_request(detail: str, code: str = "BAD_REQUEST") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST, detail={"detail": detail, "code": code}
    )


def forbidden(detail: str = "Forbidden", code: str = "FORBIDDEN") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN, detail={"detail": detail, "code": code}
    )


def not_found(detail: str = "Not found", code: str = "NOT_FOUND") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND, detail={"detail": detail, "code": code}
    )


def conflict(detail: str, code: str = "CONFLICT") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT, detail={"detail": detail, "code": code}
    )
