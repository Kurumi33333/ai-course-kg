import json

import httpx

from app.core.config import settings


class LLMClient:
    async def _chat(self, messages: list[dict]) -> str:
        if not settings.llm_enabled or not settings.llm_base_url or not settings.llm_api_key or not settings.llm_model:
            raise RuntimeError("LLM is not configured")
        url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        payload = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": settings.llm_temperature,
            "max_tokens": settings.llm_max_tokens,
        }
        headers = {"Authorization": f"Bearer {settings.llm_api_key}", "Content-Type": "application/json"}
        async with httpx.AsyncClient(timeout=60) as client:
            res = await client.post(url, headers=headers, json=payload)
            res.raise_for_status()
            data = res.json()
        return data["choices"][0]["message"]["content"]

    async def extract_knowledge_graph(self, messages: list[dict]) -> str:
        return await self._chat(messages)

    async def repair_json(self, messages: list[dict]) -> str:
        return await self._chat(messages)

    async def parse_search_intent(self, messages: list[dict]) -> dict:
        raw = await self._chat(messages)
        return json.loads(raw)
