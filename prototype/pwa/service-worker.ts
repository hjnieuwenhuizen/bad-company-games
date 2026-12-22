/// <reference lib="webworker" />

// package.mjs supplies these constants from the public files in this release.
declare const shell: string[];
declare const cacheName: string;
const worker = self as unknown as ServiceWorkerGlobalScope;
const paths = new Set(shell);

worker.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
});

// Wait for existing tabs to close so an update never takes over a running game.
worker.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("bad-company-shell-") && key !== cacheName,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );
});

async function loadStatic(request: Request, path: string): Promise<Response> {
  try {
    return await fetch(request);
  } catch (error) {
    const cached = await caches.match(path, { cacheName });
    if (cached) return cached;
    throw error;
  }
}

worker.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== worker.location.origin || url.search) return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  if (paths.has(path)) event.respondWith(loadStatic(request, path));
});
