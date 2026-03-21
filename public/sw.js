const CACHE_NAME = "expense-notes-v3";
const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.ico",
  "/pwa-icon-192.png",
  "/pwa-icon-512.png",
];

// Extensions worth caching (hashed Vite assets, fonts, images)
const CACHEABLE_EXTENSIONS = [
  ".js", ".css", ".html",
  ".woff", ".woff2", ".ttf", ".otf",
  ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".gif",
];

function isCacheable(pathname) {
  return CACHEABLE_EXTENSIONS.some((ext) => pathname.endsWith(ext));
}

// Install: cache app shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== "api-cache").map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch handler
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET and OAuth
  if (event.request.method !== "GET") return;
  if (url.pathname.startsWith("/~oauth")) return;

  // Google Fonts: cache-first (fonts rarely change)
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Supabase API: network-first with cache fallback
  if (url.hostname.includes("supabase.co")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open("api-cache").then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          return caches.open("api-cache").then((cache) => cache.match(event.request)).then((cached) => {
            return cached || new Response(JSON.stringify([]), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          });
        })
    );
    return;
  }

  // App shell & assets: cache-first for all cacheable extensions
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && isCacheable(url.pathname)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        if (event.request.mode === "navigate") {
          return caches.match("/index.html").then((r) => r || new Response("Offline", { status: 503 }));
        }
        return new Response("Offline", { status: 503 });
      });
    })
  );
});