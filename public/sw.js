// Nepal News Live service worker.
//
//  • Pages: network first (fresh news). If the server is slow (Render's free
//    tier can take 30+ seconds to wake), the saved copy is shown after 5
//    seconds and the fresh page is still saved when it arrives; the page
//    then offers "Newer headlines are ready". A page with no saved copy keeps
//    waiting for the network, and /offline is only for when there is none.
//  • Saving a page also saves the scripts, styles and fonts it uses, so a
//    saved copy still starts up after a deploy removes the old files.
//  • /_next/static (hashed JS, CSS, fonts) and icons: cache first; names change with content.
//  • /_next/image (resized story photos): cached copy now, refreshed in the background.
//  • Other origins and non-GET requests are left alone.
//
// Bump VERSION to drop every old cache on the next visit.

// v2: v1 could keep pages whose scripts were gone after a deploy.
const VERSION = "v2";
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;
const IMAGES = `images-${VERSION}`;
const OFFLINE_URL = "/offline";
const MAX_IMAGES = 150;
const NETWORK_TIMEOUT_MS = 5000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      for (const path of [OFFLINE_URL, "/saved"]) {
        const response = await fetch(path, { cache: "no-store" });
        if (!response.ok) throw new Error(`Couldn't save ${path}`);
        await remember(cache, path, response, 0);
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, STATIC, IMAGES]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(page(event));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(event));
  } else if (url.pathname.startsWith("/_next/image")) {
    event.respondWith(staleWhileRevalidate(event));
  }
});

async function page(event) {
  const cache = await caches.open(PAGES);
  // Filters live in the query string and are applied in the browser, so one
  // cached copy per path is enough (/?cat=sports reuses "/").
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const key = url.href;

  // One network request, used twice: it answers the page if it's quick, and
  // its result is saved whenever it arrives, even after we stop waiting.
  const network = Promise.resolve(event.preloadResponse)
    .then((preloaded) => preloaded || fetch(event.request))
    .then((response) => ({ response, copy: response.ok && response.type === "basic" ? response.clone() : null }));
  event.waitUntil(network.then(({ copy }) => copy && remember(cache, key, copy, 4000)).catch(() => {}));

  try {
    return (await withTimeout(network, NETWORK_TIMEOUT_MS)).response;
  } catch {
    const saved = await cache.match(key);
    if (saved) return markSaved(saved);
    // Nothing saved for this page: a slow answer beats the offline page.
    try {
      return (await network).response;
    } catch {
      return (await cache.match(OFFLINE_URL)) || Response.error();
    }
  }
}

/**
 * Saves a page, then the /_next/static files it references (scripts, styles,
 * fonts). The server only has the current build's files, so a saved page
 * whose files weren't saved alongside it would show but never start up.
 * `delay` lets the page load its own files first (saved by cacheFirst), so
 * they aren't fetched twice.
 */
async function remember(cache, key, response, delay) {
  const html = await response.clone().text();
  await cache.put(key, response);
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  const statics = await caches.open(STATIC);
  for (const path of new Set(html.match(/\/_next\/static\/[^"'\s\\)]+/g) || [])) {
    if (await statics.match(path)) continue;
    try {
      const asset = await fetch(path);
      if (asset.ok) await statics.put(path, asset);
    } catch {
      // Offline or gone: the next visit online fills it in.
    }
  }
}

/** A saved copy, flagged so the page knows to look for newer headlines. */
function markSaved(response) {
  const headers = new Headers(response.headers);
  headers.append("Server-Timing", 'sw-saved;desc="saved copy"');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function cacheFirst(event) {
  const { request } = event;
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // waitUntil: iOS stops idle workers quickly, and an unfinished save would
  // leave a saved page without the file it needs.
  if (response.ok) event.waitUntil(cache.put(request, response.clone()));
  return response;
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(IMAGES);
  const cached = await cache.match(event.request);
  const refresh = fetch(event.request)
    .then(async (response) => {
      if (response.ok) {
        await cache.put(event.request, response.clone());
        await trim(cache, MAX_IMAGES);
      }
      return response;
    })
    .catch(() => cached || Response.error());
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return refresh;
}

async function trim(cache, max) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
