from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.domain.statuses import ResourceParseStatus


class ResourceRead(BaseModel):
    id: int
    course_id: int
    filename: str
    original_filename: str
    file_type: str
    file_size: int
    parse_status: ResourceParseStatus
    uploaded_by: int | None
    created_at: datetime
    updated_at: datetime
    preview_text: str | None = None

    model_config = ConfigDict(from_attributes=True)


class SegmentRead(BaseModel):
    id: int
    course_id: int
    resource_id: int
    segment_index: int
    title: str | None
    content: str
    position_label: str | None
    char_count: int

    model_config = ConfigDict(from_attributes=True)
