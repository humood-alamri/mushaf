// v2 — المصحف الشريف — يحفظ الصفحة والأذكار على الهاتف ليعمل بدون إنترنت
const CACHE = 'mushaf-atika-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png'];
const ADHKAR = [75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,98].map(n => '../adhkar/' + n + '.mp3');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
    const c = await caches.open(CACHE);
    for (const u of ADHKAR) { try { if (!(await c.match(u))) await c.add(u); } catch (err) {} }
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const fonts = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  if (url.origin === location.origin && !url.pathname.includes('/hamdan/') && !url.pathname.includes('/adhkar/') && !/icon-/.test(url.pathname) && !fonts) return;   // التلاوات تُشغَّل من مصدرها مباشرة
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (req.mode === 'navigate') {            // الصفحة: أحدث نسخة أولًا، والمحفوظة عند انقطاع الإنترنت
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r && r.ok) { c.put('./index.html', r.clone()); return r; }
      } catch (err) {}
      return (await c.match('./index.html')) || (await c.match(req, { ignoreSearch: true })) || Response.error();
    }
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    if (r) return r;
    if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
