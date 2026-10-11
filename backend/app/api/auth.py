from fastapi import APIRouter

from app.contracts.auth import LoginRequest, TokenResponse
from app.contracts.user import UserCreate, UserRead
from app.core.deps import CurrentUser, DbSession
from app.services.auth_service import authenticate
from app.services.user_service import create_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead)
def register(payload: UserCreate, db: DbSession):
    return create_user(db, payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: DbSession):
    token, user = authenticate(db, payload.username, payload.password)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead)
def me(current_user: CurrentUser):
    return current_user
