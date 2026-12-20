// Offline-first, weak-network-resilient PWA Service Worker for Phonics Story Quest
const CACHE_NAME = 'phonics-story-quest-v6';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './index.html', './manifest.json', './icon.svg']))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function fetchWithTimeout(request, timeoutMs, init) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('network-timeout')), timeoutMs);
    fetch(request, init)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// Cache-first for immutable hashed JS/CSS & static images, fonts, and audio (strictly guarding HTTP 206!)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isImmutableAsset =
    /\/assets\/.*\.(js|css|ttf|woff2)(\?.*)?$/i.test(url.pathname) ||
    /\.(jpg|jpeg|png|svg|mp3|ttf|woff2)(\?.*)?$/i.test(url.pathname);

  if (isImmutableAsset) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: false }).then(async (cached) => {
        if (cached) return cached;
        // For Range requests (e.g. <audio> returning HTTP 206), fetch a full 200 copy for offline cache
        const isRange = event.request.headers.has('range');
        if (isRange) {
          const fullReq = new Request(event.request.url, { method: 'GET', mode: 'same-origin' });
          const fullRes = await fetch(fullReq);
          if (fullRes.status === 200) {
            const copy = fullRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(fullReq, copy)).catch(() => {});
          }
          return fullRes;
        }
        const res = await fetch(event.request);
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // App shell (index.html / navigation): bypass HTTP cache + 2.5s network timeout so weak Wi-Fi never hangs!
  event.respondWith(
    fetchWithTimeout(event.request, 2500, { cache: 'no-cache' })
      .then((res) => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
  );
});
