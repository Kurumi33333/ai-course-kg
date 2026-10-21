import json
import time
from collections.abc import Callable
from urllib.parse import urlparse

import httpx

from app.ai.json_utils import as_json_array, as_json_object
from app.ai.types import ChatMessage
from app.core.config import settings

# Called while streaming with (answer text so far, provider reasoning text so far).
StreamCallback = Callable[[str, str], None]


class LLMError(RuntimeError):
    """Expected LLM configuration, transport, or response failure."""


def llm_missing_settings() -> list[str]:
    """Names of the LLM_* settings that still need a value; never includes secret values."""
    required = {
        "LLM_BASE_URL": settings.llm_base_url,
        "LLM_API_KEY": settings.llm_api_key,
        "LLM_MODEL": settings.llm_model,
    }
    return [name for name, value in required.items() if not value]


def llm_provider_host() -> str | None:
    return urlparse(settings.llm_base_url).netloc or None if settings.llm_base_url else None


class LLMClient:
    async def ping(self) -> int:
        """Round-trip a tiny prompt through the configured provider; returns latency in ms."""
        started = time.monotonic()
        await self._chat([{"role": "user", "content": "Reply with: ok"}], max_tokens=8)
        return round((time.monotonic() - started) * 1000)

    async def _chat(
        self,
        messages: list[ChatMessage],
        max_tokens: int | None = None,
        on_chunk: StreamCallback | None = None,
    ) -> str:
        if not settings.llm_enabled or llm_missing_settings():
            raise LLMError("LLM is not configured")
        url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        payload = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": settings.llm_temperature,
            "max_tokens": max_tokens or settings.llm_max_tokens,
        }
        if settings.llm_thinking:
            payload["thinking"] = {"type": settings.llm_thinking}
        if settings.llm_reasoning_effort:
            payload["reasoning_effort"] = settings.llm_reasoning_effort
        if on_chunk:
            payload["stream"] = True
        headers = {
            "Authorization": f"Bearer {settings.llm_api_key}",
            "Content-Type": "application/json",
        }
        if on_chunk:
            return await self._chat_stream(url, headers, payload, on_chunk)
        try:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
                response_data = as_json_object(response.json())
                choices = as_json_array(response_data.get("choices")) if response_data else None
                if not choices:
                    raise ValueError("missing choices")
                first_choice = as_json_object(choices[0])
                message = as_json_object(first_choice.get("message")) if first_choice else None
                content = message.get("content") if message else None
        except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as exc:
            raise LLMError(f"Invalid LLM response: {exc}") from exc
        if not isinstance(content, str) or not content.strip():
            raise LLMError("Invalid LLM response: empty content")
        return content

    async def _chat_stream(
        self,
        url: str,
        headers: dict[str, str],
        payload: dict[str, object],
        on_chunk: StreamCallback,
    ) -> str:
        parts: list[str] = []
        reasoning: list[str] = []
        try:
            async with (
                httpx.AsyncClient(timeout=60) as client,
                client.stream("POST", url, headers=headers, json=payload) as response,
            ):
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if data == "[DONE]":
                        break
                    event = as_json_object(json.loads(data))
                    choices = as_json_array(event.get("choices")) if event else None
                    first = as_json_object(choices[0]) if choices else None
                    delta = first.get("delta") if first else None
                    if not isinstance(delta, dict):
                        continue
                    thought = delta.get("reasoning_content")
                    if isinstance(thought, str) and thought:
                        reasoning.append(thought)
                    piece = delta.get("content")
                    if isinstance(piece, str) and piece:
                        parts.append(piece)
                    if thought or piece:
                        on_chunk("".join(parts), "".join(reasoning))
        except (
            httpx.HTTPError, KeyError, IndexError, TypeError, ValueError, AttributeError
        ) as exc:
            raise LLMError(f"Invalid LLM response: {exc}") from exc
        content = "".join(parts)
        if not content.strip():
            raise LLMError("Invalid LLM response: empty content")
        return content

    async def extract_knowledge_graph(
        self, messages: list[ChatMessage], on_chunk: StreamCallback | None = None
    ) -> str:
        return await self._chat(messages, on_chunk=on_chunk)

    async def repair_json(self, messages: list[ChatMessage]) -> str:
        return await self._chat(messages)

    async def parse_search_intent(self, messages: list[ChatMessage]) -> dict[str, object]:
        raw = await self._chat(messages)
        try:
            payload = as_json_object(json.loads(raw))
        except json.JSONDecodeError as exc:
            raise LLMError("Invalid LLM search intent JSON") from exc
        if payload is None:
            raise LLMError("Invalid LLM search intent payload")
        return payload
