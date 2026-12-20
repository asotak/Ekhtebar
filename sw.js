/* precache-manifest: v47 84cdac10395004f4d74a4b68d3e5bab4581ef880df72ea7b7e2e7ffebf934d85 */
importScripts('src/version.js', 'src/precache-manifest.js', 'src/sw-update.js');
const VER = self.AppVersion.cache;
const MANIFEST = self.PrecacheManifest;
if (MANIFEST.cache !== VER || MANIFEST.app !== self.AppVersion.app) throw new Error('version/manifest mismatch');
const updater = self.SwUpdate.create({});
self.addEventListener('install', e => {
  // نصب افزایشی: فایل ثابت از کش قبلی کپی و فقط تغییریافته دانلود می‌شود؛
  // skipWaiting فقط پس از کامل‌شدن همهٔ CORE داخل updater انجام می‌شود.
  e.waitUntil(updater.install(MANIFEST));
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(updater.activate(MANIFEST));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(updater.handleFetch(r, MANIFEST, promise => e.waitUntil(promise)));
});
