const CACHE = 'rafiq-v8';
const APP_SHELL = [
  './',
  'index.html',
  'styles.css',
  'features.css',
  'boot-guard.js',
  'app.js',
  'data.js',
  'data-extra.js',
  'data-islamic.js',
  'features.js',
  'manifest.json',
  'privacy-policy.html'
];
const STATIC_ASSETS = [
  'icon.svg',
  'apple-touch-icon.png',
  'assets/app-icon-3d.webp',
  'assets/icon-192.png',
  'assets/icon-quran.webp',
  'assets/bg-makkah.webp',
  'assets/bg-madinah.webp',
  'assets/bg-aqsa.webp',
  'assets/bg-lanterns.webp',
  'assets/tile-kaaba.webp',
  'assets/tile-madinah.webp',
  'assets/tile-aqsa.webp',
  'assets/tile-lanterns.webp',
  'assets/tile-emerald.webp',
  'amiri-quran.ttf',
  'quran-uthmani.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll([...APP_SHELL, ...STATIC_ASSETS]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_e) {
    return;
  }

  if (url.origin !== location.origin) return;

  const isStaticAsset = STATIC_ASSETS.some(asset => url.pathname.endsWith('/' + asset) || url.pathname === '/' + asset);

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, clone));
        }
        return res;
      }))
    );
    return;
  }

  // Network-first for APP_SHELL so HTML/CSS/JS never mismatch versions after an update
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
