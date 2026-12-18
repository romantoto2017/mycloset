// App shell offline. /_next/static está versionado por hash: cache-first es seguro.
// Navegación: red primero, caché si no hay conexión. Resto: caché y actualización en segundo plano.
const CACHE = "mycloset-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) || fetchAndPut(c, req)));
  } else if (req.mode === "navigate") {
    e.respondWith(
      caches.open(CACHE).then((c) =>
        fetchAndPut(c, req).catch(async () => (await c.match(req)) || (await c.match("/")) || Response.error()),
      ),
    );
  } else {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        const net = fetchAndPut(c, req).catch(() => hit);
        return hit || net;
      }),
    );
  }
});

async function fetchAndPut(cache, req) {
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}
