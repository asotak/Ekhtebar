/* sw.js — کارکرد آفلاین: ابتدا از حافظه، و در پس‌زمینه به‌روزرسانی */
importScripts('src/version.js');
const VER = self.AppVersion.cache;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'src/app.css', 'src/version.js', 'src/vendor/marked.min.js', 'src/vendor/jszip.min.js', 'src/parser.js', 'src/topics-manifest.js', 'src/topics.js', 'src/content/index.js', 'src/content/days-001-010.js', 'src/content/days-011-020.js', 'src/content/days-021-030.js', 'src/content/days-031-040.js', 'src/content/days-041-050.js', 'src/content/days-051-060.js', 'src/content/days-061-070.js', 'src/content/days-071-080.js', 'src/content/days-081-090.js', 'src/content/days-091-100.js', 'src/content/days-101-110.js', 'src/content/days-111-120.js', 'src/content/days-121-130.js', 'src/content/days-131-140.js', 'src/content/days-141-150.js', 'src/content/days-151-160.js', 'src/content/days-161-170.js', 'src/content/days-171-178.js', 'src/history.js', 'src/learning.js', 'src/core.js', 'src/reader.js', 'src/quiz.js', 'src/topic-ui.js', 'src/study.js', 'src/study-plan.js', 'src/exam.js', 'src/main.js'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    await c.addAll(CORE);
    await self.skipWaiting(); // نسخهٔ جدید بدون انتظار برای بسته‌شدن همهٔ صفحه‌ها فعال شود
  })());
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ek-') && k !== VER) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VER);
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()).catch(() => {}); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('آفلاین', { status: 503 });
  })());
});
