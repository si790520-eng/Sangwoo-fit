const CACHE = "recipes-v7";
const ASSETS = ["./", "./index.html", "./css/app.css", "./js/measure.js", "./js/recipes.js", "./js/more-recipes.js", "./js/more-b.js", "./js/more-c.js", "./js/more-d.js", "./js/receipt.js", "./js/adapt.js", "./js/app.js", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"];
const OCR_HOSTS = ["cdn.jsdelivr.net", "tessdata.projectnaptha.com"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const gate = await caches.open(CACHE);
    if (!(await gate.match("sw-reloaded"))) {
      await gate.put("sw-reloaded", new Response("1"));
      const windows = await self.clients.matchAll({ type: "window" });
      await Promise.all(windows.map(client => {
        if (typeof client.navigate === "function") return client.navigate(client.url);
        client.postMessage({ type: "RELOAD" });
        return null;
      }));
    }
  })());
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (OCR_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE + "-ocr");
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res && res.ok) cache.put(e.request, res.clone());
      return res;
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res && res.ok && !url.pathname.endsWith("/sw.js")) {
        const cache = await caches.open(CACHE);
        cache.put(e.request, res.clone());
      }
      return res;
    } catch {
      const cached = await caches.match(e.request, { ignoreSearch: true });
      return cached || caches.match("./index.html");
    }
  })());
});
