// ChargeShare LK service worker: receives push notifications and opens the app when one is tapped.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {}) // lets browsers treat the app as installable

self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(d.title || 'ChargeShare LK', {
    body: d.body || '',
    icon: '/icons/icon-192.png',
    tag: d.tag,
    data: { tab: d.tab || 'bookings' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const tab = (event.notification.data && event.notification.data.tab) || 'bookings'
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { c.postMessage({ tab }); return c.focus() }
    return self.clients.openWindow('/?tab=' + tab)
  }))
})
