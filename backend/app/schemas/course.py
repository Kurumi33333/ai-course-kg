from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CourseBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    code: str | None = None
    description: str | None = None
    cover_url: str | None = None


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    code: str | None = None
    description: str | None = None
    cover_url: str | None = None


class CourseRead(CourseBase):
    id: int
    created_by: int | None
    created_at: datetime
    updated_at: datetime
    resource_count: int = 0
    node_count: int = 0
    relation_count: int = 0

    model_config = ConfigDict(from_attributes=True)
