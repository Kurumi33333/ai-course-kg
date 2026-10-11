import json

import httpx

from app.ai.json_utils import as_json_array, as_json_object
from app.ai.types import ChatMessage
from app.core.config import settings


class LLMError(RuntimeError):
    """Expected LLM configuration, transport, or response failure."""


class LLMClient:
    async def _chat(self, messages: list[ChatMessage]) -> str:
        if (
            not settings.llm_enabled
            or not settings.llm_base_url
            or not settings.llm_api_key
            or not settings.llm_model
        ):
            raise LLMError("LLM is not configured")
        url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        payload = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": settings.llm_temperature,
            "max_tokens": settings.llm_max_tokens,
        }
        headers = {
            "Authorization": f"Bearer {settings.llm_api_key}",
            "Content-Type": "application/json",
        }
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

    async def extract_knowledge_graph(self, messages: list[ChatMessage]) -> str:
        return await self._chat(messages)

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
