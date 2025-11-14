from __future__ import annotations

import asyncio

from aiogram import Bot, Dispatcher

from ..config import settings
from .handlers import register_handlers
from .integrations import ApiGatewayClient


async def main() -> None:
    bot = Bot(token=settings.bot_token)
    dp = Dispatcher()
    gateway = ApiGatewayClient(settings.api_gateway_url)
    register_handlers(dp, gateway, settings.default_birth_date)
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
