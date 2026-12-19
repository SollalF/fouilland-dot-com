const VERSION = "country-quiz-v1";
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;
const QUIZ_PATH = "/projects/country-quiz";
const PRECACHE_URLS = [
  QUIZ_PATH,
  "/projects/country-quiz/manifest.webmanifest",
  "/projects/country-quiz/flags.json",
  "/projects/country-quiz/icons/icon-192.png",
  "/projects/country-quiz/icons/icon-512.png",
  "/projects/country-quiz/icons/icon-maskable-192.png",
  "/projects/country-quiz/icons/icon-maskable-512.png",
  "/projects/country-quiz/icons/apple-touch-icon.png",
];

function isQuizPath(pathname) {
  return pathname === QUIZ_PATH || pathname === `${QUIZ_PATH}/`;
}

async function cacheUrls(cache, urls) {
  await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (response.ok) await cache.put(url, response);
      } catch {
        // A missing file should not block the rest of the offline install.
      }
    }),
  );
}

function collectStaticUrls(text) {
  const urls = new Set();
  for (const match of text.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) {
    urls.add(match[0].replace(/&amp;/g, "&"));
  }
  return [...urls];
}

async function cacheCssDependencies(cache, cssUrls) {
  await Promise.all(
    cssUrls.map(async (cssUrl) => {
      const cached = await cache.match(cssUrl);
      if (!cached) return;
      const css = await cached.text();
      await cacheUrls(cache, collectStaticUrls(css));
    }),
  );
}

async function cacheQuizPage(cache) {
  const response = await fetch(QUIZ_PATH, { credentials: "same-origin" });
  if (!response.ok) return;
  await cache.put(QUIZ_PATH, response.clone());
  const html = await response.text();
  const staticUrls = collectStaticUrls(html);
  await cacheUrls(cache, staticUrls);
  await cacheCssDependencies(
    cache,
    staticUrls.filter((url) => url.includes(".css")),
  );
}

async function cacheFlags(cache) {
  try {
    const response = await fetch("/projects/country-quiz/flags.json", {
      credentials: "same-origin",
    });
    if (!response.ok) return;
    const flags = await response.json();
    if (Array.isArray(flags)) await cacheUrls(cache, flags);
  } catch {
    // Flags can still be cached later as they are requested.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGE_CACHE);
      const assets = await caches.open(ASSET_CACHE);
      await cacheUrls(assets, PRECACHE_URLS);
      await cacheQuizPage(pages);
      await cacheFlags(assets);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("country-quiz-") &&
              key !== PAGE_CACHE &&
              key !== ASSET_CACHE,
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(ASSET_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(QUIZ_PATH, response.clone());
    return response;
  } catch {
    const cached =
      (await cache.match(QUIZ_PATH)) || (await caches.match(request));
    if (cached) return cached;
    return new Response(
      "Country quiz is unavailable offline until it has been opened once.",
      {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      },
    );
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw new Error("offline");
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (request.mode === "navigate" && isQuizPath(url.pathname)) {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (isQuizPath(url.pathname) && url.searchParams.has("_rsc")) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/projects/country-quiz/")
  ) {
    event.respondWith(cacheFirst(request));
  }
});
