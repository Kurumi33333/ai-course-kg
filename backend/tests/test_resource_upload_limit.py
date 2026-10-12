import asyncio
from io import BytesIO

from fastapi import UploadFile

from app.api.resources import _read_upload_with_limit
from app.core.config import settings


def test_upload_reader_caps_buffer_at_maximum_size_plus_one(monkeypatch) -> None:
    monkeypatch.setattr(settings, "max_upload_size_mb", 1)
    upload = UploadFile(filename="large.txt", file=BytesIO(b"unused"))
    requested_sizes: list[int] = []

    async def read(size: int) -> bytes:
        requested_sizes.append(size)
        return b"x" * size

    monkeypatch.setattr(upload, "read", read)

    content = asyncio.run(_read_upload_with_limit(upload))

    assert requested_sizes == [settings.max_upload_size_bytes + 1]
    assert len(content) == settings.max_upload_size_bytes + 1
