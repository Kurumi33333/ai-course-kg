import argparse

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User
from app.schemas.user import UserCreate
from app.services.user_service import create_user


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--username", default="admin")
    parser.add_argument("--email", default="admin@example.com")
    parser.add_argument("--password", default="admin123456")
    args = parser.parse_args()
    db = SessionLocal()
    try:
        user = db.scalar(
            select(User).where((User.username == args.username) | (User.email == args.email))
        )
        if user:
            user.role = "admin"
            user.password_hash = hash_password(args.password)
            db.commit()
            print(f"updated admin: {user.username}")
        else:
            user = create_user(
                db,
                UserCreate(username=args.username, email=args.email, password=args.password),
                role="admin",
            )
            print(f"created admin: {user.username}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
