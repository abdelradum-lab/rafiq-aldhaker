const CACHE = 'rafiq-v3';
const FILES = ['./', 'index.html', 'app.js', 'data.js', 'manifest.json', 'icon.svg', 'apple-touch-icon.png', 'amiri-quran.ttf', 'quran-uthmani.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin === location.origin) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
