importScripts("./precache.js");

const { version, paths } = self.ARCADE_PRECACHE;
const scope = new URL(self.registration.scope);
const prefix = `mini-3d-arcade:${scope.pathname}:`;
const cacheName = prefix + version;
const assetURLs = new Set(paths.map(path => new URL(path, scope).href));

async function cacheAssets() {
  const cache = await caches.open(cacheName);
  // Bypass the HTTP cache so this snapshot uses the deployed asset versions.
  await cache.addAll([...assetURLs].map(url => new Request(url, { cache: "reload" })));
}

self.addEventListener("install", event => event.waitUntil(cacheAssets()));

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

let repair;
self.addEventListener("message", event => {
  if (event.data === "apply-update") {
    event.waitUntil(self.skipWaiting());
    return;
  }
  const port = event.ports[0];
  if (event.data !== "offline-status" || !port) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName);
      const cachedURLs = new Set((await cache.keys()).map(request => request.url));
      if ([...assetURLs].some(url => !cachedURLs.has(url))) {
        repair ??= cacheAssets().finally(() => { repair = undefined; });
        await repair;
      }
      port.postMessage(true);
    } catch {
      port.postMessage(false);
    }
  })());
});

async function audioRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return response;

  const audio = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, audio.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), audio.size - 1) : audio.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${audio.size}` } });
  }
  const slice = audio.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${start}-${end}/${audio.size}`,
      "Content-Length": String(slice.size),
      "Content-Type": response.headers.get("Content-Type") || "audio/wav",
    },
  });
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  url.search = "";
  if (request.mode === "navigate" && url.href.startsWith(scope.href)) {
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    else if (assetURLs.has(url.href + "/index.html")) url.pathname += "/index.html";
  }

  if (!assetURLs.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(url.href);
    // A cached directory index must resolve relative imports against the directory.
    if (cached && request.mode === "navigate" &&
        !new URL(request.url).pathname.endsWith("/") &&
        !new URL(request.url).pathname.endsWith(".html")) {
      return Response.redirect(new URL("./", url).href, 302);
    }
    const range = request.headers.get("Range");
    if (cached && range && url.pathname.endsWith(".wav")) return audioRange(cached, range);
    return cached || fetch(request);
  })());
});
