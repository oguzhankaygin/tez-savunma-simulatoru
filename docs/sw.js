const CACHE_PREFIX = 'tez-savunma-simulatoru-';
const CACHE_NAME = CACHE_PREFIX + 'v7';
const SITE_FILES = [
  './', './index.html', './style.css', './app.js', './sunum-arayuz.js', './ses-arayuz.js', './sw.js', './.nojekyll',
  './lib/sorular.js', './lib/prova.js', './lib/claude.js', './lib/oturum.js', './lib/odev.js', './lib/sunum.js', './lib/ses.js',
  './manifest.webmanifest', './ikon.svg', './ikon-192.png', './ikon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SITE_FILES)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let response;
    try {
      response = await fetch(request);
    } catch {
      return await cache.match(request, { ignoreSearch: true }) ?? Response.error();
    }
    if (response.ok && response.status !== 206) {
      try {
        await cache.put(request, response.clone());
      } catch {
        // Önbelleğe yazma başarısız olduğunda ağ yanıtı kullanılabilir.
      }
    }
    return response;
  })());
});
