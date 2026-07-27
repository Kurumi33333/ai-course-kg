from fastapi import APIRouter, Query

from app.core.deps import AdminUser, DbSession
from app.schemas.common import Page
from app.schemas.user import UserRead, UserRoleUpdate
from app.services.user_service import list_users, update_role

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=Page[UserRead])
def users(
    _: AdminUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = list_users(db, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.patch("/{user_id}/role", response_model=UserRead)
def role(user_id: int, payload: UserRoleUpdate, current_user: AdminUser, db: DbSession):
    return update_role(db, user_id, payload.role, current_user.id)
