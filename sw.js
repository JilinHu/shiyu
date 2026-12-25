// Cache only the files of this reader, never other pages on the same origin.
const base = new URL('./', self.location.href);
const prefix = 'shiyu-reader:' + base.pathname + ':';
const release = '19';
const version = prefix + release;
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
    const old = names.filter(k => k.startsWith(prefix) && k !== version);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    // Versions 1–4 served the old homepage during the first online visit.
    // Refresh only a visible reader at this exact location, once on migration.
    if (old.some(k => ['1','2','3','4'].includes(k.slice(prefix.length)))) {
      const windows = await self.clients.matchAll({type:'window'});
      for (const tab of windows) {
        if (tab.visibilityState === 'visible' && [base.href,assets[0]].includes(tab.url)) {
          // Navigation can finish only after activation completes.
          tab.navigate(tab.url).catch(() => {});
        }
      }
    }
  })());
});
// Keep the daily reader small. The atlas and individual films are stored only
// after opening them. Their query parameters select content in the page itself.
async function onDemand(request,key) {
  try {
    const live = await fetch(request);
    if (live.status === 200 && !live.redirected) {
      try {
        const cache = await caches.open(version);
        await cache.put(key,live.clone());
      } catch { /* Storage may be full. Keep serving the network response. */ }
    }
    return live;
  } catch (error) {
    const saved = await caches.match(key,{cacheName:version});
    if (saved) return saved;
    throw error;
  }
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(base.href)) return;
  if(req.mode==='navigate'||url.search==='?v='+release)url.search='';
  const key = url.href === base.href ? assets[0] : url.href;
  const path = url.pathname.slice(base.pathname.length);
  if (/^(?:atlas(?:-data|-years)?\.(?:html|css|js)|timeline\.(?:css|js)|(?:journey|stories|encounters)\.js|art\/(?:geography|poets|peers)\.webp|film\/(?:[\w.-]+\.(?:html|js|css|avif|ogg|woff2))?)$/.test(path)) {
    event.respondWith(onDemand(req,key));
    return;
  }
  if (!assets.includes(key)) return;
  event.respondWith((async () => {
    // The HTML selects a matching, versioned script, anthology and stylesheet.
    // Always check it online. A saved edition still opens without the network.
    if (key === assets[0]) {
      try {
        const live = await fetch(req,{cache:'no-cache',signal:AbortSignal.timeout(4500)});
        if (live.ok && !live.redirected) return live;
      } catch { /* Fall back to the last complete installation. */ }
    }
    try {
      const hit = await caches.match(key, {cacheName:version});
      if (hit) return hit;
    } catch { /* Network access is independent of the optional cache. */ }
    return fetch(req);
  })());
});
