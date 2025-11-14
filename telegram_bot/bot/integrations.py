from __future__ import annotations

from typing import Any, Dict

import httpx


class ApiGatewayClient:
    def __init__(self, base_url: str) -> None:
        self.base_url = base_url.rstrip("/")
        self._token_by_user: dict[int, str] = {}

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(base_url=self.base_url, timeout=15)

    async def ensure_login(self, user_id: int, name: str, birth_date: str) -> str:
        if user_id in self._token_by_user:
            return self._token_by_user[user_id]
        payload = {"phone": f"tg-{user_id}", "name": name, "birth_date": birth_date}
        async with self._client() as client:
            resp = await client.post("/auth/login", json=payload)
            resp.raise_for_status()
            data = resp.json()
            token = data["token"]
            self._token_by_user[user_id] = token
            return token

    async def send_chat(
        self,
        user_id: int,
        text: str,
        name: str,
        birth_date: str,
    ) -> Dict[str, Any]:
        token = await self.ensure_login(user_id, name, birth_date)
        headers = {"Authorization": f"Bearer {token}"}
        async with self._client() as client:
            resp = await client.post("/chat", json={"message": text}, headers=headers)
            resp.raise_for_status()
            return resp.json()
