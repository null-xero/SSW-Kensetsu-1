const CACHE_NAME = 'ssw-cache-v1';
const urlsToCache = [
  'index.html',
  'assets/js/firebase-config.js',
  'assets/js/files-config.js',
  'assets/js/app.js',
  'favicon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});