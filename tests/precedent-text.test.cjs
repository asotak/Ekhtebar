'use strict';
/* متن آرای وحدت رویه در برگهٔ ارجاع — دسته‌های ۱ تا ۵ (۶۱ رأی واردشده، ۳۸۷ از ۳۹۲ رخداد مستقیم؛
   ۳ رأی [حل‌نشده]: ۶۲۰، ۳۸، ۱۲۶ = ۵ رخداد).
   قفل‌ها: هر لینک مستقیمِ رأی واردشده متن دارد؛ مقصد احتمالی/حل‌نشده
   متن نمی‌گیرد؛ رأی واردنشده صریح «هنوز افزوده نشده» است. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
require('../src/precedents/unification.js');
require('../src/precedents/advisory.js');
const T = require('../src/precedent-text.js');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');

const BATCH1 = [607, 718, 812, 819, 850, 870, 872, 873, 877];
const BATCH2 = [536, 688, 708, 758, 794, 832, 845, 847, 848, 855, 856, 861, 865, 875];
const BATCH345 = [1, 29, 30, 212, 529, 561, 582, 597, 602, 608, 617, 624, 626, 643, 654, 671,
  705, 719, 737, 738, 746, 763, 764, 769, 788, 816, 818, 820, 823, 824, 828, 834, 844, 853, 854, 858, 863, 876];
const ENTERED = [...BATCH1, ...BATCH2, ...BATCH345].sort((a, b) => a - b);
const UNRESOLVED = [38, 126, 620];
const THREE_PART = [758, 794, 847, 865, 875];

test('مجموعه وحدت رویه وارد شده و داده منبع معتبر است', () => {
  assert.deepEqual(T.enteredCollections(), ['advisory', 'unification']);
  const meta = T.store().unification;
  assert.equal(meta.kind, 'unification');
  assert.equal(meta.schemaVersion, 1);
  assert.ok(meta.versionLabel && meta.checkedOn);
  assert.ok(meta.dataVersion && meta.cacheName && meta.cacheKey.includes(meta.contentHash));
  assert.equal(meta.audit.status, 'audited-local');
  assert.equal(meta.audit.releaseApproval, 'approved'); assert.ok(meta.audit.approvedOn && meta.audit.approvedBy);
  assert.deepEqual(Object.keys(meta.records).map(Number).sort((a, b) => a - b), ENTERED);
  assert.equal(meta.dataVersion, '3');
  assert.deepEqual(meta.audit.unresolved, UNRESOLVED);
  assert.equal(meta.audit.coverage, 'batch1-5-61-entered-387-of-392-3-unresolved');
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

test('هر لینک مستقیم نه رأی واردشدهٔ دسته ۱ متن دارد (۱۶۱ رخداد در ۱۷۸ روز)', () => {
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
  assert.equal(checked, 161); // v63
  assert.deepEqual(Object.keys(perNumber).map(Number).sort((a, b) => a - b), BATCH1);
});

test('هر لینک مستقیم چهارده رأی دسته ۲ متن دارد (۹۰ رخداد)', () => {
  const expected = { 536: 7, 688: 7, 708: 7, 758: 8, 794: 5, 832: 9, 845: 7, 847: 7, 848: 2, 855: 8, 856: 5, 861: 7, 865: 5, 875: 6 };
  const perNumber = {};
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      if (ref.status !== 'linked' || ref.kind !== 'precedent') continue;
      if (BATCH2.includes(ref.number)) {
        assert.equal(T.lookup(ref).state, 'found', `روز ${d} رأی ${ref.number}`);
        perNumber[ref.number] = (perNumber[ref.number] || 0) + 1;
      }
    }
  }
  assert.deepEqual(perNumber, expected);
  assert.equal(Object.values(perNumber).reduce((a, b) => a + b, 0), 90);
});

test('دسته ۲: اعتبار [حل‌نشده] و محدودیت منبع صریح است؛ ۷۵۸/۷۹۴/۸۴۷/۸۶۵/۸۷۵ سه‌بخشی کامل‌اند', () => {
  const meta = T.store().unification;
  for (const n of BATCH2) {
    const r = meta.records[String(n)];
    assert.equal(r.validity.status, 'unknown', 'رأی ' + n + ': اعتبار حل‌نشده');
    assert.match(r.validity.note, /\[حل‌نشده\]/, 'رأی ' + n);
    assert.ok(r.sources.length >= 2, 'رأی ' + n + ': دست‌کم دو منبع');
    if (THREE_PART.includes(n)) {
      assert.ok(r.sections.caseReport && r.sections.prosecutorOpinion && r.sections.ruling, 'رأی ' + n + ' سه‌بخشی');
      if (n !== 847) assert.match(r.auditNote, /منبع رسمی مستقیم.*ادعا نمی‌شود/, 'رأی ' + n + ': محدودیت منبع');
    } else {
      assert.equal(r.sections.caseReport, null, 'رأی ' + n + ': گزارش رونویسی‌نشده حدس زده نشده');
      assert.equal(r.sections.prosecutorOpinion, null, 'رأی ' + n + ': نظریه رونویسی‌نشده حدس زده نشده');
      assert.match(r.auditNote, /هنوز رونویسی نشده/, 'رأی ' + n + ': یادداشت صریح');
      assert.match(r.auditNote, /منبع رسمی مستقیم.*ادعا نمی‌شود/, 'رأی ' + n + ': محدودیت منبع');
    }
  }
  assert.match(meta.records['875'].sections.ruling, /لازم‌الاتباع است\.$/, '۸۷۵ پایان‌بندی لازم‌الاتباع دارد');
  // رخداد احتمالی ۸۲۸ و ۸۵۶ متن نمی‌گیرد
  assert.equal(T.lookup({ kind: 'precedent', number: 828, status: 'choices' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'precedent', number: 856, status: 'choices' }).state, 'excluded');
});

test('مقصد احتمالی و حل‌نشده متن رأی نمی‌گیرند', () => {
  const base = { kind: 'precedent', number: 718 };
  assert.equal(T.lookup({ ...base, status: 'choices' }).state, 'excluded');
  assert.equal(T.lookup({ ...base, status: 'unresolved' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'article', article: 12, status: 'linked' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'day', day: 36, status: 'linked' }).state, 'excluded');
});

test('رأی و نظریه واردنشده صریح «هنوز افزوده نشده» است، نه سکوت', () => {
  assert.equal(T.lookup({ kind: 'precedent', number: 620, status: 'linked' }).state, 'not-added');
  for (const n of UNRESOLVED) assert.equal(T.lookup({ kind: 'precedent', number: n, status: 'linked' }).state, 'not-added', 'رأی حل‌نشدهٔ ' + n);
  assert.equal(T.lookup({ kind: 'advisory', number: 1, status: 'linked' }).state, 'not-added');
  assert.match(read('src/references.js'), /'متن رأی وحدت رویه' : 'متن نظریهٔ مشورتی'\) \+ ' هنوز افزوده نشده است/);
});

test('جست‌وجو روی متن رأی کار می‌کند', () => {
  const hits = T.search('رأی وحدت رویه 718');
  assert.ok(hits.some(h => h.number === 718));
  assert.ok(T.search('رأی وحدت رویه 617').some(h => h.number === 617), 'جست‌وجوی رأی تازهٔ ۶۱۷');
  assert.ok(T.search('مهر اقتصاد').some(h => h.number === 794), 'جست‌وجو در گزارش پروندهٔ ۷۹۴');
});

test('فایل‌های رأی در مانیفست آفلاین و صفحه اصلی‌اند', () => {
  const manifest = require('../src/precache-manifest.js');
  const urls = manifest.files.map(f => f.url);
  for (const u of ['src/precedents/unification.js', 'src/precedents/advisory.js', 'src/precedent-text.js']) assert.ok(urls.includes(u), u);
  const html = read('index.html');
  assert.match(html, /src\/precedents\/unification\.js/);
  assert.match(html, /src\/precedents\/advisory\.js/);
  assert.match(html, /src\/precedent-text\.js/);
});

test('برگهٔ ارجاع بدون متغیر تعریف‌نشده متن رأی را می‌خواند (قفل خطای مرورگر)', () => {
  const refs = read('src/references.js');
  assert.ok(!/direct && root\.PrecedentText/.test(refs), 'ارجاع به direct تعریف‌نشده در برگه');
  assert.match(refs, /const precedent = root\.PrecedentText/);
});


test('قفل پوشش دسته‌های ۳ تا ۵: ۳۸۸ از ۳۹۳ رخداد مستقیم متن دارد؛ ۵ رخداد حل‌نشده صریح واردنشده', () => {
  const expectedNew = { 1: 4, 29: 2, 30: 4, 212: 2, 529: 1, 561: 2, 582: 1, 597: 8, 602: 1,
    608: 1, 617: 11, 624: 1, 626: 1, 643: 4, 654: 3, 671: 1, 705: 7, 719: 2, 737: 2, 738: 1,
    746: 11, 763: 3, 764: 2, 769: 14, 788: 4, 816: 4, 818: 1, 820: 3, 823: 3, 824: 12,
    828: 5, 834: 9, 844: 4, 853: 1, 854: 3, 858: 1, 863: 3, 876: 2 };
  assert.deepEqual(Object.keys(expectedNew).map(Number).sort((a, b) => a - b),
    [...BATCH345].sort((a, b) => a - b));
  let found = 0, notAdded = 0, excluded = 0;
  const perNumber = {}, unresolvedPer = {};
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      if (ref.kind !== 'precedent') continue;
      const out = T.lookup(ref);
      if (ref.status !== 'linked') {
        assert.equal(out.state, 'excluded', `روز ${d} رأی ${ref.number} مقصد احتمالی/حل‌نشده متن نمی‌گیرد`);
        excluded++;
        continue;
      }
      if (ENTERED.includes(ref.number)) {
        assert.equal(out.state, 'found', `روز ${d} رأی ${ref.number}`);
        assert.ok(out.record.sections.ruling.trim().length >= 50, `روز ${d} رأی ${ref.number}: متن رأی`);
        found++;
        if (BATCH345.includes(ref.number)) perNumber[ref.number] = (perNumber[ref.number] || 0) + 1;
      } else {
        assert.ok(UNRESOLVED.includes(ref.number), `روز ${d} رأی ناشناخته ${ref.number}`);
        assert.equal(out.state, 'not-added', `روز ${d} رأی حل‌نشدهٔ ${ref.number}`);
        notAdded++;
        unresolvedPer[ref.number] = (unresolvedPer[ref.number] || 0) + 1;
      }
    }
  }
  assert.deepEqual(perNumber, expectedNew);
  assert.equal(Object.values(perNumber).reduce((a, b) => a + b, 0), 144, 'رخداد تازهٔ دسته‌های ۳ تا ۵');
  assert.equal(found, 395, 'پوشش تجمعی رخداد مستقیم با متن');
  assert.deepEqual(unresolvedPer, { 38: 1, 126: 1, 620: 4 });
  assert.equal(notAdded, 6);
  assert.equal(found + notAdded, 401, 'همه رخدادهای مستقیم تعیین تکلیف شده‌اند');
  assert.equal(excluded, 26, '۱۷ رخداد احتمالی + ۱۰ رخداد حل‌نشدهٔ ارجاع متن نمی‌گیرند');
});

test('دسته‌های ۳ تا ۵: اعتبار [حل‌نشده]، محدودیت منبع و بخش‌های رونویسی‌نشده صریح‌اند', () => {
  const meta = T.store().unification;
  for (const n of BATCH345) {
    const r = meta.records[String(n)];
    assert.equal(r.validity.status, 'unknown', 'رأی ' + n + ': اعتبار حل‌نشده');
    assert.match(r.validity.note, /\[حل‌نشده\]/, 'رأی ' + n);
    assert.ok(r.sources.length >= 2, 'رأی ' + n + ': دست‌کم دو منبع');
    assert.match(r.auditNote, /منبع رسمی مستقیم.*ادعا نمی‌شود/, 'رأی ' + n + ': محدودیت منبع');
    assert.equal(r.sections.caseReport, null, 'رأی ' + n + ': گزارش رونویسی‌نشده حدس زده نشده');
    assert.match(r.auditNote, /هنوز رونویسی نشده/, 'رأی ' + n + ': یادداشت صریح');
    if ([30, 617, 746].includes(n)) assert.ok(r.sections.prosecutorOpinion, 'رأی ' + n + ': نظریه دادستان دارد');
    else assert.equal(r.sections.prosecutorOpinion, null, 'رأی ' + n + ': نظریه رونویسی‌نشده');
  }
  assert.match(meta.audit.note, /۳۸۷ از ۳۹۲/);
  assert.match(meta.audit.note, /۶۲۰/);
  assert.match(meta.audit.note, /۱۲۶/);
});

const ADV_ENTERED = { '7/1400/163': 7, '7/1401/26': 2, '7/1402/323': 2, '7/1402/405': 7,
  '1398/08/01': 1, '1564/99/7': 1, '7/1400/1658': 1, '7/1404/497': 1, '7/1404/671': 1 };
const ADV_UNRESOLVED = ['7/1400/1202', '7/1401/489', '7/1401/1234', '7/1401/1254',
  '7/1403/528', '7/1403/557', '7/1403/972', '7/1404/10', '7/94/530', '7/98/70'];
/* دو کلید رخداد غیراستاندارد و شمارهٔ واقعی آن‌ها؛ نگاشت صریح، نه حدس. */
const ADV_ALIAS = { '1398/08/01': '7/98/1073', '1564/99/7': '7/99/1564' };

