// City Metro push notifications (service worker part)
self.addEventListener('push', event => {
  const d = event.data ? event.data.json() : {};
  event.waitUntil(self.registration.showNotification(d.title || 'City Metro Transit', {
    body: d.body || '', tag: d.tag, renotify: !!d.tag, data: { url: d.url },
    // icon: '/icon-192.png',   // set to your app icon
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data?.url || '/'));
});
