import asyncio
import sys
import json
from pathlib import Path

import redis.asyncio as redis

BASE_DIR = Path(__file__).resolve().parents[3]
sys.path.append(str(BASE_DIR))

from src.entrypoint.config import Config  # noqa: E402
from src.infrastructure.database.session import new_session_maker  # noqa: E402
from src.application.interactors.nfts import NftsInteractor


async def start_get_nfts() -> None:
    config = Config()
    session_maker = new_session_maker(config.postgres)
    redis_client = redis.from_url(config.redis.REDIS_URL)
    # старый полный дамп больше не нужен и занимает почти весь free Redis
    await redis_client.delete("nfts:gifts")

    async with session_maker() as session:
        nfts_interactor = NftsInteractor()

        gifts = await nfts_interactor.get_nfts()
        if not gifts:
            return


        floors = await nfts_interactor.get_floors()
        floors_map = dict(floors)
        print(floors_map)

        gifts_with_floors = []
        for gift in gifts:
            try:
                gift_lover = gift["type"].lower().replace(" ", "")
                floor_data = floors_map['floorPrices'][gift_lover]
                # Храним только то, что отдаёт /nfts: полный ответ ~15 МБ не влезает в free Redis
                gift_with_floor = {
                    "type": gift["type"],
                    "floor": floor_data,
                    "info": {
                        "gift": {"name": gift["info"]["gift"]["name"], "id": gift["info"]["gift"].get("id")},
                        "models": [
                            {k: m.get(k) for k in ("name", "rarity", "rarityPermille")}
                            for m in gift["info"].get("models", [])
                        ],
                    },
                }
                gifts_with_floors.append(gift_with_floor)
            except:
                pass

        await redis_client.set("nfts:gifts:with_floors", json.dumps(gifts_with_floors, default=str))

    await redis_client.aclose()


if __name__ == "__main__":
    asyncio.run(start_get_nfts())