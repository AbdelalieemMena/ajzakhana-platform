// Ajzakhana service worker.
//
// Bumped to v2 to fix a worker that could not replace itself.
//
// The previous version listed "/sw.js" in its cache-first branch, so the
// worker served its own script from cache: once a student had it installed,
// every later deploy was invisible to them and there was no way out from the
// app's side. That is why this file's cache name must change on any change to
// its logic — the activate handler below deletes every cache it does not
// recognise, which is the only thing that evicts a stale shell.
const CACHE_NAME = "ajzakhana-shell-v2";
const APP_SHELL = ["/", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // One missing entry must not reject the whole install and leave the old
      // worker in charge, so each is added on its own and failures are ignored.
      .then((cache) => Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => undefined))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Lets the page tell a waiting worker to take over immediately.
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Never the API, and never this worker or the manifest: a worker that can
  // serve its own script from cache can never be replaced.
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js" || url.pathname === "/manifest.json") return;

  if (request.mode === "navigate") {
    // Network first, cache only as an offline fallback.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(() =>
          caches.match("/").then(
            (response) =>
              response ??
              new Response("Offline", {
                status: 503,
                headers: { "Content-Type": "text/plain; charset=utf-8" },
              })
          )
        )
    );
    return;
  }

  // Hashed build output: the filename changes whenever the contents do, so
  // cache-first is safe here and nowhere else.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          })
      )
    );
  }
});
