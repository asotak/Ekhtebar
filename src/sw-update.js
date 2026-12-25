/* sw-update.js — نصب افزایشی نسخهٔ جدید.
   فایل ثابت از کش قبلی کپی می‌شود و فقط فایل تغییریافته/مفقود بدنه دانلود می‌کند.
   این فایل در service worker و Node (برای تست شبیه‌سازی) خوانده می‌شود. */
(function (root) {
  'use strict';

  const MANIFEST_ENTRY = 'precache-manifest.json';
  const MIME = {
    html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8',
    webmanifest: 'application/manifest+json; charset=utf-8', png: 'image/png'
  };

  function mimeFor(url) {
    if (url === './' || url.endsWith('/')) return MIME.html;
    const ext = (url.split('?')[0].split('.').pop() || '').toLowerCase();
    return MIME[ext] || 'application/octet-stream';
  }

  function cleanHeaders(source, url) {
    const headers = new Headers();
    if (source && source.headers && typeof source.headers.forEach === 'function') {
      source.headers.forEach((value, key) => {
        const k = key.toLowerCase();
        // بدنهٔ arrayBuffer رمزگشایی‌شده است؛ نگه‌داشتن این دو سرآیند پاسخ را خراب می‌کند.
        if (!['content-encoding', 'content-length', 'vary', 'set-cookie'].includes(k)) headers.set(key, value);
      });
    }
    if (!headers.has('content-type')) headers.set('content-type', mimeFor(url));
    return headers;
  }

  async function sha256Hex(deps, bytes) {
    const digest = await deps.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  function create(depsIn) {
    const deps = Object.assign({
      caches: root.caches,
      fetch: root.fetch && root.fetch.bind(root),
      crypto: root.crypto,
      Response: root.Response,
      scope: (root.registration && root.registration.scope) ||
        (root.location && root.location.href) || 'http://localhost/',
      skipWaiting: root.skipWaiting && root.skipWaiting.bind(root),
      clients: root.clients,
      notify: null,
      concurrency: 4,
      attempts: 3,
      retryDelayMs: 400,
      timeoutMs: 30000,
      sleep: ms => new Promise(resolve => setTimeout(resolve, ms))
    }, depsIn || {});

    const abs = url => new URL(url, deps.scope).href;
    const manifestUrl = () => abs(MANIFEST_ENTRY);

    async function notify(type, detail) {
      const message = Object.assign({ type }, detail || {});
      try {
        if (deps.notify) await deps.notify(message);
        else if (deps.clients && deps.clients.matchAll) {
          const clients = await deps.clients.matchAll({ includeUncontrolled: true, type: 'window' });
          for (const client of clients) client.postMessage(message);
        }
      } catch (_) { /* اطلاع‌رسانی نباید نصب را بیندازد */ }
    }

    async function readManifest(cache) {
      try {
        const hit = await cache.match(manifestUrl(), { ignoreSearch: true });
        if (!hit) return null;
        const data = JSON.parse(await hit.clone().text());
        if (!data || !Array.isArray(data.files)) return null;
        const map = new Map();
        for (const f of data.files) if (f && f.url && f.sha256) map.set(f.url, f.sha256);
        return map.size ? map : null;
      } catch (_) { return null; }
    }

    async function oldSources(cacheName) {
      const names = (await deps.caches.keys())
        .filter(name => name.startsWith('ek-') && name !== cacheName && !name.endsWith('-staging'))
        .reverse(); // تازه‌ترین کش اول
      const sources = [];
      for (const name of names) {
        const cache = await deps.caches.open(name);
        sources.push({ name, cache, manifest: await readManifest(cache) });
      }
      // کش دارای مانیفست برای تصمیم بدون شبکه مقدم است.
      sources.sort((a, b) => Number(!!b.manifest) - Number(!!a.manifest));
      return sources;
    }

    async function responseBytes(response) {
      return new Uint8Array(await response.clone().arrayBuffer());
    }

    async function fetchRetry(url, init, stats) {
      let lastError = null;
      for (let attempt = 1; attempt <= deps.attempts; attempt++) {
        try {
          stats.requests++;
          let requestInit = init;
          let timer = null;
          if (deps.timeoutMs && typeof AbortController !== 'undefined' && !(init && init.signal)) {
            const controller = new AbortController();
            requestInit = Object.assign({}, init, { signal: controller.signal });
            timer = setTimeout(() => controller.abort(), deps.timeoutMs);
          }
          let response;
          try { response = await deps.fetch(url, requestInit); }
          finally { if (timer) clearTimeout(timer); }
          if ((response.status === 404 || response.status === 429 || response.status >= 500) && attempt < deps.attempts) {
            lastError = new Error('HTTP ' + response.status + ' for ' + url);
            await deps.sleep(deps.retryDelayMs * attempt);
            continue;
          }
          return response;
        } catch (error) {
          lastError = error;
          if (attempt < deps.attempts) await deps.sleep(deps.retryDelayMs * attempt);
        }
      }
      throw lastError || new Error('fetch failed for ' + url);
    }

    async function downloadVerified(file, stats) {
      let lastError = null;
      for (let attempt = 1; attempt <= deps.attempts; attempt++) {
        const response = await fetchRetry(abs(file.url), { cache: 'no-store' }, stats);
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + file.url);
        const bytes = await responseBytes(response);
        if (await sha256Hex(deps, bytes) === file.sha256) {
          stats.downloaded++;
          stats.downloadedBytes += bytes.byteLength;
          return { bytes, headers: cleanHeaders(response, file.url), source: 'download' };
        }
        lastError = new Error('hash mismatch for ' + file.url);
        if (attempt < deps.attempts) await deps.sleep(deps.retryDelayMs * attempt);
      }
      throw lastError;
    }

    async function obtainFile(file, sources, stats) {
      const candidates = [];
      for (const source of sources) {
        let hit = null;
        try { hit = await source.cache.match(abs(file.url), { ignoreSearch: true }); } catch (_) { hit = null; }
        if (hit) {
          candidates.push({
            response: hit,
            knownHash: source.manifest ? source.manifest.get(file.url) : undefined
          });
        }
      }

      // ۱) هش بدنهٔ کش‌شده اول سنجیده می‌شود؛ برابری یعنی کپی بدون شبکه.
      // این برای کش legacy حیاتی است: validator میزبان با هر انتشار عوض می‌شود
      // و درخواست شرطی برای فایل ثابت هم بدنهٔ کامل برمی‌گرداند، ولی هش بدنه
      // خود فایل را ثابت می‌کند. مانیفست کش قبلی همین تصمیم را سریع‌تر می‌کند.
      for (const candidate of candidates) {
        if (candidate.knownHash && candidate.knownHash !== file.sha256) continue;
        try {
          const bytes = await responseBytes(candidate.response);
          if (await sha256Hex(deps, bytes) === file.sha256) {
            stats.copied++;
            return { bytes, headers: cleanHeaders(candidate.response, file.url),
              source: candidate.knownHash ? 'manifest-copy' : 'hash-copy' };
          }
          candidate.hashMismatch = true;
        } catch (_) { candidate.unreadable = true; }
      }
      // بدنهٔ موجود با هش مانیفست نمی‌خواند؛ 304 هم آن را درست نمی‌کند.
      if (candidates.some(c => c.hashMismatch) && !candidates.some(c => c.unreadable)) {
        return downloadVerified(file, stats);
      }

      // ۲) کش قدیمی بدون مانیفست (یا فایل تازه در کش قدیمی): بازبینی شرطی.
      for (const candidate of candidates) {
        if (!candidate.unreadable) continue; // فقط وقتی بدنه خوانا نیست بازبینی شرطی معنا دارد
        const etag = candidate.response.headers && candidate.response.headers.get('etag');
        const modified = candidate.response.headers && candidate.response.headers.get('last-modified');
        if (!etag && !modified) continue;
        const headers = new Headers();
        if (etag) headers.set('If-None-Match', etag);
        if (modified) headers.set('If-Modified-Since', modified);
        let response;
        try {
          response = await fetchRetry(abs(file.url), { cache: 'no-store', headers }, stats);
        } catch (_) {
          break; // خطای شبکه در بازبینی؛ دانلود کامل با retry خودش تلاش می‌کند
        }
        if (response.status === 304) {
          const bytes = await responseBytes(candidate.response);
          if (await sha256Hex(deps, bytes) === file.sha256) {
            stats.conditional++;
            stats.copied++;
            return { bytes, headers: cleanHeaders(candidate.response, file.url), source: 'conditional-copy' };
          }
          return downloadVerified(file, stats);
        }
        if (response.ok) {
          const bytes = await responseBytes(response);
          if (await sha256Hex(deps, bytes) === file.sha256) {
            stats.downloaded++;
            stats.downloadedBytes += bytes.byteLength;
            return { bytes, headers: cleanHeaders(response, file.url), source: 'download' };
          }
          return downloadVerified(file, stats);
        }
        break; // پاسخ نامعتبر برای بازبینی؛ دانلود کامل همان فایل
      }

      // ۳) فایل تغییریافته، مفقود یا بدون validator: فقط بدنهٔ همین فایل.
      return downloadVerified(file, stats);
    }

    async function cacheIsComplete(cache, manifest) {
      const stored = await readManifest(cache);
      if (!stored || stored.size !== manifest.files.length) return false;
      for (const file of manifest.files) {
        if (stored.get(file.url) !== file.sha256) return false;
        const hit = await cache.match(abs(file.url), { ignoreSearch: true });
        if (!hit) return false;
        if (await sha256Hex(deps, await responseBytes(hit)) !== file.sha256) return false;
      }
      return true;
    }

    async function install(manifest) {
      if (!manifest || !manifest.cache || !Array.isArray(manifest.files) || !manifest.files.length) {
        throw new Error('precache manifest is missing');
      }
      const cacheName = manifest.cache;
      const stagingName = cacheName + '-staging';
      const stats = { copied: 0, conditional: 0, downloaded: 0, downloadedBytes: 0, requests: 0, total: manifest.files.length };
      await notify('EK_UPDATE_DOWNLOADING', { app: manifest.app, done: 0, total: stats.total });

      // نصب دوبارهٔ همان نسخهٔ کامل، هیچ دانلودی ندارد.
      const existingNames = await deps.caches.keys();
      if (existingNames.includes(cacheName)) {
        const existing = await deps.caches.open(cacheName);
        if (await cacheIsComplete(existing, manifest)) {
          await notify('EK_UPDATE_READY', { app: manifest.app, stats });
          if (deps.skipWaiting) await deps.skipWaiting();
          return stats;
        }
      }

      const sources = await oldSources(cacheName);
      // اگر کش مقصد از قبل نیست، مستقیم در خودش ساخته می‌شود تا اوج فضا
      // دو برابر حجم برنامه بماند (قدیمی + تازه)، نه سه برابر با staging.
      // staging فقط وقتی لازم است که کش مقصد ناقص از قبل وجود داشته باشد.
      const targetExisted = existingNames.includes(cacheName);
      const buildName = targetExisted ? stagingName : cacheName;
      await deps.caches.delete(stagingName);
      const staging = await deps.caches.open(buildName);
      let done = 0;
      let failure = null;
      let next = 0;
      const workers = Array.from({ length: Math.min(deps.concurrency, manifest.files.length) }, async () => {
        while (!failure && next < manifest.files.length) {
          const file = manifest.files[next++];
          try {
            const obtained = await obtainFile(file, sources, stats);
            await staging.put(abs(file.url), new deps.Response(obtained.bytes, {
              status: 200, headers: obtained.headers
            }));
            done++;
            await notify('EK_UPDATE_DOWNLOADING', { app: manifest.app, done, total: stats.total });
          } catch (error) {
            failure = failure || error;
          }
        }
      });
      try {
        await Promise.all(workers);
        if (failure) throw failure;
        await staging.put(manifestUrl(), new deps.Response(JSON.stringify(manifest), {
          status: 200, headers: { 'content-type': MIME.json }
        }));

        if (buildName !== cacheName) {
          // فقط پس از کامل‌شدن staging، کش نسخهٔ جدید ساخته می‌شود.
          const target = await deps.caches.open(cacheName);
          for (const file of manifest.files) {
            const hit = await staging.match(abs(file.url), { ignoreSearch: true });
            if (!hit) throw new Error('staging lost ' + file.url);
            await target.put(abs(file.url), hit.clone());
          }
          const storedManifest = await staging.match(manifestUrl(), { ignoreSearch: true });
          await target.put(manifestUrl(), storedManifest.clone());
          await deps.caches.delete(stagingName);
        }
      } catch (error) {
        // کش ناقص پاک می‌شود، skipWaiting نمی‌شود و نسخهٔ قبلی فعال می‌ماند.
        await deps.caches.delete(stagingName).catch(() => {});
        // کش مقصد ناقص فقط وقتی تنها پناه آفلاین است می‌ماند؛ اگر نسخهٔ قبلی
        // روی دستگاه هست، مقصد ناقص پاک می‌شود تا activate آن را سالم جا نزند.
        const hasOther = (await deps.caches.keys()).some(n => n.startsWith('ek-') && n !== cacheName && !n.endsWith('-staging'));
        if (!targetExisted || hasOther) await deps.caches.delete(cacheName).catch(() => {});
        await notify('EK_UPDATE_FAILED', { app: manifest.app });
        throw error;
      }
      await notify('EK_UPDATE_READY', { app: manifest.app, stats });
      if (deps.skipWaiting) await deps.skipWaiting();
      return stats;
    }

    async function activate(manifest) {
      const cacheName = manifest.cache;
      // کش قدیمی فقط وقتی حذف می‌شود که کش تازه کامل و هش‌سالم باشد؛
      // وگرنه برای خودترمیمی و بازگشت نگه داشته می‌شود.
      let complete = false;
      try {
        complete = await cacheIsComplete(await deps.caches.open(cacheName), manifest);
      } catch (_) { complete = false; }
      if (complete) {
        for (const name of await deps.caches.keys()) {
          if (name.startsWith('ek-') && name !== cacheName) await deps.caches.delete(name);
        }
      }
      // کش تازه ناقص است و نسخهٔ قبلی روی دستگاه هست: کنترل صفحه‌های باز را
      // نمی‌گیریم تا همان نسخهٔ سالم قبلی پاسخ بدهد؛ با بازبارگذاری بعدی و
      // کامل‌شدن کش، کنترل منتقل می‌شود.
      const hasOld = (await deps.caches.keys()).some(n => n.startsWith('ek-') && n !== cacheName && !n.endsWith('-staging'));
      if ((complete || !hasOld) && deps.clients && deps.clients.claim) await deps.clients.claim();
    }

    function relativePath(url) {
      const scope = new URL(deps.scope);
      const parsed = new URL(url);
      if (parsed.origin !== scope.origin) return null;
      let rel = parsed.pathname.startsWith(scope.pathname)
        ? parsed.pathname.slice(scope.pathname.length) : parsed.pathname.replace(/^\//, '');
      try { rel = decodeURIComponent(rel); } catch (_) { /* همان متن خام */ }
      return rel;
    }

    async function handleFetch(request, manifest, waitUntil) {
      if (!request || request.method !== 'GET') return null;
      const rel = relativePath(request.url);
      if (rel === null) return null;
      const core = new Set(manifest.files.map(f => f.url));
      const isCore = rel === '' || core.has(rel) || rel === MANIFEST_ENTRY;
      const cache = await deps.caches.open(manifest.cache);
      const runtimeOk = !isCore && !new URL(request.url).search && /\.(?:png|jpg|jpeg|webp|svg|ico|css|js|json|webmanifest)$/i.test(rel);
      const putRuntime = async response => {
        if (!runtimeOk || !response || !response.ok) return;
        await cache.put(request, response.clone()).catch(() => {});
        try {
          const keys = await cache.keys();
          const extra = keys.filter(r => { const p = relativePath(r.url); return p && !core.has(p) && p !== MANIFEST_ENTRY; });
          for (const r of extra.slice(0, Math.max(0, extra.length - 60))) await cache.delete(r);
        } catch (_) {}
      };
      let hit = await cache.match(request, { ignoreSearch: true }) ||
        (request.mode === 'navigate' && !/\.[a-z0-9]+$/i.test(rel) ? (await cache.match(abs('./'), { ignoreSearch: true }) || await cache.match(abs('index.html'), { ignoreSearch: true })) : null);
      if (hit) {
        if (runtimeOk) {
          // فقط فایل بیرون از CORE در پس‌زمینه تازه می‌شود؛ runtime هرگز
          // فایل CORE، نسخه یا مانیفست را بازنویسی نمی‌کند و سقف دارد.
          const refresh = deps.fetch(request).then(putRuntime).catch(() => {});
          if (waitUntil) waitUntil(refresh);
        }
        return hit;
      }
      try {
        const response = await deps.fetch(request);
        if (response && response.ok && runtimeOk) {
          await putRuntime(response);
        } else if (response && response.ok && isCore && rel !== MANIFEST_ENTRY) {
          // خودترمیمی: فایل CORE گمشده فقط با تطبیق هش مانیفست دوباره کش می‌شود.
          const file = manifest.files.find(f => f.url === rel || (rel === '' && f.url === './'));
          if (file) {
            const bytes = await responseBytes(response).catch(() => null);
            if (bytes && await sha256Hex(deps, bytes) === file.sha256) {
              await cache.put(abs(file.url), new deps.Response(bytes, {
                status: 200, headers: cleanHeaders(response, file.url)
              })).catch(() => {});
            }
          }
        }
        return response;
      } catch (_) {
        // آفلاین و فایل در کش تازه نیست: نسخهٔ قبلی روی دستگاه آخرین پناه است.
        for (const name of await deps.caches.keys()) {
          if (!name.startsWith('ek-') || name === manifest.cache || name.endsWith('-staging')) continue;
          const old = await deps.caches.open(name);
          const oldHit = await old.match(request, { ignoreSearch: true }) ||
            (request.mode === 'navigate' ? await old.match(abs('./'), { ignoreSearch: true }) || await old.match(abs('index.html'), { ignoreSearch: true }) : null);
          if (oldHit) return oldHit;
        }
        return new deps.Response('آفلاین', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
    }

    return { install, activate, handleFetch, MANIFEST_ENTRY };
  }

  const api = { create, MANIFEST_ENTRY };
  root.SwUpdate = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
