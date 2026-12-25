// Keeps the app working offline. Bump VERSION when files change.
const VERSION = 'v37';
const FILES = ['./', 'index.html', 'app.js', 'bidi.js?v=36', 'config.js', 'content-math9.js', 'content-math9-read.js', 'content-math9c2.js', 'content-math9c3.js', 'content-math9c4.js', 'content-math10.js', 'content-math10c2.js', 'content-math10c3.js', 'content-history10.js', 'content-history10-read.js', 'content-history10c2.js', 'content-history10c3.js', 'content-history10c4.js', 'content-physics10.js', 'content-physics10c3.js', 'content-physics10c4.js', 'content-physics10c5.js', 'content-chem10.js', 'content-chem10c2.js', 'content-chem10c3.js', 'content-chem10c4.js', 'content-figs.js', 'content-extra.js','content-examples.js', 'content-art-figs.js', 'parent.html', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // network first so updates arrive; cache when offline
  e.respondWith(fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
