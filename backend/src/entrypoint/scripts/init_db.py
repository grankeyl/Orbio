"""Создаёт схему в пустой базе.

История миграций начинается с ALTER-ов поверх уже существующей базы,
поэтому на чистой базе `alembic upgrade head` падает. Для пустой базы
создаём таблицы по моделям и печатаем FRESH — после этого скрипт запуска
делает `alembic stamp head`. Для существующей базы печатаем EXISTING.
"""
import asyncio
import sys
from pathlib import Path

from sqlalchemy import inspect
from sqlalchemy.ext.asyncio import create_async_engine

BASE_DIR = Path(__file__).resolve().parents[3]
sys.path.append(str(BASE_DIR))

from src.entrypoint.config import Config  # noqa: E402
from src.infrastructure.migrations.base import Base  # noqa: E402
import src.infrastructure.models.giveaway  # noqa: E402,F401


async def main() -> None:
    engine = create_async_engine(Config().postgres.database_url)
    async with engine.begin() as conn:
        has_alembic = await conn.run_sync(lambda c: inspect(c).has_table("alembic_version"))
        if has_alembic:
            print("EXISTING")
        else:
            await conn.run_sync(Base.metadata.create_all)
            print("FRESH")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
