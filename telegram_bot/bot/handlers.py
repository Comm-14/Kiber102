from __future__ import annotations

from aiogram import Dispatcher
from aiogram.filters import Command
from aiogram.types import Message

from .integrations import ApiGatewayClient


def register_handlers(dp: Dispatcher, gateway: ApiGatewayClient, default_birth_date: str) -> None:
    @dp.message(Command("start"))
    async def start(message: Message) -> None:
        await message.answer(
            "Привет! Я «ИИ Сонник». Напиши сон или пришли голосовое, чтобы получить интерпретацию."
        )

    @dp.message()
    async def dream(message: Message) -> None:
        if not message.text:
            await message.answer("Пожалуйста, отправь текст сна.")
            return
        user = message.from_user
        name = user.full_name if user else "Друг"
        data = await gateway.send_chat(
            user_id=user.id,
            text=message.text,
            name=name,
            birth_date=default_birth_date,
        )
        await message.answer(data.get("reply", "Не удалось получить ответ."))
