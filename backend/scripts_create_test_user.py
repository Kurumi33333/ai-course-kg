import argparse

from sqlalchemy import select

from app.contracts.user import UserCreate
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.domain.constants import UserRole
from app.models.user import User
from app.services.user_service import create_user


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or refresh the local QA user.")
    parser.add_argument("--username", default="tester")
    parser.add_argument("--email", default="tester@example.com")
    parser.add_argument("--password", default="tester123456")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        user = db.scalar(
            select(User).where((User.username == args.username) | (User.email == args.email))
        )
        if user:
            user.username = args.username
            user.email = args.email
            user.password_hash = hash_password(args.password)
            user.role = UserRole.USER.value
            user.is_active = True
            db.commit()
            print(f"updated local QA user: {user.username}")
        else:
            user = create_user(
                db,
                UserCreate(username=args.username, email=args.email, password=args.password),
                role=UserRole.USER.value,
            )
            print(f"created local QA user: {user.username}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