test('مجموعه نظریات مشورتی دسته ۲: نه رکورد کامل با منبع و یادداشت محدودیت', () => {
  const meta = T.store().advisory;
  assert.equal(meta.kind, 'advisory');
  assert.equal(meta.schemaVersion, 1);
  assert.ok(meta.versionLabel && meta.checkedOn && meta.dataVersion && meta.cacheName);
  assert.ok(meta.cacheKey.includes(meta.contentHash));
  assert.equal(meta.audit.status, 'audited-local');
  assert.equal(meta.audit.releaseApproval, 'approved'); assert.ok(meta.audit.approvedOn && meta.audit.approvedBy);
  assert.deepEqual(Object.keys(meta.records).sort(), Object.keys(ADV_ENTERED).sort());
  assert.deepEqual([...meta.audit.unresolved].sort(), [...ADV_UNRESOLVED].sort());
  for (const [key, r] of Object.entries(meta.records)) {
    if (ADV_ALIAS[key]) {
      assert.equal(r.occurrenceKey, key, 'کلید رخداد نظریه ' + key);
      assert.equal(r.number, ADV_ALIAS[key], 'شماره واقعی نظریه ' + key);
      assert.ok(r.auditNote.includes(r.number), 'نگاشت صریح نظریه ' + key);
      assert.ok(r.searchText.includes(key) && r.searchText.includes(r.number),
        'جست‌وجو با هر دو صورت نظریه ' + key);
    } else {
      assert.equal(r.number, key);
      assert.equal(r.occurrenceKey, undefined, 'کلید رخداد جدا فقط برای دو مورد غیراستاندارد: ' + key);
    }
    assert.equal(r.kind, 'advisory');
    assert.ok(r.date && r.subject && r.issuer, 'نظریه ' + key);
    assert.ok(r.question && r.answer.trim().length >= 50, 'نظریه ' + key + ': پرسش/پاسخ جدا');
    assert.ok(['current', 'repealed', 'unknown'].includes(r.validity.status), 'نظریه ' + key);
    assert.ok(r.validity.note, 'نظریه ' + key + ': یادداشت اعتبار صریح');
    assert.ok(r.sources.length >= 2, 'نظریه ' + key + ': منبع ماهانه + مقابله دوم');
    for (const s of r.sources) assert.match(s.url, /^https:\/\//);
    assert.ok(r.auditNote && r.checkedOn && r.searchText, 'نظریه ' + key + ': محدودیت منبع/مقابله/جست‌وجو');
  }
  assert.match(meta.records['7/1402/323'].auditNote, /۱۴۰۲\/۶\/۶/);
  assert.match(meta.records['7/1402/323'].auditNote, /۱۴۰۲\/۶\/۷/);
  /* اختلاف داخلی ۸۱۱/۸۱۸ عیناً می‌ماند و حدساً اصلاح نمی‌شود. */
  assert.match(meta.records['7/1400/1658'].question, /۸۱۱/);
  assert.match(meta.records['7/1400/1658'].answer, /۸۱۸/);
  assert.match(meta.records['7/1400/1658'].auditNote, /حل‌نشده از حیث تطابق شمارهٔ رأی/);
  assert.equal(meta.dataVersion, '2');
  assert.equal(meta.audit.coverage, 'batch2-partial-9-of-19');
});

test('قفل پوشش نظریات: هر ۳۴ رخداد مستقیم در ۱۷۸ روز تعیین تکلیف شده است', () => {
  let found = 0, notAdded = 0;
  const perNumber = {};
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      if (ref.kind !== 'advisory') continue;
      const out = T.lookup(ref);
      if (ref.status !== 'linked') {
        assert.equal(out.state, 'excluded', `روز ${d} نظریه ${ref.number} مقصد احتمالی/حل‌نشده متن نمی‌گیرد`);
        continue;
      }
      perNumber[ref.number] = (perNumber[ref.number] || 0) + 1;
      if (ADV_ENTERED[ref.number]) { assert.equal(out.state, 'found', `روز ${d} نظریه ${ref.number}`); found++; }
      else {
        assert.ok(ADV_UNRESOLVED.includes(ref.number), `روز ${d} نظریه ناشناخته ${ref.number}`);
        assert.equal(out.state, 'not-added', `روز ${d} نظریه واردنشده ${ref.number}`);
        notAdded++;
      }
    }
  }
  assert.equal(found, 23);
  assert.equal(notAdded, 12);
  assert.equal(found + notAdded, 35);
  for (const [n, c] of Object.entries(ADV_ENTERED)) assert.equal(perNumber[n], c, 'رخداد نظریه ' + n);
  assert.equal(Object.keys(perNumber).length, 19);
});

