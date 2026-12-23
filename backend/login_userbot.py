"""Вход юзербота Telegram и выпуск новой строки сессии для прода.

Запуск из корня проекта:
    backend/venv/bin/python backend/login_userbot.py

Скрипт спросит номер телефона аккаунта, через который выдаются подарки,
код из Telegram и, если включён, облачный пароль. Затем он:
  * печатает строку сессии;
  * копирует её в буфер обмена (macOS);
  * записывает её в deploy/render.env как PYROGRAM_SESSION_STRING.

Строку нужно вставить в Render: orbio-api → Environment → PYROGRAM_SESSION_STRING,
затем Save, rebuild, and deploy. Строка даёт полный доступ к аккаунту —
никому её не пересылайте и не коммитьте.
"""
import asyncio
import os
import subprocess
from pathlib import Path

from pyrogram import Client

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "deploy" / "render.env"


def read_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                key, value = line.split("=", 1)
                env[key.strip()] = value.strip()
    return env


def save_session(path: Path, session: str) -> None:
    lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
    lines = [line for line in lines if not line.startswith("PYROGRAM_SESSION_STRING=")]
    lines.append(f"PYROGRAM_SESSION_STRING={session}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    os.chmod(path, 0o600)


async def main() -> None:
    env = {**read_env(ENV_FILE), **os.environ}
    api_id = env.get("API_ID") or input("API_ID: ").strip()
    api_hash = env.get("API_HASH") or input("API_HASH: ").strip()

    print("Войдите в аккаунт юзербота (тот, что выдаёт подарки).")
    async with Client("login", api_id=int(api_id), api_hash=api_hash, in_memory=True) as app:
        me = await app.get_me()
        session = await app.export_session_string()

    print(f"\n✅ Вход выполнен: {me.first_name} (@{me.username}, id {me.id})")
    gifter_id = env.get("GIFTER_ID")
    if gifter_id and str(me.id) != gifter_id.strip():
        print(f"⚠️ GIFTER_ID в конфиге = {gifter_id}, а вы вошли как {me.id}. Проверьте, тот ли это аккаунт.")

    save_session(ENV_FILE, session)
    print(f"Строка сессии записана в {ENV_FILE.relative_to(ROOT)}")

    try:
        subprocess.run(["pbcopy"], input=session.encode(), check=True)
        print("Строка скопирована в буфер обмена.")
    except Exception:
        print("\nСтрока сессии:\n" + session)

    print("\nДальше: Render → orbio-api → Environment → PYROGRAM_SESSION_STRING → вставить → Save, rebuild, and deploy.")


if __name__ == "__main__":
    asyncio.run(main())
