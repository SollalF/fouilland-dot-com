const VERSION = "zomies-v10";
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;
const GAME_PATH = "/projects/zomies";
const PRECACHE_URLS = [
  GAME_PATH,
  "/projects/zomies/manifest.webmanifest",
  "/projects/zomies/build.json",
  "/projects/zomies/icons/icon-192.png",
  "/projects/zomies/icons/icon-512.png",
  "/projects/zomies/icons/icon-maskable-192.png",
  "/projects/zomies/icons/icon-maskable-512.png",
  "/projects/zomies/icons/apple-touch-icon.png",
];

function isGamePath(pathname) {
  return pathname === GAME_PATH || pathname === `${GAME_PATH}/`;
}

async function cacheUrls(cache, urls) {
  await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (response.ok) await cache.put(url, response);
      } catch {
        // A missing file should not block the rest of the install.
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

async function cacheGamePage(cache) {
  const response = await fetch(GAME_PATH, { credentials: "same-origin" });
  if (!response.ok) return;
  await cache.put(GAME_PATH, response.clone());
  const html = await response.text();
  const staticUrls = collectStaticUrls(html);
  await cacheUrls(cache, staticUrls);
  await cacheCssDependencies(
    cache,
    staticUrls.filter((url) => url.includes(".css")),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGE_CACHE);
      const assets = await caches.open(ASSET_CACHE);
      await cacheUrls(assets, PRECACHE_URLS);
      await cacheGamePage(pages);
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
              key.startsWith("zomies-") &&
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
    if (response.ok) await cache.put(GAME_PATH, response.clone());
    return response;
  } catch {
    const cached =
      (await cache.match(GAME_PATH)) || (await caches.match(request));
    if (cached) return cached;
    return new Response(
      "Zomies is unavailable offline until it has been opened once.",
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

async function networkFirstAsset(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(ASSET_CACHE);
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

  if (request.mode === "navigate" && isGamePath(url.pathname)) {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (isGamePath(url.pathname) && url.searchParams.has("_rsc")) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname === "/projects/zomies/build.json") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.startsWith("/projects/zomies/Build/")) {
    event.respondWith(networkFirstAsset(request));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/projects/zomies/")
  ) {
    event.respondWith(cacheFirst(request));
  }
});
