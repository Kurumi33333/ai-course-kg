from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.domain.errors import forbidden
from app.models.user import User


def authenticate(db: Session, username: str, password: str) -> tuple[str, User]:
    user = db.scalar(select(User).where(or_(User.username == username, User.email == username)))
    if not user or not verify_password(password, user.password_hash):
        raise forbidden("Invalid username or password", "INVALID_CREDENTIALS")
    if not user.is_active:
        raise forbidden("Inactive user", "INACTIVE_USER")
    return create_access_token(user.id), user
