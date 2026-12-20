'use strict';
/* متن آرای وحدت رویه در برگهٔ ارجاع — دسته ۰ و ۱ (۱۴ رأی پرتکرار).
   قفل‌ها: هر لینک مستقیمِ رأی واردشده متن دارد؛ مقصد احتمالی/حل‌نشده
   متن نمی‌گیرد؛ رأی واردنشده صریح «هنوز افزوده نشده» است. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
require('../src/precedents/unification.js');
const T = require('../src/precedent-text.js');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');

const BATCH1 = [607, 718, 812, 819, 850, 870, 872, 873, 877];
const UNRESOLVED = [617, 746, 769, 824, 834];

test('مجموعه وحدت رویه وارد شده و داده منبع معتبر است', () => {
  assert.deepEqual(T.enteredCollections(), ['unification']);
  const meta = T.store().unification;
  assert.equal(meta.kind, 'unification');
  assert.equal(meta.schemaVersion, 1);
  assert.ok(meta.versionLabel && meta.checkedOn);
  assert.ok(meta.dataVersion && meta.cacheName && meta.cacheKey.includes(meta.contentHash));
  assert.equal(meta.audit.status, 'audited-local');
  assert.equal(meta.audit.releaseApproval, 'pending-user');
  assert.deepEqual(Object.keys(meta.records).map(Number).sort((a, b) => a - b), BATCH1);
  for (const [key, r] of Object.entries(meta.records)) {
    assert.equal(String(r.number), key);
    assert.equal(r.kind, 'unification');
    assert.ok(r.date && r.subject && r.issuer, 'رأی ' + key);
    assert.ok(['current', 'repealed', 'unknown'].includes(r.validity.status), 'رأی ' + key);
    assert.ok(r.validity.note, 'رأی ' + key + ': یادداشت اعتبار');
    assert.ok(r.sources.length >= 2, 'رأی ' + key + ': منبع رسمی + مقابله');
    for (const s of r.sources) assert.match(s.url, /^https:\/\//);
    assert.ok(r.sections.ruling.trim().length >= 50, 'رأی ' + key + ': متن رأی هیأت عمومی');
    assert.ok('caseReport' in r.sections && 'prosecutorOpinion' in r.sections, 'رأی ' + key + ': بخش‌ها جدا');
    assert.ok(r.searchText, 'رأی ' + key + ': جست‌وجوپذیر');
  }
});

test('هر لینک مستقیم نه رأی واردشدهٔ دسته ۱ متن دارد (۱۵۲ رخداد در ۱۷۸ روز)', () => {
  let checked = 0;
  const perNumber = {};
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      if (ref.status !== 'linked' || ref.kind !== 'precedent' || !BATCH1.includes(ref.number)) continue;
      const out = T.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} رأی ${ref.number}`);
      checked++;
      perNumber[ref.number] = (perNumber[ref.number] || 0) + 1;
    }
  }
  assert.equal(checked, 152);
  assert.deepEqual(Object.keys(perNumber).map(Number).sort((a, b) => a - b), BATCH1);
});

test('مقصد احتمالی و حل‌نشده متن رأی نمی‌گیرند', () => {
  const base = { kind: 'precedent', number: 718 };
  assert.equal(T.lookup({ ...base, status: 'choices' }).state, 'excluded');
  assert.equal(T.lookup({ ...base, status: 'unresolved' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'article', article: 12, status: 'linked' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'day', day: 36, status: 'linked' }).state, 'excluded');
});

test('رأی و نظریه واردنشده صریح «هنوز افزوده نشده» است، نه سکوت', () => {
  assert.equal(T.lookup({ kind: 'precedent', number: 30, status: 'linked' }).state, 'not-added');
  for (const n of UNRESOLVED) assert.equal(T.lookup({ kind: 'precedent', number: n, status: 'linked' }).state, 'not-added', 'رأی حل‌نشدهٔ ' + n);
  assert.equal(T.lookup({ kind: 'advisory', number: 1, status: 'linked' }).state, 'not-added');
  assert.match(read('src/references.js'), /هنوز افزوده نشده است/);
});

test('جست‌وجو روی متن رأی کار می‌کند', () => {
  const hits = T.search('رأی وحدت رویه 718');
  assert.ok(hits.some(h => h.number === 718));
});

test('فایل‌های رأی در مانیفست آفلاین و صفحه اصلی‌اند', () => {
  const manifest = require('../src/precache-manifest.js');
  const urls = manifest.files.map(f => f.url);
  for (const u of ['src/precedents/unification.js', 'src/precedent-text.js']) assert.ok(urls.includes(u), u);
  const html = read('index.html');
  assert.match(html, /src\/precedents\/unification\.js/);
  assert.match(html, /src\/precedent-text\.js/);
});

test('برگهٔ ارجاع بدون متغیر تعریف‌نشده متن رأی را می‌خواند (قفل خطای مرورگر)', () => {
  const refs = read('src/references.js');
  assert.ok(!/direct && root\.PrecedentText/.test(refs), 'ارجاع به direct تعریف‌نشده در برگه');
  assert.match(refs, /const precedent = root\.PrecedentText/);
});
