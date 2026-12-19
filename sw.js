// sw.js — Flyover Logger Offline Engine
const CACHE_NAME = 'flyover-logger-v1';
// Core files jo offline chahiye (App Shell)
const ASSETS_TO_CACHE = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// 1. Install: Cache core files
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting(); // Turant activate ho jao
});

// 2. Activate: Purane cache saaf karo
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => 
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim(); // Turant control le lo
});

// 3. Fetch: Smart Caching Strategy
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Sirf apni site ke requests handle karo (External CDN/Fonts ignore)
  if (url.origin !== location.origin) return;

  // HTML / JS / CSS / Manifest -> **Cache First** (Offline Fast Load)
  if (event.request.mode === 'navigate' || 
      event.request.destination === 'script' || 
      event.request.destination === 'style' ||
      event.request.destination === 'manifest') {
    
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request).then((response) => {
          // Naya version background mein cache karo
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        }).catch(() => cached); // Network fail -> Cache se do
        
        return cached || networkFetch; // Cache hit -> Cache, miss -> Network
      })
    );
    return;
  }

  // Images / Other -> **Network First** (Fresh content), fallback Cache
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});