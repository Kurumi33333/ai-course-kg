from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from importlib import import_module

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    auth,
    courses,
    error_handlers,
    extraction,
    graph,
    nodes,
    relations,
    resources,
    review,
    search,
    users,
)
from app.core.config import settings
from app.core.database import Base, engine

import_module("app.models")  # register mapped tables before create_all


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    if settings.env == "development":
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)
error_handlers.register_error_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"ok": True, "app": settings.app_name}


for router in [
    auth.router,
    users.router,
    courses.router,
    resources.router,
    extraction.router,
    review.router,
    nodes.router,
    relations.router,
    graph.router,
    search.router,
]:
    app.include_router(router, prefix="/api")
