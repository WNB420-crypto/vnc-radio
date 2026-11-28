// VNC Radio Service Worker — v1
const CACHE = 'vnc-radio-v1';
const SHELL = ['/', '/index.html', '/vnc-radio-logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Don't intercept API calls, Supabase, or audio streams
  if (url.pathname.startsWith('/api/') ||
      url.hostname.includes('supabase') ||
      url.hostname.includes('railway') ||
      e.request.destination === 'audio') {
    return;
  }
  // Cache-first for shell assets
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});

// Media session API — keep track info visible in lock screen / notification
self.addEventListener('message', e => {
  if (e.data?.type === 'NOW_PLAYING') {
    // Broadcast to all clients so lock screen notification stays in sync
    self.clients.matchAll().then(clients =>
      clients.forEach(c => c.postMessage({ type: 'NOW_PLAYING', ...e.data }))
    );
  }
});
