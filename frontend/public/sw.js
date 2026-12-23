// Кэш картинок и анимаций подарков: один раз скачали — дальше берём с устройства, без повторной загрузки.
// Хранится между запусками мини-аппа. Старые записи вычищаются, когда кэш разрастается.
// v2: всегда качаем в CORS-режиме (все эти хосты отдают Access-Control-Allow-Origin: *),
// чтобы в кэше не было «непрозрачных» ответов: из-за них Safari показывал вместо картинки запасную иконку.
const CACHE = "orbio-media-v2";
const MAX_ENTRIES = 600;
const MEDIA_HOSTS = ["nft.fragment.com", "gifts.coffin.meme", "cdn.changes.tg", "api.changes.tg"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("orbio-media-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isMedia = (url) =>
  MEDIA_HOSTS.includes(url.hostname) && /\.(jpg|jpeg|png|webp|svg|json|tgs)$/i.test(url.pathname);

const trim = async () => {
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  if (keys.length > MAX_ENTRIES) {
    await Promise.all(keys.slice(0, keys.length - MAX_ENTRIES).map((k) => cache.delete(k)));
  }
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!isMedia(url)) return;

  // ключ кэша — сам адрес без служебного ?retry
  url.searchParams.delete("retry");
  const key = url.toString();

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(key);
      if (hit) return hit;
      try {
        const res = await fetch(key, { mode: "cors", credentials: "omit" });
        if (res.ok) cache.put(key, res.clone()).then(trim).catch(() => {});
        return res;
      } catch {
        // если CORS-запрос не прошёл, отдаём как есть, без кэша
        return fetch(req);
      }
    })()
  );
});
