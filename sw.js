// City Metro PWA: network first for our own files, cache only as the offline fallback.
importScripts('/sw-push.js?v=2');
const CACHE = 'city-metro-shell-v4';
const SHELL = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/logo.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('code')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok && r.mode !== 'navigate') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' ? caches.match('/index.html') : Response.error())));
});
