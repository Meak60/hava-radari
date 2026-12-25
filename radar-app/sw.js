// Uygulama kabuğunu önbelleğe al; hava verisi her zaman ağdan gelir.
const CACHE = 'radar-v21';
const SHELL = ['./', 'index.html', 'app.js', 'cams.js', 'config.js', 'ads.js', 'i18n.js', 'notify.js', 'review.js', 'widget.js', 'geo.js', 'update.js', 'places.json', 'borders.json', 'manifest.webmanifest', 'icon.svg',
  'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const rel = url.pathname.slice(new URL(self.registration.scope).pathname.length) || './';
  if (SHELL.includes(rel)) {
    // önce ağ, çevrimdışıysa önbellek
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
    }).catch(() => caches.match(e.request)));
  }
});
