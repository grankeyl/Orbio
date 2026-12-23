#!/bin/sh
# Запуск бэкенда на Render: зависимости ставятся при сборке образа,
# здесь только миграции, фоновые процессы и сервер.

echo "🔧 Prepare DB schema"
DB_STATE=$(python3 ./src/entrypoint/scripts/init_db.py | tail -n 1) || { echo "DB init failed"; exit 1; }
if [ "$DB_STATE" = "FRESH" ]; then
    alembic -c alembic.ini stamp head || exit 1
else
    alembic -c alembic.ini upgrade head || { echo "Migrations failed"; exit 1; }
fi

echo "🔧 Load NFTs in background (внешнее API бывает медленным — до 3 попыток)"
(
    for attempt in 1 2 3; do
        python3 ./src/entrypoint/scripts/nfts.py && break
        echo "⚠️ nfts.py attempt $attempt failed"
        sleep 30
    done
) &

echo "🚀 Start deposit listener in background"
python3 ./src/entrypoint/scripts/deposit.py &

echo "🚀 Start main app"
exec uvicorn src.entrypoint.main:app --host 0.0.0.0 --port "${PORT:-10000}" --proxy-headers --forwarded-allow-ips='*'
