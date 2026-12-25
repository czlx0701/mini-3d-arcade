importScripts("./precache.js");

const { version, hashes } = self.ARCADE_PRECACHE;
const scope = new URL(self.registration.scope);
const prefix = `mini-3d-arcade:${scope.pathname}:`;
const cacheName = prefix + version;
const assets = new Map(Object.entries(hashes).map(([path, hash]) =>
  [new URL(path, scope).href, hash]));
const assetURLs = new Set(assets.keys());

async function matches(response, hash) {
  if (!response?.ok) return false;
  const bytes = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("") === hash;
}

// Read legacy snapshots too. Verify the actual bytes, even during a partial Pages rollout.
async function cacheAssets(install = false) {
  const names = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName);
  const sources = install ? await Promise.all(names.map(name => caches.open(name))) : [];
  const target = await caches.open(cacheName);
  const pending = [...assets];
  let failure;
  async function copy() {
    while (pending.length && !failure) {
      const [url, hash] = pending.pop();
      try {
        let response = await target.match(url);
        if (response && (!install || await matches(response, hash))) continue;
        response = undefined;
        for (const source of sources) {
          response = await source.match(url);
          if (await matches(response, hash)) break;
          response = undefined;
        }
        if (!response) {
          response = await fetch(url, { cache: "reload" });
          if (!await matches(response, hash)) throw new Error("Invalid asset: " + url);
        }
        await target.put(url, response);
      } catch (error) {
        failure = error;
      }
    }
  }
  // Drain all writers before rolling back the candidate.
  await Promise.all(Array.from({ length: 5 }, copy));
  if (failure) {
    if (install) await caches.delete(cacheName);
    throw failure;
  }
}

self.addEventListener("install", event => event.waitUntil(cacheAssets(true)));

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
    if (cached && range && /\.(wav|mp3)$/i.test(url.pathname)) return audioRange(cached, range);
    return cached || fetch(request);
  })());
});
