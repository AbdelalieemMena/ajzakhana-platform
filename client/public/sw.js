// Ajzakhana service worker (mobile + desktop PWA).
//
// Bumped to v3: adds desktop/mobile offline fallback page and caches static
// brand assets (/logos/, /fonts/) alongside hashed /assets/ output.
// Never caches /sw.js, /manifest.json, or /api/* so deploys always roll out.
const CACHE_NAME = "ajzakhana-shell-v16";
const APP_SHELL = [
  "/",
  "/favicon.ico",
  "/logos/app-icon-192.png",
  "/logos/app-icon-512.png",
  "/logos/apple-touch-icon.png",
];

const OFFLINE_HTML = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <meta name="theme-color" content="#371931" />
  <title>أجزخانة — بدون اتصال</title>
  <style>
    body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#fff3e5;color:#371931;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
    main{max-width:360px;background:#ffffff;border:1px solid #ead9dd;border-radius:28px;padding:32px 24px;box-shadow:0 18px 50px rgba(55,25,49,.08)}
    h1{margin:0 0 10px;font-size:24px}
    p{margin:0 0 20px;line-height:1.8;color:#705466;font-size:14px}
    button{border:0;border-radius:999px;background:#371931;color:#fff3e5;padding:12px 28px;font-size:14px;font-weight:700;cursor:pointer}
    @media (prefers-color-scheme:dark){body{background:#371931;color:#fff3e5}main{background:#2a1525;border-color:#5b334f}p{color:#ead9dd}button{background:#9b7b3d;color:#2a1525}}
  </style>
</head>
<body>
  <main>
    <h1>أنت بدون اتصال الآن</h1>
    <p>مهامك المحفوظة ترجع بمجرد ما الإنترنت يشتغل. جرّب إعادة التحميل بعد لحظات.</p>
    <button onclick="location.reload()">إعادة المحاولة</button>
  </main>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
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

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js" || url.pathname === "/manifest.json") return;

  if (request.mode === "navigate") {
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
              new Response(OFFLINE_HTML, {
                status: 503,
                headers: { "Content-Type": "text/html; charset=utf-8" },
              })
          )
        )
    );
    return;
  }

  // Hashed build output + static brand assets (logos/fonts).
  if (
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/logos/") ||
    url.pathname.startsWith("/fonts/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
});