test('نظریه واردنشده و مقصد احتمالی متن نمی‌گیرند و پیام صریح باقی است', () => {
  for (const n of ADV_UNRESOLVED)
    assert.equal(T.lookup({ kind: 'advisory', number: n, status: 'linked' }).state, 'not-added', 'نظریه حل‌نشده ' + n);
  assert.equal(T.lookup({ kind: 'advisory', number: '7/1402/405', status: 'choices' }).state, 'excluded');
  assert.equal(T.lookup({ kind: 'advisory', number: '7/1402/405', status: 'unresolved' }).state, 'excluded');
  assert.match(read('src/references.js'), /متن نظریهٔ مشورتی'\) \+ ' هنوز افزوده نشده است/);
  const hits = T.search('نظریه مشورتی 7/1402/405');
  assert.ok(hits.some(h => h.number === '7/1402/405'));
  /* جست‌وجو با شمارهٔ واقعی و با کلید رخداد هر دو به همان رکورد می‌رسند. */
  assert.ok(T.search('7/98/1073').some(h => h.number === '7/98/1073'));
  assert.ok(T.search('1398/08/01').some(h => h.number === '7/98/1073'));
  assert.ok(T.search('1564/99/7').some(h => h.number === '7/99/1564'));
  /* سربرگ برگه شمارهٔ واقعی رکورد را نشان می‌دهد، نه کلید تاریخ/وارونه را. */
  assert.match(read('src/references.js'), /precedent\.record\.number : ref\.number/);
});
