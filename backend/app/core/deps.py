from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.domain.constants import UserRole
from app.domain.errors import forbidden
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(db: DbSession, token: Annotated[str, Depends(oauth2_scheme)]) -> User:
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise forbidden("Invalid token", "INVALID_TOKEN")
    user = db.get(User, int(payload["sub"]))
    if user is None or not user.is_active:
        raise forbidden("Inactive or missing user", "INVALID_USER")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(current_user: CurrentUser) -> User:
    if current_user.role != UserRole.ADMIN.value:
        raise forbidden("Admin permission required", "ADMIN_REQUIRED")
    return current_user


AdminUser = Annotated[User, Depends(require_admin)]
