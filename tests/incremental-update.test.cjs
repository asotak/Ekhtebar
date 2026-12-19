'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const SwUpdate = require('../src/sw-update.js');

const SCOPE = 'https://example.test/Ekhtebar/';
const abs = url => new URL(url, SCOPE).href;
const hash = body => crypto.createHash('sha256').update(body).digest('hex');
const manifestFor = (cache, bodies) => ({
  app: 'v-test', cache, backupFormat: 1,
  files: Object.entries(bodies).map(([url, body]) => ({ url, sha256: hash(body), size: Buffer.byteLength(body) }))
});

class FakeCache {
  constructor() { this.map = new Map(); }
  key(request, opts) {
    const url = typeof request === 'string' ? request : request.url;
    return opts && opts.ignoreSearch ? url.split('?')[0] : url;
  }
  async match(request, opts) {
    const hit = this.map.get(this.key(request, opts));
    return hit ? hit.clone() : undefined;
  }
  async put(request, response) { this.map.set(this.key(request), response.clone()); }
}
class FakeCaches {
  constructor() { this.map = new Map(); }
  async open(name) {
    if (!this.map.has(name)) this.map.set(name, new FakeCache());
    return this.map.get(name);
  }
  async keys() { return [...this.map.keys()]; }
  async delete(name) { return this.map.delete(name); }
  has(name) { return this.map.has(name); }
}

async function seed(caches, name, bodies, options = {}) {
  const cache = await caches.open(name);
  for (const [url, body] of Object.entries(bodies)) {
    const headers = { 'content-type': 'text/plain' };
    if (options.validators) headers.etag = '"etag-' + url + '"';
    await cache.put(abs(url), new Response(body, { headers }));
  }
  if (options.manifest) {
    await cache.put(abs(SwUpdate.MANIFEST_ENTRY),
      new Response(JSON.stringify(manifestFor(name, options.manifest)), { headers: { 'content-type': 'application/json' } }));
  }
  return cache;
}

function harness(caches, handler, extra = {}) {
  const calls = [];
  let bodyBytes = 0;
  const events = [];
  let skipped = 0;
  const updater = SwUpdate.create(Object.assign({
    caches, scope: SCOPE, retryDelayMs: 0, concurrency: 4,
    notify: message => events.push(message),
    skipWaiting: async () => { skipped++; },
    clients: { claim: async () => {} },
    fetch: async (url, init) => {
      calls.push({ url, init });
      const response = await handler(url, init, calls.length);
      if (response && response.status === 200) {
        bodyBytes += (await response.clone().arrayBuffer()).byteLength;
      }
      return response;
    }
  }, extra));
  return { updater, calls, events, bodyBytes: () => bodyBytes, skipped: () => skipped };
}

const bodies = { 'index.html': '<html>same</html>', 'src/a.js': 'aaa', 'src/b.js': 'bbb' };

test('unchanged files copy from old manifest with zero network requests', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const h = harness(caches, async () => { throw new Error('network must not be used'); });
  const stats = await h.updater.install(manifestFor('ek-v29-new', bodies));
  assert.equal(h.calls.length, 0);
  assert.equal(h.bodyBytes(), 0);
  assert.equal(stats.copied, 3);
  assert.equal(stats.downloaded, 0);
  assert.equal(h.skipped(), 1);
  const fresh = await caches.open('ek-v29-new');
  assert.equal(await (await fresh.match(abs('src/a.js'))).text(), 'aaa');
  const stored = JSON.parse(await (await fresh.match(abs(SwUpdate.MANIFEST_ENTRY))).text());
  assert.equal(stored.cache, 'ek-v29-new');
  assert.equal(stored.files.length, 3);
});

test('only the changed file downloads its body', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const next = { ...bodies, 'src/b.js': 'BBB-changed' };
  const h = harness(caches, async url => new Response(next[new URL(url).pathname.split('/').slice(2).join('/')]));
  const stats = await h.updater.install(manifestFor('ek-v29-new', next));
  assert.equal(h.calls.length, 1);
  assert.match(h.calls[0].url, /src\/b\.js$/);
  assert.equal(h.bodyBytes(), Buffer.byteLength('BBB-changed'));
  assert.equal(stats.copied, 2);
  assert.equal(stats.downloaded, 1);
});

