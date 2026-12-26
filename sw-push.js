// City Metro push notifications (service worker part)
self.addEventListener('push', event => {
  const d = event.data ? event.data.json() : {};
  const title = d.title || 'City Metro Transit';
  const page = '/notice.html?' + new URLSearchParams({
    title, body: d.body || '', kind: d.kind || '', id: d.id || '', at: Date.now(),
  });
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || '', tag: d.tag, renotify: !!d.tag, data: { page },
    icon: '/icons/icon-192.png',
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const page = event.notification.data?.page || '/?page=lines';
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    if (open) {
      try { await open.navigate(page); return await open.focus(); } catch {}
    }
    return self.clients.openWindow(page);
  })());
});
