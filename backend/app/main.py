from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, courses, extraction, graph, nodes, relations, resources, review, search, users
from app.core.config import settings
from app.core.database import Base, engine
from app.models import *  # noqa: F401,F403

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    if settings.env == "development":
        Base.metadata.create_all(bind=engine)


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
