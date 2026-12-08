/* ADDED (owner alerts): service worker for phone/browser alerts about new reviews.
   The server sends {title, body, url, tag}. Nothing is cached; this worker only shows notifications. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Reputul';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || 'You have a new review.',
      icon: '/logo192.png',
      badge: '/logo192.png',
      tag: data.tag || 'reputul',
      data: { url: data.url || '/dashboard' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Only open pages of this app, whatever the payload says
  let target = '/dashboard';
  try {
    const u = new URL(event.notification.data && event.notification.data.url, self.location.origin);
    target = u.pathname + u.search;
  } catch (e) {
    /* keep the default */
  }
  const url = new URL(target, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && 'focus' in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
