/* network-first با کش برای حالت آفلاین */
const CACHE = 'nasims-future-v2';
const FILES = ['./','index.html','manifest.json','css/style.css','css/animations.css','css/responsive.css','assets/fonts/Vazirmatn.woff2','assets/icons/icon-192.png','assets/icons/icon-512.png',
  ...['modules','general-lessons','messages','tips'].map(x => `data/${x}.js`),
  ...['date-manager','settings','storage','planner','incomplete-tasks','exam-period','progress','motivational-messages','study-tips','notifications','calendar','guide','notebook','admin','app'].map(x => `js/${x}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nasims-future-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow('./')));
});