test('legacy cache copies by body hash first, even if host validators changed', async () => {
  // روی GitHub Pages validator با هر انتشار عوض می‌شود و درخواست شرطی برای
  // فایل ثابت هم 200 با بدنهٔ کامل می‌دهد؛ هش بدنهٔ کش‌شده باید اول سنجیده شود.
  const caches = new FakeCaches();
  await seed(caches, 'ek-v27-legacy', bodies, { validators: true });
  const h = harness(caches, async () => new Response('full body again'));
  const stats = await h.updater.install(manifestFor('ek-v29-new', bodies));
  assert.equal(h.calls.length, 0);
  assert.equal(h.bodyBytes(), 0);
  assert.equal(stats.copied, 3);
  assert.equal(stats.downloaded, 0);
});

test('legacy changed file downloads only itself; unchanged copy by hash', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v27-legacy', bodies, { validators: true });
  const next = { ...bodies, 'src/a.js': 'AAA-new' };
  const h = harness(caches, async () => new Response('AAA-new'));
  const stats = await h.updater.install(manifestFor('ek-v29-new', next));
  assert.equal(h.calls.length, 1);
  assert.match(h.calls[0].url, /src\/a\.js$/);
  assert.equal(h.bodyBytes(), Buffer.byteLength('AAA-new'));
  assert.equal(stats.downloaded, 1);
  assert.equal(stats.copied, 2);
});

test('conditional revalidation remains the fallback when a cached body is unreadable', async () => {
  const caches = new FakeCaches();
  const old = await caches.open('ek-v27-legacy');
  let reads = 0;
  const unreadable = {
    headers: new Headers({ etag: '"etag-a"' }),
    clone() { return this; },
    async arrayBuffer() {
      reads++;
      if (reads === 1) throw new Error('unreadable');
      return new TextEncoder().encode('aaa').buffer;
    }
  };
  await old.put(abs('src/a.js'), unreadable);
  await seed(caches, 'ek-v27-legacy', { 'index.html': bodies['index.html'], 'src/b.js': bodies['src/b.js'] });
  const h = harness(caches, async (url, init) => {
    assert.equal(init.headers.get('if-none-match'), '"etag-a"');
    return new Response(null, { status: 304 });
  });
  const stats = await h.updater.install(manifestFor('ek-v29-new', bodies));
  assert.equal(h.calls.length, 1);
  assert.equal(h.bodyBytes(), 0);
  assert.equal(stats.conditional, 1);
  assert.equal(stats.downloaded, 0);
});

test('legacy cache without validators still copies by body hash with zero requests', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v26-legacy', bodies);
  const h = harness(caches, async url => {
    const rel = new URL(url).pathname.split('/').slice(2).join('/');
    return new Response(bodies[rel]);
  });
  const stats = await h.updater.install(manifestFor('ek-v29-new', bodies));
  assert.equal(h.calls.length, 0);
  assert.equal(stats.downloaded, 0);
  assert.equal(stats.copied, 3);
});

test('network failure keeps old cache, deletes staging, and never skips waiting', async () => {
  const caches = new FakeCaches();
  const old = await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const next = { ...bodies, 'src/b.js': 'changed' };
  const h = harness(caches, async () => { throw new Error('offline'); });
  await assert.rejects(h.updater.install(manifestFor('ek-v29-new', next)), /offline/);
  assert.equal(h.skipped(), 0);
  assert.equal(caches.has('ek-v29-new'), false);
  assert.equal(caches.has('ek-v29-new-staging'), false);
  assert.equal(await (await old.match(abs('src/b.js'))).text(), 'bbb');
  assert.ok(h.events.some(e => e.type === 'EK_UPDATE_FAILED'));
});

