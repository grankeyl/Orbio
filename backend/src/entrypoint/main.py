from asyncio import create_task, get_event_loop, sleep
import logging
import os

import httpx

from aiogram import Bot
from dishka import make_async_container
from dishka.integrations.fastapi import setup_dishka
from fastapi import FastAPI
from pyrogram.client import Client
from fastapi.staticfiles import StaticFiles

from src.application.common.utils import get_bot, send_message
from src.entrypoint.config import Config
from src.entrypoint.ioc import AppProvider
from src.entrypoint.queue import run_queue
from src.presentation.api.middlewares import setup_middlewares
from src.presentation.api.routers import setup_routers
from src.entrypoint.bot.run import start_bot
from src.presentation.client.handlers.setup import setup_client_handlers


def get_fastapi_app() -> FastAPI:
    config = Config()
    bot = get_bot(config.bot.BOT_TOKEN)
    # На хостингах без постоянного диска (Render) сессия передаётся строкой через env
    session_string = os.environ.get("PYROGRAM_SESSION_STRING") or None
    client = Client(
        "client",
        config.bot.API_ID,
        config.bot.API_HASH,
        workdir="src",
        session_string=session_string,
        in_memory=bool(session_string),
    )
    bot_task = None
    client_started = False
    # if config.app.PROD:
    setup_client_handlers(client)
    
    async def on_startup() -> None:
        nonlocal bot_task
        nonlocal client_started
        # Без рабочей сессии юзербота сайт и бот всё равно должны подняться;
        # не будет только очереди выдачи подарков, которая работает через юзербота
        try:
            await client.start()
            client_started = True
        except Exception as e:
            logging.error(f"Pyrogram client failed to start, gift queue disabled: {e!r}")
            try:
                await send_message(bot, f"⚠️ Userbot session failed: {e!r}"[:4000], config.bot.owners_chat_id, parse_mode=None)
            except Exception:
                pass
        # Run queue in non-debug mode
        if not config.app.DEBUG and client_started:
            try:
                create_task(run_queue(client, bot, config))
                logging.info("Queue processing started")
            except Exception as e:
                logging.error(f"Error starting queue processing: {e}")

        # Render free засыпает после 15 минут без входящих запросов —
        # пингуем свой публичный URL, чтобы бот и очереди не останавливались
        external_url = os.environ.get("RENDER_EXTERNAL_URL")
        if external_url:
            create_task(keep_alive(f"{external_url}/health"))

        # Start the bot
        logging.info("Starting bot")
        try:
            bot_task = create_task(start_bot(bot, config))
            logging.info("Bot started successfully")
        except Exception as e:
            logging.error(f"Error starting bot: {e}")

    async def on_shutdown() -> None:
        nonlocal bot_task
        logging.info("Application shutting down...")
        if client_started:
            await client.stop()
        # Cancel bot task if it exists and is running
        if bot_task is not None and not bot_task.done():
            try:
                bot_task.cancel()
                logging.info("Bot task cancelled")
            except Exception as e:
                logging.error(f"Error cancelling bot task: {e}")

        # Close bot session
        try:
            await bot.session.close()
            logging.info("Bot session closed")
        except Exception as e:
            logging.error(f"Error closing bot session: {e}")

    app = FastAPI(
        debug=config.app.DEBUG,
        docs_url=config.app.docs_url,
        openapi_url=config.app.openapi_url,
        on_startup=[on_startup],
        on_shutdown=[on_shutdown],
    )
    app.mount("/static", StaticFiles(directory="src/static"), name="static")

    container = make_async_container(AppProvider(), context={Config: config, Bot: bot, Client: client})
    setup_dishka(container, app)
    setup_middlewares(app, config, bot)
    setup_routers(app)

    @app.get("/health", include_in_schema=False)
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


async def keep_alive(url: str, interval: int = 600) -> None:
    async with httpx.AsyncClient(timeout=30) as http:
        while True:
            await sleep(interval)
            try:
                await http.get(url)
            except Exception as e:
                logging.warning(f"Keep-alive ping failed: {e}")

app = get_fastapi_app()