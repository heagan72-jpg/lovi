// Shows alerts, also while Lovi is closed, and opens the right page when one is tapped
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let alert = {};
  try { alert = event.data.json(); } catch { /* a phone must always show something for a push */ }
  event.waitUntil(self.registration.showNotification(alert.title || 'Something new in Lovi', {
    body: alert.body || 'Open Lovi to see it.', tag: alert.tag || 'lovi', renotify: true,
    icon: '/icon-192.png', badge: '/badge-96.png', data: { url: alert.url || '/' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!open) return self.clients.openWindow(url.href);
    await open.focus();
    return open.navigate(url.href).catch(() => {});
  })());
});
