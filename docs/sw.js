'use strict';
const scope = self.registration.scope;
const offlineCache = 'armadillo-fallback-' + scope;
const fallback = new URL('offline.html',scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(offlineCache).then(cache => cache.add(fallback)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.mode !== 'navigate' || request.method !== 'GET' || url.origin !== self.location.origin ||
      (url.href.split('?')[0] !== scope && url.pathname !== new URL('index.html',scope).pathname)) return;
  event.respondWith(fetch(request).catch(async () =>
    (await (await caches.open(offlineCache)).match(fallback)) || Response.error()
  ));
});
