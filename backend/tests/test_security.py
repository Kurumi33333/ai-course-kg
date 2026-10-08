from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import settings
from app.core.security import create_access_token, decode_access_token


def test_access_token_round_trips_subject_and_expiration() -> None:
    token = create_access_token(42)

    payload = jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )

    assert payload["sub"] == "42"
    assert payload["exp"] > datetime.now(UTC).timestamp()
    assert decode_access_token(token) == payload


def test_decode_access_token_rejects_invalid_and_expired_tokens() -> None:
    expired_token = jwt.encode(
        {"sub": "42", "exp": datetime.now(UTC) - timedelta(minutes=1)},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    assert decode_access_token("not-a-jwt") is None
    assert decode_access_token(expired_token) is None
