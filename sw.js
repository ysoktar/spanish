// A complete versioned app shell is available after the first successful install.
const CACHE_PREFIX = 'hola-shell-';
const CACHE = CACHE_PREFIX + '__BUILD_REVISION__';
const SHELL = /* __PRECACHE__ */ [];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key === 'hola-v1' || (key.startsWith(CACHE_PREFIX) && key !== CACHE))
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Keep HTML and hashed scripts from the same release, even while updating.
    if (req.mode === 'navigate') {
      return (await cache.match('./index.html')) || fetch(req);
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    try { return await fetch(req); }
    catch { return new Response('Offline', {status: 503}); }
  })());
});
