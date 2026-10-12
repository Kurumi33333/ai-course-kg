import logging
from functools import lru_cache

from redis import Redis
from redis.exceptions import RedisError

from app.core.config import settings

logger = logging.getLogger(__name__)

GRAPH_CACHE_PREFIX = "ai-course-kg:graph:v1"


@lru_cache(maxsize=1)
def get_redis_client() -> Redis | None:
    if not settings.redis_url:
        return None
    return Redis.from_url(
        settings.redis_url,
        decode_responses=True,
        socket_connect_timeout=0.2,
        socket_timeout=0.2,
        health_check_interval=30,
    )


def graph_generation_key(course_id: int) -> str:
    return f"{GRAPH_CACHE_PREFIX}:course:{course_id}:generation"


def graph_data_key(course_id: int, generation: str | int) -> str:
    return f"{GRAPH_CACHE_PREFIX}:course:{course_id}:data:{generation}"


def invalidate_course_graph_cache(course_id: int) -> None:
    client = get_redis_client()
    if client is None:
        return
    try:
        client.incr(graph_generation_key(course_id))
    except RedisError:
        logger.warning("Redis graph cache invalidation failed for course %s", course_id)


def close_redis_client() -> None:
    client = get_redis_client()
    if client is not None:
        client.close()
    get_redis_client.cache_clear()
