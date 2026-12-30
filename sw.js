const CACHE = 'rafiq-v4';
const APP_SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'data.js',
  'manifest.json',
  'privacy-policy.html'
];
const STATIC_ASSETS = [
  'icon.svg',
  'apple-touch-icon.png',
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
  } catch {
    return;
  }

  // Only cache same-origin files strictly
  if (url.origin !== location.origin) return;

  const isStaticAsset = STATIC_ASSETS.some(asset => url.pathname.endsWith('/' + asset) || url.pathname === '/' + asset);

  if (isStaticAsset) {
    // Cache-first for large immutable offline files (Quran JSON, font, icons)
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

  // Stale-while-revalidate for app shell so updates appear smoothly while staying offline-ready
  event.respondWith(
    caches.match(req).then(cached => {
      const networkFetch = fetch(req)
        .then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(cache => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
