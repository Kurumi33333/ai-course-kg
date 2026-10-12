from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from importlib import import_module

from fastapi import FastAPI, Request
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
from app.core.config import Settings, settings
from app.core.database import Base, engine
from app.core.redis_cache import close_redis_client

import_module("app.models")  # register mapped tables before create_all


def create_app(app_settings: Settings = settings) -> FastAPI:
    is_development = app_settings.env == "development"

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
        if is_development:
            Base.metadata.create_all(bind=engine)
        try:
            yield
        finally:
            close_redis_client()

    application = FastAPI(
        title=app_settings.app_name,
        lifespan=lifespan,
        docs_url="/docs" if is_development else None,
        redoc_url="/redoc" if is_development else None,
        openapi_url="/openapi.json" if is_development else None,
    )
    error_handlers.register_error_handlers(application)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_origin_regex=app_settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )

        is_development_docs = is_development and request.url.path in {"/docs", "/redoc"}
        if is_development_docs:
            response.headers.setdefault(
                "Content-Security-Policy",
                "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
            )
        else:
            response.headers.setdefault(
                "Content-Security-Policy",
                "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
            )
        return response

    @application.get("/api/health")
    def health():
        return {"ok": True, "app": app_settings.app_name}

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
        application.include_router(router, prefix="/api")

    return application


app = create_app()
