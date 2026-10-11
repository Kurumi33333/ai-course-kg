from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.contracts.user import UserCreate
from app.core.security import hash_password
from app.domain.constants import USER_ROLES, UserRole
from app.domain.errors import bad_request, conflict, not_found
from app.models.user import User
from app.services.query import count_rows, paginate_statement


def create_user(db: Session, payload: UserCreate, role: str = UserRole.USER.value) -> User:
    if role not in USER_ROLES:
        raise bad_request("Invalid role", "INVALID_ROLE")
    exists = db.scalar(
        select(User).where(or_(User.username == payload.username, User.email == payload.email))
    )
    if exists:
        raise conflict("Username or email already exists", "USER_EXISTS")
    user = User(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_users(db: Session, page: int, page_size: int) -> tuple[list[User], int]:
    total = count_rows(db, User)
    users = db.scalars(paginate_statement(select(User), page, page_size)).all()
    return list(users), total


def update_role(db: Session, user_id: int, role: str, actor_user_id: int) -> User:
    if role not in USER_ROLES:
        raise bad_request("Invalid role", "INVALID_ROLE")
    user = db.get(User, user_id)
    if not user:
        raise not_found("User not found", "USER_NOT_FOUND")
    if user.id == actor_user_id and user.role != role:
        raise bad_request("You cannot change your own role", "SELF_ROLE_CHANGE_FORBIDDEN")
    user.role = role
    db.commit()
    db.refresh(user)
    return user


def update_status(db: Session, user_id: int, is_active: bool, actor_user_id: int) -> User:
    user = db.get(User, user_id)
    if not user:
        raise not_found("User not found", "USER_NOT_FOUND")
    if user.id == actor_user_id:
        raise bad_request(
            "You cannot change your own active status", "SELF_STATUS_CHANGE_FORBIDDEN"
        )
    if user.is_active and not is_active and user.role == UserRole.ADMIN.value:
        active_admin_count = db.scalar(
            select(func.count(User.id)).where(
                User.role == UserRole.ADMIN.value, User.is_active.is_(True)
            )
        )
        if active_admin_count is not None and active_admin_count <= 1:
            raise bad_request(
                "At least one active admin is required", "LAST_ADMIN_DEACTIVATION_FORBIDDEN"
            )
    user.is_active = is_active
    db.commit()
    db.refresh(user)
    return user
