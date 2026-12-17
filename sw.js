// Cache only the files of this reader, never other pages on the same origin.
const base = new URL('./', self.location.href);
const prefix = 'shiyu-reader:' + base.pathname + ':';
const version = prefix + '3';
const assets = [
  'index.html', 'app.js', 'poems.js', 'style.css', 'seal.svg',
  'fonts/verse.woff2', 'fonts/brush.woff2',
  'art/panorama.webp', 'art/petals.webp', 'art/moon.webp',
  'art/river.webp', 'art/paper.svg'
].map(file => new URL(file, base).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(k => k.startsWith(prefix) && k !== version)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if(req.mode==='navigate'||url.search==='?v=3')url.search='';
  const key = url.href === base.href ? assets[0] : url.href;
  if (!assets.includes(key)) return;
  event.respondWith((async () => {
    try {
      const hit = await caches.match(key, {cacheName:version});
      if (hit) return hit;
    } catch { /* Network access is independent of the optional cache. */ }
    return fetch(req);
  })());
});