test('transient failures retry and then succeed', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const next = { ...bodies, 'src/a.js': 'recovered' };
  let tries = 0;
  const h = harness(caches, async () => {
    tries++;
    if (tries < 3) throw new Error('transient');
    return new Response('recovered');
  });
  const stats = await h.updater.install(manifestFor('ek-v29-new', next));
  assert.equal(tries, 3);
  assert.equal(stats.downloaded, 1);
  assert.equal(h.skipped(), 1);
});

test('wrong downloaded hash fails install and preserves the old version', async () => {
  const caches = new FakeCaches();
  const old = await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const next = { ...bodies, 'src/a.js': 'expected' };
  const h = harness(caches, async () => new Response('tampered'));
  await assert.rejects(h.updater.install(manifestFor('ek-v29-new', next)), /hash mismatch/);
  assert.equal(h.calls.length, 3);
  assert.equal(caches.has('ek-v29-new'), false);
  assert.equal(caches.has('ek-v29-new-staging'), false);
  assert.equal(await (await old.match(abs('src/a.js'))).text(), 'aaa');
  assert.equal(h.skipped(), 0);
});

test('corrupt same-hash old copy is replaced by downloading only that file', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', { ...bodies, 'src/a.js': 'corrupt' }, { manifest: bodies });
  const h = harness(caches, async () => new Response('aaa'));
  const stats = await h.updater.install(manifestFor('ek-v29-new', bodies));
  assert.equal(h.calls.length, 1);
  assert.equal(stats.downloaded, 1);
  assert.equal(stats.copied, 2);
});

test('activate deletes only old ek caches, after a successful install', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  await seed(caches, 'other-app-cache', { 'x.txt': 'keep' });
  const h = harness(caches, async () => { throw new Error('no network'); });
  const manifest = manifestFor('ek-v29-new', bodies);
  await h.updater.install(manifest);
  assert.equal(caches.has('ek-v28-old'), true, 'old cache deleted before activate');
  await h.updater.activate(manifest);
  assert.equal(caches.has('ek-v28-old'), false);
  assert.equal(caches.has('ek-v29-new'), true);
  assert.equal(caches.has('other-app-cache'), true);
});

test('offline fetch serves core and navigation; runtime cannot overwrite core or manifest', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const manifest = manifestFor('ek-v29-new', bodies);
  const installHarness = harness(caches, async () => { throw new Error('no network'); });
  await installHarness.updater.install(manifest);

  let networkCalls = 0;
  const offline = harness(caches, async () => { networkCalls++; return new Response('evil-newer'); });
  const core = await offline.updater.handleFetch(
    { url: abs('src/a.js') + '?v=999', method: 'GET', mode: 'cors' }, manifest);
  assert.equal(await core.text(), 'aaa');
  const storedManifest = await offline.updater.handleFetch(
    { url: abs(SwUpdate.MANIFEST_ENTRY), method: 'GET', mode: 'cors' }, manifest);
  assert.equal(JSON.parse(await storedManifest.text()).cache, 'ek-v29-new');
  assert.equal(networkCalls, 0, 'runtime fetch touched a core file');

  const navigation = await offline.updater.handleFetch(
    { url: abs('some/route'), method: 'GET', mode: 'navigate' }, manifest);
  assert.equal(await navigation.text(), '<html>same</html>');
});

test('download concurrency is limited', async () => {
  const many = {};
  for (let i = 0; i < 8; i++) many['src/f' + i + '.js'] = 'body-' + i;
  const caches = new FakeCaches();
  let active = 0, peak = 0;
  const h = harness(caches, async url => {
    active++; peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 10));
    active--;
    const rel = new URL(url).pathname.split('/').slice(2).join('/');
    return new Response(many[rel]);
  }, { concurrency: 2 });
  await h.updater.install(manifestFor('ek-v29-new', many));
  assert.ok(peak <= 2, 'peak concurrency ' + peak);
  assert.equal(h.calls.length, 8);
});

