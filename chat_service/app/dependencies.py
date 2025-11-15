from __future__ import annotations

import json
import logging
from functools import lru_cache
from typing import List

from ..config import settings
from .llm import DreamInterpreter

logger = logging.getLogger(__name__)


class SessionStateStore:
    """A lightweight conversation memory with optional Redis backend."""

    def __init__(self, redis_url: str | None, max_messages: int = 5) -> None:
        self.redis_url = redis_url
        self.max_messages = max_messages
        self._memory: dict[str, list[dict[str, str]]] = {}
        self._redis = None
        if redis_url:
            try:
                import redis  # type: ignore

                self._redis = redis.Redis.from_url(redis_url, decode_responses=True)
            except Exception:
                self._redis = None

    def _key(self, user_id: str) -> str:
        return f"dream:ctx:{user_id}"

    def read(self, user_id: str) -> List[dict[str, str]]:
        if self._redis:
            try:
                raw = self._redis.lrange(self._key(user_id), 0, self.max_messages - 1)
                result = []
                for item in raw:
                    try:
                        result.append(json.loads(item))
                    except (json.JSONDecodeError, TypeError) as e:
                        logger.warning(f"Failed to parse history item for user {user_id}: {e}")
                        continue
                return result
            except Exception as e:
                logger.error(f"Failed to read history from Redis for user {user_id}: {e}")
                return []
        return self._memory.get(user_id, [])

    def append(self, user_id: str, message: str, response: str) -> None:
        entry = {"user": message, "bot": response}
        if self._redis:
            self._redis.lpush(self._key(user_id), json.dumps(entry, ensure_ascii=False))
            self._redis.ltrim(self._key(user_id), 0, self.max_messages - 1)
            return
        history = self._memory.setdefault(user_id, [])
        history.insert(0, entry)
        del history[self.max_messages :]

    def transfer_history(self, from_user_id: str, to_user_id: str) -> List[dict[str, str]]:
        """Переносит историю диалога от одного user_id к другому."""
        # Источник — всегда гостевая сессия (prefix guest:)
        guest_key = f"guest:{from_user_id}"
        user_key = f"user:{to_user_id}"
        history = self.read(guest_key)
        if not history:
            return []
        
        # Переносим все сообщения в новую историю
        transferred_count = 0
        for entry in reversed(history):  # Переворачиваем, чтобы сохранить порядок
            if not isinstance(entry, dict):
                logger.warning(f"Invalid history entry type: {type(entry)}")
                continue
            
            user_msg = entry.get("user", "")
            bot_msg = entry.get("bot", "")
            
            if not user_msg or not bot_msg:
                logger.warning(f"Incomplete history entry: {entry}")
                continue
            
            try:
                # Сохраняем в контексте авторизованного пользователя (user:<id>)
                self.append(user_key, user_msg, bot_msg)
                transferred_count += 1
            except Exception as e:
                logger.error(f"Failed to transfer history entry: {e}")
                continue
        
        # Удаляем старую историю только если перенос прошел успешно
        # Удаляем старую гостевую историю только если перенос прошел успешно
        if transferred_count > 0:
            try:
                if self._redis:
                    self._redis.delete(self._key(guest_key))
                else:
                    self._memory.pop(guest_key, None)
            except Exception as e:
                logger.error(f"Failed to delete old history: {e}")
        logger.info(f"Transferred {transferred_count}/{len(history)} messages from {from_user_id} to {to_user_id}")
        return history


@lru_cache
def get_session_store() -> SessionStateStore:
    return SessionStateStore(settings.redis_url, settings.max_context_messages)


@lru_cache
def get_interpreter() -> DreamInterpreter:
    # Return interpreter configured to use DynamicDialogManager (LLM-driven)
    return DreamInterpreter(settings=settings, dialog_manager=None, use_improved=False, use_dynamic=True)
