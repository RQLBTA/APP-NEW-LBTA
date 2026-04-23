// service-worker.js — cache "shell" + mises à jour automatiques

const CACHE_NAME = 'lbta-shell-2025-12-08';
const CORE_ASSETS = [
  '/',                 // Netlify redirigera vers index.html
  '/index.html',
  '/app.js?v=20251208a',
  '/conges.js?v=20251208a',
  '/styles.css',
  '/icons/icon-32.png',
  '/icons/icon-192.png'
];

// Install : on pré-cache le "shell"
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

// Activate : on supprime les vieux caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) {
            return caches.delete(k);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

// Stratégie "network-first" pour HTML/JS/CSS :
// - si en ligne → on prend le réseau et on rafraîchit le cache
// - si hors ligne → on tombe sur le cache
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(request);
    cache.put(request, fresh.clone());
    return fresh;
  } catch (e) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw e;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Seulement GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Pour les navigations (index.html) → network-first
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req));
    return;
  }

  // Pour JS/CSS/images du site → network-first aussi
  if (url.origin === self.location.origin &&
      (url.pathname.endsWith('.js') ||
       url.pathname.endsWith('.css') ||
       url.pathname.endsWith('.png') ||
       url.pathname.endsWith('.jpg') ||
       url.pathname.endsWith('.jpeg') ||
       url.pathname.endsWith('.svg') ||
       url.pathname.endsWith('.ico'))) {
    event.respondWith(networkFirst(req));
    return;
  }

  // Le reste : on laisse le navigateur gérer
});
