const CACHE_NAME = "oracle-ui-v1";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./oracle-192.png",
  "./oracle-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Toujours réseau pour feed.json (jamais de données périmées en cache SW)
  if (url.pathname.endsWith("/feed.json")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  // Network-first pour HTML (mises à jour rapides), fallback cache si hors ligne
  if (request.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first pour les assets statiques
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
