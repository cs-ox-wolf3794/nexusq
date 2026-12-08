/* NexusQ service worker (generated at build: see vite.config.ts `serviceWorker()`).
 * Shell: precached, hashed assets cache-first; the HTML document is network-first so a
 * new deployment is picked up on the next load. Data: manifest.json network-first
 * (offline falls back to the last verified manifest); content files are addressed by
 * their sha256 (?v=<hash>) and never change meaning, so they are cache-first.
 * Integrity is still verified in the app for every file, cached or not. */
const VERSION = "__VERSION__";
const PRECACHE = __PRECACHE__;
const SHELL = `nexusq-shell-${VERSION}`;
const DATA = "nexusq-data-v1";
const DATA_LIMIT = 160;
const scope = new URL(self.registration.scope);
const at = (path) => new URL(path, scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE.map(at))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("nexusq-shell-") && key !== SHELL) await caches.delete(key);
    await self.clients.claim();
  })());
});

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));

async function networkFirst(request, cacheName, key, ms) {
  const cache = await caches.open(cacheName);
  try {
    const response = await Promise.race([fetch(request), timeout(ms)]);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(key);
    if (hit) return hit;
    throw error;
  }
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    if (limit) {
      const keys = await cache.keys();
      for (const old of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(old);
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, SHELL, at("index.html"), 4000));
  } else if (path === "data/manifest.json") {
    event.respondWith(networkFirst(request, DATA, at("data/manifest.json"), 8000));
  } else if (path.startsWith("data/") && url.searchParams.has("v")) {
    event.respondWith(cacheFirst(request, DATA, DATA_LIMIT));
  } else if (path.startsWith("assets/") || path.startsWith("fonts/") || path.startsWith("icons/")) {
    event.respondWith(cacheFirst(request, SHELL));
  }
});
