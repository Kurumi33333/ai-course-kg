from datetime import UTC, datetime


def utc_now_naive() -> datetime:
    """Return UTC now as naive datetime for the existing database columns."""
    return datetime.now(UTC).replace(tzinfo=None)
