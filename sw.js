// Makes Film Map open without internet.
// It always answers from the saved copy first (fast, works in airplane mode),
// then quietly fetches the newest version for the next time the app opens.
const CACHE = "filmmap-v1";
const FILES = ["./", "manifest.webmanifest", "apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  // Other projects on the same github.io address share this storage: only touch our own.
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("filmmap-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === "navigate" ? "./" : request;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(request.mode === "navigate" ? new Request("./", { cache: "no-cache" }) : request)
      .then(async response => {
        if (response.ok && !response.redirected) await cache.put(key, response.clone());
        return response;
      });
    if (!saved) return fresh;
    event.waitUntil(fresh.catch(() => {}));
    return saved;
  })());
});