test('real manifest, version, cache and sw marker are in sync; progress storage untouched', () => {
  const root = path.join(__dirname, '..');
  const version = require('../src/version.js');
  const manifest = require('../src/precache-manifest.js');
  const tool = require('../tools/build-precache-manifest.js');
  assert.deepEqual(version, { app: 'v32', cache: 'ek-v32-conservative-reference-links', backupFormat: 1 });
  assert.deepEqual(manifest, tool.buildManifest());
  assert.equal(manifest.app, version.app);
  assert.equal(manifest.cache, version.cache);
  assert.equal(manifest.backupFormat, 1);
  assert.ok(manifest.files.some(f => f.url === 'src/sw-update.js'));
  assert.ok(!manifest.files.some(f => f.url === 'src/precache-manifest.js'));
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.startsWith(tool.markerFor(manifest)));
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/);
  assert.doesNotMatch(sw, /addAll/);
  const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
  assert.match(main, /EK_UPDATE_DOWNLOADING/);
  assert.match(main, /EK_UPDATE_READY/);
  assert.match(main, /نسخهٔ جدید آماده است؛ پس از پایان جلسه/);
  const updaterSource = fs.readFileSync(path.join(root, 'src/sw-update.js'), 'utf8');
  assert.doesNotMatch(updaterSource, /indexedDB|localStorage/);
});

test('failure while copying staging to a pre-existing incomplete target cleans both', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const target = await caches.open('ek-v29-new');
  await target.put(abs('index.html'), new Response('partial'));
  const realPut = target.put.bind(target);
  target.put = async () => { throw new Error('quota'); };
  const h = harness(caches, async () => { throw new Error('no network'); });
  await assert.rejects(h.updater.install(manifestFor('ek-v29-new', bodies)), /quota/);
  assert.equal(caches.has('ek-v29-new-staging'), false);
  assert.equal(caches.has('ek-v29-new'), false);
  assert.equal(caches.has('ek-v28-old'), true);
  assert.equal(h.skipped(), 0);
  target.put = realPut;
});

test('missing core file self-heals online only when its hash matches the manifest', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const manifest = manifestFor('ek-v29-new', bodies);
  await harness(caches, async () => { throw new Error('no network'); }).updater.install(manifest);
  const fresh = await caches.open('ek-v29-new');
  fresh.map.delete(abs('src/a.js'));
  const online = harness(caches, async () => new Response('aaa'));
  const healed = await online.updater.handleFetch(
    { url: abs('src/a.js'), method: 'GET', mode: 'cors' }, manifest);
  assert.equal(await healed.text(), 'aaa');
  assert.equal(await (await fresh.match(abs('src/a.js'))).text(), 'aaa');
  fresh.map.delete(abs('src/b.js'));
  const evil = harness(caches, async () => new Response('tampered'));
  await evil.updater.handleFetch({ url: abs('src/b.js'), method: 'GET', mode: 'cors' }, manifest);
  assert.equal(await fresh.match(abs('src/b.js')), undefined);
});

test('transient 404 and hanging fetch retry instead of failing the install', async () => {
  const caches = new FakeCaches();
  await seed(caches, 'ek-v28-old', bodies, { manifest: bodies });
  const next = { ...bodies, 'src/a.js': 'after-404' };
  let tries = 0;
  const h = harness(caches, async () => {
    tries++;
    return tries === 1 ? new Response('not yet', { status: 404 }) : new Response('after-404');
  });
  await h.updater.install(manifestFor('ek-v29-new', next));
  assert.equal(tries, 2);

  const caches2 = new FakeCaches();
  await seed(caches2, 'ek-v28-old', bodies, { manifest: bodies });
  let hangs = 0;
  const h2 = harness(caches2, async (url, init) => {
    hangs++;
    if (hangs === 1) {
      return new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')));
      });
    }
    return new Response('after-404');
  }, { timeoutMs: 10 });
  await h2.updater.install(manifestFor('ek-v29-new', next));
  assert.equal(hangs, 2);
});
