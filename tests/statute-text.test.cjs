'use strict';
/* متن قانون در برگهٔ ارجاع — مرحله صفر و یک (شوراها + حمایت خانواده).
   قفل‌ها: هر لینک مستقیمِ قانون واردشده متن دارد؛ مقصد احتمالی با هشدار
   صریح متن می‌گیرد؛ حل‌نشده و رأی/نظریه متن نمی‌گیرد؛ قانون واردنشده
   صریح «هنوز افزوده نشده» است. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
require('../src/statutes/acp.js');
require('../src/statutes/bar-ayinname.js');
require('../src/statutes/bar-vokala.js');
require('../src/statutes/civil.js');
require('../src/statutes/comm.js');
require('../src/statutes/cpp.js');
require('../src/statutes/eslahi-tejarat.js');
require('../src/statutes/family.js');
require('../src/statutes/hesbi.js');
require('../src/statutes/pen.js');
require('../src/statutes/sabt.js');
require('../src/statutes/shora.js');
require('../src/statutes/tazirat.js');
require('../src/statutes/sodoor-chek.js');
require('../src/statutes/elzam-sabt.js');
require('../src/statutes/bar-keyfiyat.js');
require('../src/statutes/isar.js');
require('../src/statutes/civil-liability.js');
require('../src/statutes/elzam-ayinname-3.js');
require('../src/statutes/barname-sheshom.js');
require('../src/statutes/afraz.js');
require('../src/statutes/ejra.js');
require('../src/statutes/elzam-ayinname-10.js');
require('../src/statutes/bazar.js');
require('../src/statutes/former-family.js');
require('../src/statutes/malekiyat-sanati.js');
require('../src/statutes/mahkumiyat.js');
require('../src/statutes/bar-esteghlal.js');
require('../src/statutes/tasfiye.js');
require('../src/statutes/kahesh.js');
require('../src/statutes/tashdid.js');
require('../src/statutes/ghachagh.js');
require('../src/statutes/dafatir.js');
require('../src/statutes/ejra-ayinname.js');
require('../src/statutes/barname-haftom.js');
require('../src/statutes/tejarat-electronic.js');
require('../src/statutes/afraz-ayinname.js');
require('../src/statutes/bar-sandoogh.js');
require('../src/statutes/barname-panjom.js');
require('../src/statutes/dalalan.js');
require('../src/statutes/davari.js');
require('../src/statutes/elzam-ayinname-tab10.js');
require('../src/statutes/elzam-ayinname-tab3.js');
require('../src/statutes/elzam-ayinname-tab8.js');
require('../src/statutes/enteghal-mal-gheyr.js');
require('../src/statutes/eshtebahat-sabti.js');
require('../src/statutes/hadnegar.js');
require('../src/statutes/javani-jamiat.js');
require('../src/statutes/maliat.js');
require('../src/statutes/masraf.js');
require('../src/statutes/mokhadder.js');
require('../src/statutes/owghaf.js');
require('../src/statutes/pishforosh.js');
require('../src/statutes/poolshooyi.js');
require('../src/statutes/rafe-mavane.js');
require('../src/statutes/rayane.js');
require('../src/statutes/rent-1356.js');
require('../src/statutes/rent-1376.js');
require('../src/statutes/sabt-sherkat.js');
require('../src/statutes/samandehi-maskan.js');
require('../src/statutes/taavoni.js');
require('../src/statutes/taeen-taklif.js');
require('../src/statutes/tashil.js');
require('../src/statutes/tosee-abzar.js');
require('../src/statutes/zabitan-ayinname.js');
require('../src/statutes/zamin-shahri.js');
const S = require('../src/statute-text.js');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');

test('دو قانون نمونه وارد شده‌اند و داده منبع معتبر است', () => {
  assert.deepEqual(S.enteredLaws(), ['acp', 'afraz', 'afraz-ayinname', 'bar-ayinname', 'bar-esteghlal', 'bar-keyfiyat', 'bar-sandoogh', 'bar-vokala', 'barname-haftom', 'barname-panjom', 'barname-sheshom', 'bazar', 'civil', 'civil-liability', 'comm', 'cpp', 'dafatir', 'dalalan', 'davari', 'ejra', 'ejra-ayinname', 'elzam-ayinname-10', 'elzam-ayinname-3', 'elzam-ayinname-tab10', 'elzam-ayinname-tab3', 'elzam-ayinname-tab8', 'elzam-sabt', 'enteghal-mal-gheyr', 'eshtebahat-sabti', 'eslahi-tejarat', 'family', 'former-family', 'ghachagh', 'hadnegar', 'hesbi', 'isar', 'javani-jamiat', 'kahesh', 'mahkumiyat', 'malekiyat-sanati', 'maliat', 'masraf', 'mokhadder', 'owghaf', 'pen', 'pishforosh', 'poolshooyi', 'rafe-mavane', 'rayane', 'rent-1356', 'rent-1376', 'sabt', 'sabt-sherkat', 'samandehi-maskan', 'shora', 'sodoor-chek', 'taavoni', 'taeen-taklif', 'tasfiye', 'tashdid', 'tashil', 'tazirat', 'tejarat-electronic', 'tosee-abzar', 'zabitan-ayinname', 'zamin-shahri']);
  for (const law of S.enteredLaws()) {
    const meta = S.store()[law];
    assert.ok(meta.versionLabel && meta.checkedOn, law);
    assert.ok(meta.sources.length >= 2, law + ': منبع رسمی + مقابله');
    assert.equal(meta.schemaVersion, 2);
    assert.ok(meta.dataVersion && meta.cacheName && meta.cacheKey.includes(meta.contentHash), law);
    for (const k of ['enactedOn', 'amendedOn', 'repealedOn', 'lastConsolidatedOn']) assert.ok(k in meta.validity, law + ' ' + k);
    assert.equal(meta.audit.status, 'audited-local', law + ': ممیزی مستقل');
    assert.equal(meta.audit.releaseApproval, 'approved', law + ': تأیید انتشار ثبت شده است'); assert.ok(meta.audit.approvedOn && meta.audit.approvedBy, law + ': تاریخ/تأییدکننده');
    for (const [key, a] of Object.entries(meta.articles)) {
      assert.equal(String(a.article), key);
      assert.ok(a.currentText.trim().length > 10, law + ' مادهٔ ' + key);
      assert.ok(['current', 'amended', 'repealed'].includes(a.validity.status), law + ' مادهٔ ' + key);
      for (const k of ['enactedOn', 'amendedOn', 'repealedOn', 'lastConsolidatedOn']) assert.ok(k in a.validity, law + ' ' + key + ' ' + k);
      assert.equal(a.versions.filter(v => v.status === 'current').length, 1);
      assert.ok(a.searchText && a.segments.length, law + ' ' + key + ': جست‌وجوپذیر');
    }
  }
  assert.equal(Object.keys(S.store()['bar-ayinname'].articles).length, 164);
  assert.equal(S.store()['bar-ayinname'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['bar-ayinname'].audit.complete, true);
  assert.equal(Object.keys(S.store().acp.articles).length, 494);
  assert.equal(S.store().acp.audit.coverage, 'complete-linked-articles');
  assert.equal(S.store().acp.audit.complete, true);
  assert.equal(Object.keys(S.store().civil.articles).length, 1183);
  assert.equal(S.store().civil.audit.coverage, 'complete-linked-and-range-articles');
  assert.equal(S.store().civil.audit.complete, true);
  assert.equal(Object.keys(S.store().cpp.articles).length, 699);
  assert.equal(S.store().cpp.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().cpp.audit.complete, true);
  assert.equal(Object.keys(S.store().comm.articles).length, 600);
  assert.equal(S.store().comm.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().comm.audit.complete, true);
  assert.equal(Object.keys(S.store()['eslahi-tejarat'].articles).length, 300);
  assert.equal(S.store()['eslahi-tejarat'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['eslahi-tejarat'].audit.complete, true);
  assert.equal(Object.keys(S.store().hesbi.articles).length, 378);
  assert.equal(S.store().hesbi.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().hesbi.audit.complete, true);
  assert.equal(Object.keys(S.store().pen.articles).length, 728);
  assert.equal(S.store().pen.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().pen.audit.complete, true);
  assert.equal(Object.keys(S.store().sabt.articles).length, 157);
  assert.equal(S.store().sabt.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().sabt.audit.complete, true);
  assert.equal(Object.keys(S.store().tazirat.articles).length, 231);
  assert.equal(S.store().tazirat.audit.coverage, 'complete-law-articles');
  assert.equal(S.store().tazirat.audit.complete, true);
  assert.equal(Object.keys(S.store().shora.articles).length, 16);
  assert.equal(Object.keys(S.store().family.articles).length, 32);
  assert.equal(S.store()['bar-keyfiyat'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['bar-keyfiyat'].audit.complete, true);
  assert.equal(S.store()['elzam-sabt'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['elzam-sabt'].audit.complete, true);
  assert.equal(Object.keys(S.store()['sodoor-chek'].articles).length, 25);
  assert.equal(S.store()['sodoor-chek'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['sodoor-chek'].audit.complete, true);
});

test('هر لینک مستقیم شوراها و حمایت خانواده متن ماده دارد (پوشش کامل ۱۷۸ روز)', () => {
  let checked = { shora: 0, family: 0 };
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || !checked.hasOwnProperty(law)) continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text} (${law})`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, { shora: 148, family: 114 }); // v63
});

test('مقصد احتمالی با هشدار متن می‌گیرد؛ حل‌نشده، رأی و نظریه نمی‌گیرند', () => {
  const base = { kind: 'article', article: 12, list: [12], law: 'shora', target: { law: 'shora', day: 36 } };
  const probable = S.lookup({ ...base, status: 'choices', reason: 'conservative-unverified-law' });
  assert.equal(probable.state, 'found');
  assert.equal(probable.probable, true);
  assert.equal(S.lookup({ ...base, status: 'choices', reason: 'range-spans-days' }).probable, true);
  assert.equal(S.lookup({ ...base, status: 'unresolved' }).state, 'excluded');
  assert.equal(S.lookup({ kind: 'precedent', number: 30, status: 'linked' }).state, 'excluded');
  assert.equal(S.lookup({ kind: 'advisory', number: 1, status: 'linked' }).state, 'excluded');
  assert.equal(S.lookup({ kind: 'day', day: 36, status: 'linked' }).state, 'excluded');
  const direct = S.lookup({ ...base, status: 'linked' });
  assert.equal(direct.state, 'found');
  assert.equal(direct.probable, false);
  const refs = read('src/references.js');
  assert.match(refs, /مقصد احتمالی است و قطعی نیست؛ متن ماده قطعی است، نسبت دادنش به این ارجاع احتمالی است/);
});

test('نمونهٔ روز ۱: بازهٔ مستقیم ۹۷۶ تا ۹۹۱ هر ۱۶ ماده را نشان می‌دهد', () => {
  const md = read('content-src/days/day-001.md');
  const ref = P.analyzeMarkdown(md, 1, index).refs
    .find(r => r.kind === 'article' && r.article === 976 && r.to === 991 && r.status === 'linked');
  assert.ok(ref, 'ارجاع بازهٔ ۹۷۶ تا ۹۹۱ روز ۱ پیدا نشد');
  const target = ref.target;
  const out = S.lookup({ ...ref, target });
  assert.equal(out.state, 'found');
  assert.equal(out.probable, false); // v63: سرتیتر مرجع بازه را مستقیم کرده است
  assert.equal(out.articles.length, 16);
  assert.deepEqual(out.articles.map(a => a.article),
    [976, 977, 978, 979, 980, 981, 982, 983, 984, 985, 986, 987, 988, 989, 990, 991]);
  assert.deepEqual(out.missing, []);
});

test('قانون واردنشده صریح «هنوز افزوده نشده» است، نه سکوت', () => {
  const out = S.lookup({ kind: 'article', article: 1336, list: [1336], law: 'civil', status: 'linked', target: { law: 'civil', day: 1 } });
  assert.equal(out.state, 'not-added');
  assert.deepEqual(out.missing, [1336]);
  assert.match(read('src/references.js'), /متن قانون هنوز افزوده نشده است/);
});

test('بازه و فهرست چندماده‌ای همهٔ مواد را می‌آورد', () => {
  const range = S.lookup({ kind: 'article', article: 24, to: 34, list: [24], law: 'family', status: 'linked', target: { law: 'family' } });
  assert.equal(range.state, 'found');
  assert.equal(range.articles.length, 11);
  assert.deepEqual(range.missing, []);
  const list = S.lookup({ kind: 'article', article: 4, list: [4, 12, 14, 36, 41], law: 'shora', status: 'linked', target: { law: 'shora' } });
  assert.deepEqual(list.articles.map(a => a.article), [4, 12, 14, 36, 41]);
});

test('نصاب تازهٔ دادگاه صلح بدون متن رسمی بخشنامه جایگزین متن ماده نشده است [حل‌نشده]', () => {
  const a12 = S.store().shora.articles['12'];
  assert.match(a12.currentText, /یک میلیارد/);
  assert.match(a12.adjustment, /سه میلیارد و پانصد میلیون ریال/);
  assert.match(a12.adjustment, /\[حل‌نشده\]/);
});

test('فایل هر قانون جدا، در index و precache آفلاین است', () => {
  const html = read('index.html');
  for (const f of ['src/statutes/acp.js', 'src/statutes/bar-ayinname.js', 'src/statutes/civil.js', 'src/statutes/comm.js', 'src/statutes/cpp.js', 'src/statutes/eslahi-tejarat.js', 'src/statutes/family.js', 'src/statutes/hesbi.js', 'src/statutes/pen.js', 'src/statutes/sabt.js', 'src/statutes/shora.js', 'src/statutes/tazirat.js', 'src/statutes/bar-vokala.js', 'src/statutes/sodoor-chek.js', 'src/statutes/elzam-sabt.js', 'src/statutes/bar-keyfiyat.js', 'src/statute-text.js', 'src/statutes/afraz.js', 'src/statutes/barname-sheshom.js', 'src/statutes/bazar.js', 'src/statutes/civil-liability.js', 'src/statutes/ejra.js', 'src/statutes/elzam-ayinname-10.js', 'src/statutes/elzam-ayinname-3.js', 'src/statutes/former-family.js', 'src/statutes/isar.js', 'src/statutes/malekiyat-sanati.js']) {
    assert.ok(html.includes(f), f + ' در index نیست');
  }
  const manifest = require('../src/precache-manifest.js');
  const urls = manifest.files.map(f => f.url);
  for (const f of ['src/statutes/acp.js', 'src/statutes/bar-ayinname.js', 'src/statutes/civil.js', 'src/statutes/comm.js', 'src/statutes/cpp.js', 'src/statutes/eslahi-tejarat.js', 'src/statutes/family.js', 'src/statutes/hesbi.js', 'src/statutes/pen.js', 'src/statutes/sabt.js', 'src/statutes/shora.js', 'src/statutes/tazirat.js', 'src/statutes/bar-vokala.js', 'src/statutes/sodoor-chek.js', 'src/statutes/elzam-sabt.js', 'src/statutes/bar-keyfiyat.js', 'src/statute-text.js', 'src/statutes/afraz.js', 'src/statutes/barname-sheshom.js', 'src/statutes/bazar.js', 'src/statutes/civil-liability.js', 'src/statutes/ejra.js', 'src/statutes/elzam-ayinname-10.js', 'src/statutes/elzam-ayinname-3.js', 'src/statutes/former-family.js', 'src/statutes/isar.js', 'src/statutes/malekiyat-sanati.js']) {
    assert.ok(urls.includes(f), f + ' در precache نیست');
  }
  assert.equal(manifest.app, 'v65');
});

test('متن قبلی از جاری جداست و هرگز نمایش داده نمی‌شود', () => {
  const meta = S.store().shora;
  const original = meta.articles['14'];
  meta.articles['14'] = { ...original, versions: [
    { status: 'former', validFrom: '۱۴۰۰/۱/۱', validTo: '۱۴۰۲/۶/۲۲', amendment: 'نسخ قانون سابق', text: 'متن قبلی آزمایشی که نباید دیده شود.' },
    ...original.versions,
  ] };
  try {
    const out = S.lookup({ kind: 'article', article: 14, list: [14], law: 'shora', status: 'linked', target: { law: 'shora' } });
    assert.equal(out.state, 'found');
    assert.ok(!JSON.stringify(out.articles).includes('متن قبلی آزمایشی'));
  } finally { meta.articles['14'] = original; }
});

test('ارجاع دقیق به بند، تبصره و بند داخل تبصره همان جزء را مشخص می‌کند', () => {
  const band = S.lookup({ kind: 'article', article: 12, list: [12], band: 11, law: 'shora', status: 'linked', target: { law: 'shora' } });
  assert.match(band.articles[0].highlight.text, /^۱۱- دعاوی اصلاح شناسنامه/);
  assert.equal(band.articles[0].segments.filter(x => x.highlighted).length, 1);
  const note = S.lookup({ kind: 'article', article: 12, list: [12], tab: 5, law: 'shora', status: 'linked', target: { law: 'shora' } });
  assert.match(note.articles[0].highlight.text, /^تبصره ۵-/);
  const sub = S.lookup({ kind: 'article', article: 12, list: [12], tab: 5, bandLabel: 'ج', law: 'shora', status: 'linked', target: { law: 'shora' } });
  assert.match(sub.articles[0].highlight.text, /^ج- جرائم عمدی تعزیری/);
  const fam = S.lookup({ kind: 'article', article: 4, list: [4], band: 15, law: 'family', status: 'linked', target: { law: 'family' } });
  assert.match(fam.articles[0].highlight.text, /^۱۵- امور راجع به غایب/);
});

test('داده از اول جست‌وجوپذیر است، بدون تب قوانین', () => {
  const hits = S.search('دادگاه صلح');
  assert.ok(hits.some(h => h.law === 'shora' && h.article === 12));
  assert.ok(S.search('حضانت').some(h => h.law === 'family'));
  assert.deepEqual(S.search('عبارت ناموجود xyz'), []);
});

test('نسخه و کش هر قانون مستقل است', () => {
  const a = S.store().shora; const b = S.store().family;
  assert.notEqual(a.dataVersion, b.dataVersion);
  assert.notEqual(a.cacheName, b.cacheName);
  assert.notEqual(a.cacheKey, b.cacheKey);
});


test('قانون مدنی همهٔ ۱٬۰۵۴ لینک مستقیم را پوشش می‌دهد را پوشش می‌دهد', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'civil') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++;
    }
  }
  assert.equal(checked, 1068); // v63: ارجاع مستقیم تازه + مادهٔ حذف‌شدهٔ ۱۲۰۹ با برچسب نسخ
  for (const n of ['706', '947', '1042']) {
    assert.equal(S.store().civil.articles[n].validity.status, 'repealed', n);
    assert.ok(S.store().civil.articles[n].validity.repealedOn, n);
  }
  const later = S.lookup({ kind: 'article', article: 1336, list: [1336], law: 'civil', status: 'linked', target: { law: 'civil' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [1336]);
});


test('قانون آیین دادرسی مدنی همهٔ ۷۳۷ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'acp') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++;
    }
  }
  assert.equal(checked, 754); // v63
  for (const n of ['387', '388', '389', '411', '412', '524']) {
    assert.equal(S.store().acp.articles[n].validity.status, 'repealed', n);
    assert.ok(S.store().acp.articles[n].validity.repealedOn, n);
  }
  assert.equal(S.store().acp.articles['505'].validity.status, 'amended');
  const later = S.lookup({ kind: 'article', article: 526, list: [526], law: 'acp', status: 'linked', target: { law: 'acp' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [526]);
});

test('هر بازهٔ ارجاع‌شدهٔ مدنی/شوراها/حمایت خانواده همهٔ اعضایش را دارد (missing صفر)', () => {
  /* خانوادهٔ کامل: نه‌فقط لینک مستقیم؛ بازهٔ احتمالی/حل‌نشده هم اگر قانونش
     یکی از سه قانون واردشده است باید همهٔ اعضای بازه در داده باشد تا هیچ
     بازه‌ای ناقص نمایش داده نشود (نمونهٔ گزارش‌شده: مواد ۹۷۶ تا ۹۹۱). */
  const checked = { civil: 0, shora: 0, family: 0 };
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || !checked.hasOwnProperty(law)) continue;
      const arts = S.store()[law].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${law}/${ref.status}): عضو جاافتادهٔ بازه`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, { civil: 277, shora: 1, family: 6 }); // v63
  const sample = S.lookup({ kind: 'article', article: 976, to: 991, list: [976], law: 'civil', status: 'linked', target: { law: 'civil' } });
  assert.equal(sample.articles.length, 16);
  assert.deepEqual(sample.missing, []);
  assert.equal(S.store().civil.articles['981'].validity.status, 'repealed');
});


test('قانون آیین دادرسی کیفری همهٔ ۴۶۵ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'cpp') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++;
    }
  }
  assert.equal(checked, 468); // v65: +۴۷۴×۲ و ۴۷۵/۴۷۶/۴۷۸ صریح آ.د.ک در روز ۸۲
  assert.equal(S.store().cpp.articles['569'].validity.status, 'repealed');
  assert.ok(S.store().cpp.articles['569'].validity.repealedOn);
  assert.equal(S.store().cpp.articles['66'].validity.status, 'amended');
  assert.equal(S.store().cpp.articles['66'].validity.amendedOn, '۱۳۹۵/۱۱/۱۰');
  assert.match(S.store().cpp.articles['529'].adjustment, /\[حل‌نشده/);
  const later = S.lookup({ kind: 'article', article: 700, list: [700], law: 'cpp', status: 'linked', target: { law: 'cpp' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [700]);
});

test('هر بازهٔ ارجاع‌شدهٔ آیین دادرسی کیفری همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'cpp') continue;
      const arts = S.store().cpp.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 117);
});

test('قانون امور حسبی همهٔ ۴۲۷ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'hesbi') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++;
    }
  }
  assert.equal(checked, 433); // v63
  for (const n of ['361', '362', '364']) {
    assert.equal(S.store().hesbi.articles[n].validity.status, 'amended', n);
    assert.equal(S.store().hesbi.articles[n].validity.amendedOn, '۱۳۷۴/۴/۱۸', n);
  }
  assert.equal(S.store().hesbi.articles['375'].validity.amendedOn, '۱۳۳۴/۱۱/۳');
  assert.match(S.store().hesbi.articles['375'].adjustment, /\[حل‌نشده/);
  const former = S.store().hesbi.articles['370'].versions.filter(v => v.status === 'former');
  assert.equal(former.length, 1);
  assert.equal(former[0].validTo, '۱۳۳۷/۹/۲۰');
  assert.ok(former[0].text.includes('۵۰ هزار ریال'));
  assert.ok(!S.store().hesbi.articles['370'].currentText.includes('۵۰ هزار ریال'));
  const later = S.lookup({ kind: 'article', article: 379, list: [379], law: 'hesbi', status: 'linked', target: { law: 'hesbi' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [379]);
});

test('هر بازهٔ ارجاع‌شدهٔ امور حسبی همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'hesbi') continue;
      const arts = S.store().hesbi.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 38); // v63
});

test('قانون مجازات اسلامی همهٔ ۳۷۷ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'pen') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++;
    }
  }
  assert.equal(checked, 382); // v65: پاسخ‌های کامل و قانون صریح (۹۱×۲، ۴۶۳، ۳۸، ۲۲۴ و مانند آن)
  assert.equal(S.store().pen.articles['104'].validity.status, 'amended');
  assert.equal(S.store().pen.articles['104'].validity.amendedOn, '۱۴۰۳/۲/۲۵');
  assert.equal(S.store().pen.articles['728'].validity.amendedOn, '۱۳۹۹/۲/۲۳');
  assert.match(S.store().pen.articles['47'].adjustment, /\[حل‌نشده/);
  const later = S.lookup({ kind: 'article', article: 729, list: [729], law: 'pen', status: 'linked', target: { law: 'pen' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [729]);
});

test('هر بازهٔ ارجاع‌شدهٔ مجازات اسلامی همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'pen') continue;
      const arts = S.store().pen.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 30); // v63
});

test('قانون تجارت همهٔ ۲۷۱ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'comm') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 280); // v65 + پاسخ‌های سؤال واقعی
  assert.deepEqual([...days], [1, 13, 30, 62, 63, 64, 65, 66, 67, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 81, 174]);
  for (const n of ['21', '88', '355', '356', '543']) {
    assert.equal(S.store().comm.articles[n].validity.status, 'repealed', n);
    assert.ok(S.store().comm.articles[n].validity.repealedOn, n);
  }
  for (const n of ['28', '51', '57', '84', '89', '92']) {
    assert.equal(S.store().comm.articles[n].validity.status, 'current', n);
  }
  assert.equal(S.store().comm.articles['93'].validity.status, 'amended');
  assert.match(S.store().comm.articles['93'].currentText, /بند ۴ به موجب قانون فهرست/);
  assert.equal(S.store().comm.articles['286'].validity.status, 'amended');
  assert.equal(S.store().comm.articles['286'].validity.amendedOn, '۱۳۵۸/۱۰/۲۶');
  assert.match(S.store().comm.articles['286'].currentText, /یک سال/);
  assert.match(S.store().comm.articles['15'].adjustment, /۳۳٬۰۰۰٬۰۰۰ تا ۲۰۰٬۰۰۰٬۰۰۰/);
  assert.match(S.store().comm.articles['89'].adjustment, /\[حل‌نشده\]/);
  const later = S.lookup({ kind: 'article', article: 601, list: [601], law: 'comm', status: 'linked', target: { law: 'comm' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [601]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون تجارت همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'comm') continue;
      const arts = S.store().comm.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 101); // v63
});

test('لایحهٔ اصلاحی قانون تجارت همهٔ ۲۴۸ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'eslahi-tejarat') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 256); // v65: +۱۱۸/۴۰/۱۰۷ و ۴۱/۱۱۴×۲/۱۱۵/۱۱۹ صریح لایحه در روزهای ۷۹ و ۸۱
  assert.deepEqual([...days], [62, 64, 65, 66, 67, 68, 69, 75, 76, 79, 80, 81]);
  const arts = S.store()['eslahi-tejarat'].articles;
  for (const n of ['51', '53', '60', '71']) {
    assert.equal(arts[n].validity.status, 'repealed', n);
    assert.equal(arts[n].validity.repealedOn, '۱۴۰۳/۱۱/۱۵', n);
    assert.match(arts[n].currentText, /منسوخ شده است/, n);
    assert.equal(arts[n].versions.filter(v => v.status === 'former').length, 1, n);
  }
  assert.equal(arts['52'].validity.status, 'current');
  assert.equal(arts['17'].validity.status, 'amended');
  assert.equal(arts['17'].validity.amendedOn, '۱۳۵۳/۱۱/۲۲');
  assert.equal(arts['249'].validity.amendedOn, '۱۳۴۸/۲/۹');
  assert.match(arts['20'].auditNotes.join(' '), /\[حل‌نشده\]/);
  assert.equal(arts['241'].validity.amendedOn, '۱۳۹۵/۲/۲۰');
  assert.ok(arts['241'].currentText.includes('نهادها یا مؤسسات عمومی غیردولتی'));
  assert.ok(!arts['241'].currentText.includes('پنج درصد'));
  assert.ok(arts['241'].versions.find(v => v.status === 'former').text.includes('پنج درصد'));
  assert.match(arts['243'].adjustment, /۸۲٬۵۰۰٬۰۰۰ تا ۵۰۰٬۰۰۰٬۰۰۰/);
  assert.ok(arts['243'].currentText.includes('بیست هزار ریال'));
  assert.match(arts['166'].auditNotes.join(' '), /تأمین مالی تولید و زیرساخت‌ها/);
  assert.match(arts['173'].auditNotes.join(' '), /مستثنی/);
  const later = S.lookup({ kind: 'article', article: 301, list: [301], law: 'eslahi-tejarat', status: 'linked', target: { law: 'eslahi-tejarat' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [301]);
});

test('هر بازهٔ ارجاع‌شدهٔ لایحهٔ اصلاحی قانون تجارت همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'eslahi-tejarat') continue;
      const arts = S.store()['eslahi-tejarat'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 44);
});

test('قانون ثبت اسناد و املاک همهٔ ۱۴۷ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'sabt') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 147);
  assert.deepEqual([...days], [62, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 152, 161, 162, 178]);
  const arts = S.store().sabt.articles;
  for (const n of ['3', '4', '5']) {
    assert.equal(arts[n].validity.status, 'repealed', n);
    assert.match(arts[n].currentText, /ملغی شده است/, n);
    assert.match(arts[n].adjustment, /\[حل‌نشده\]/, n);
    assert.ok(!arts[n].currentText.includes('محقق ثبت'), n + ': متن سابق نمایش داده نمی‌شود');
  }
  assert.equal(arts['13'].validity.repealedOn, '۱۳۲۲/۳/۱۰');
  assert.equal(arts['25'].validity.status, 'amended');
  assert.equal(arts['25'].validity.amendedOn, '۱۳۵۱/۱۰/۱۸');
  assert.ok(arts['25'].currentText.includes('مادهٔ ۲۵ مکرر'));
  assert.ok(arts['18'].currentText.includes('مادهٔ ۱۸ مکرر'));
  assert.equal(arts['34'].validity.amendedOn, '۱۴۰۲/۱۲/۲۲');
  assert.ok(arts['34'].currentText.includes('هفتاد درصد'));
  assert.match(arts['34'].currentText, /مادهٔ ۳۴ مکرر- \[به‌موجب قانون اصلاح ماده \(۳۴\)/);
  assert.equal(arts['73'].validity.status, 'repealed');
  assert.equal(arts['73'].validity.repealedOn, '۱۴۰۳/۲/۲۶');
  for (const n of ['94', '96', '97', '98', '135', '156']) {
    assert.equal(arts[n].validity.status, 'repealed', n);
    assert.ok(arts[n].validity.repealedOn, n);
  }
  for (const n of ['147', '148']) {
    assert.equal(arts[n].validity.status, 'repealed', n);
    assert.match(arts[n].currentText, /منقضی شده است/, n);
    assert.match(arts[n].adjustment, /\[حل‌نشده\]/, n);
  }
  assert.equal(arts['119'].validity.amendedOn, '۱۳۹۹/۱۲/۲۶');
  assert.ok(arts['119'].currentText.includes('دو هزار (۲۰۰۰) ریال'));
  assert.match(arts['119'].adjustment, /\[حل‌نشده\]/);
  assert.equal(arts['142'].validity.enactedOn, '۱۳۵۱/۱۰/۱۸');
  const band = S.lookup({ kind: 'article', article: 25, list: [25], band: 8, law: 'sabt', status: 'linked', target: { law: 'sabt' } });
  assert.match(band.articles[0].highlight.text, /^۸- رسیدگی به اعتراضات اشخاص نسبت به نظریه رئیس ثبت/);
  const note = S.lookup({ kind: 'article', article: 25, list: [25], tab: 4, law: 'sabt', status: 'linked', target: { law: 'sabt' } });
  assert.match(note.articles[0].highlight.text, /^تبصره ۴- آراء هیئت نظارت فقط در مورد بندهای/);
  const tab34 = S.lookup({ kind: 'article', article: 34, list: [34], tab: 4, law: 'sabt', status: 'linked', target: { law: 'sabt' } });
  assert.match(tab34.articles[0].highlight.text, /^تبصره ۴- در راستای تسهیل در وصول مطالبات/);
  assert.ok(S.search('شورای عالی ثبت').some(h => h.law === 'sabt' && h.article === 25));
  const later = S.lookup({ kind: 'article', article: 158, list: [158], law: 'sabt', status: 'linked', target: { law: 'sabt' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [158]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون ثبت همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'sabt') continue;
      const arts = S.store().sabt.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 30);
  const probable = S.lookup({ kind: 'article', article: 27, to: 33, list: [27], law: 'sabt', status: 'choices', reason: 'conservative-unverified-law', target: { law: 'sabt' } });
  assert.equal(probable.state, 'found');
  assert.equal(probable.probable, true);
  assert.equal(probable.articles.length, 7);
  assert.deepEqual(probable.missing, []);
  assert.equal(S.lookup({ kind: 'article', article: 22, list: [22], law: 'sabt', status: 'unresolved' }).state, 'excluded');
});

test('کتاب پنجم تعزیرات همهٔ ۱۱۳ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'tazirat') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 102); // v65: +مادهٔ ۶۶۹ کتاب پنجم روز ۱۰۳
  assert.deepEqual([...days], [12, 76, 77, 79, 81, 82, 83, 84, 87, 88, 90, 91, 95, 96, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 110, 111]);
  for (const n of ['542', '584', '594', '613', '655', '666']) {
    assert.equal(S.store().tazirat.articles[n].validity.status, 'repealed', n);
    assert.equal(S.store().tazirat.articles[n].validity.repealedOn, '۱۳۹۹/۲/۲۳', n);
  }
  for (const n of ['625', '726', '727', '728']) {
    assert.equal(S.store().tazirat.articles[n].validity.repealedOn, '۱۳۹۲/۲/۱', n);
  }
  assert.equal(S.store().tazirat.articles['608'].validity.amendedOn, '۱۳۹۹/۲/۲۳');
  assert.equal(S.store().tazirat.articles['705'].validity.amendedOn, '۱۴۰۱/۱۲/۳');
  assert.match(S.store().tazirat.articles['532'].adjustment, /۱۶۵\.۰۰۰\.۰۰۰ تا ۸۲۵\.۰۰۰\.۰۰۰/);
  assert.ok(S.store().tazirat.articles['532'].currentText.includes('شش تا سی میلیون ریال'));
  assert.match(S.store().tazirat.articles['499'].currentText, /۴۹۹ مکرر/);
  assert.match(S.store().tazirat.articles['500'].currentText, /۵۰۰ مکرر/);
  assert.match(S.store().tazirat.articles['566'].currentText, /۵۶۶ مکرر/);
  assert.match(S.store().tazirat.articles['686'].auditNotes.join(' '), /\[حل‌نشده\]/);
  const later = S.lookup({ kind: 'article', article: 729, list: [729], law: 'tazirat', status: 'linked', target: { law: 'tazirat' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [729]);
});

test('هر بازهٔ ارجاع‌شدهٔ تعزیرات همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'tazirat' || ref.status === 'unresolved') continue;
      const arts = S.store().tazirat.articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 8); // v65: بازهٔ ۶۲۲ تا ۶۲۴ با مادهٔ ۶۲۲ صریح جایگزین شد
});

test('آیین‌نامهٔ اجرایی لایحهٔ استقلال همهٔ ۱۰۵ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'bar-ayinname') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 105);
  assert.deepEqual([...days], [163, 164, 165, 166, 167, 168, 169, 170, 172, 173, 174, 176, 178]);
  const arts = S.store()['bar-ayinname'].articles;
  assert.equal(Object.keys(arts).length, 164);
  assert.equal(S.store()['bar-ayinname'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['bar-ayinname'].audit.complete, true);
  for (const n of ['2', '14', '16', '38', '41', '42', '46', '48', '52', '89', '91', '119', '127', '159', '161']) {
    assert.equal(arts[n].validity.status, 'amended', n);
    assert.equal(arts[n].validity.amendedOn, '۱۴۰۲/۴/۱۱', n);
  }
  for (const n of ['54', '56', '64', '122']) {
    assert.equal(arts[n].validity.status, 'amended', n);
    assert.equal(arts[n].validity.amendedOn, '۱۴۰۳/۳/۱۲', n);
  }
  assert.match(arts['38'].currentText, /نسخ صریح شده است/);
  assert.ok(arts['38'].versions.find(v => v.status === 'former').text.includes('بیست‌وچهار سال کامل شمسی'));
  assert.ok(!arts['38'].currentText.includes('بیست‌وچهار سال کامل شمسی'));
  assert.ok(arts['54'].currentText.includes('در دو مرحله'));
  assert.ok(arts['54'].versions.find(v => v.status === 'former').text.includes('در سه مرحله'));
  assert.ok(arts['122'].currentText.includes('۱۳- چنانچه در مرحله اول کارآموزی'));
  assert.ok(!arts['122'].currentText.includes('هشت ماه ابتدایی'));
  assert.match(arts['125'].auditNotes.join(' '), /\[حل‌نشده\]/);
  const band = S.lookup({ kind: 'article', article: 76, list: [76], band: 41, law: 'bar-ayinname', status: 'linked', target: { law: 'bar-ayinname' } });
  assert.match(band.articles[0].highlight.text, /^۴۱- اطلاع‌رسانی استعفای خود/);
  const later = S.lookup({ kind: 'article', article: 165, list: [165], law: 'bar-ayinname', status: 'linked', target: { law: 'bar-ayinname' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [165]);
});

test('هر بازهٔ ارجاع‌شدهٔ آیین‌نامهٔ اجرایی لایحهٔ استقلال همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'bar-ayinname') continue;
      const arts = S.store()['bar-ayinname'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 34);
});

test('قانون وکالت همهٔ ۸۱ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'bar-vokala') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 81);
  assert.deepEqual([...days], [163, 166, 167, 169, 170, 171, 172, 174, 175, 176]);
  const arts = S.store()['bar-vokala'].articles;
  assert.equal(Object.keys(arts).length, 58);
  assert.equal(S.store()['bar-vokala'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['bar-vokala'].audit.complete, true);
  // نسخ صریح: بند ۲ مادهٔ ۷ و مادهٔ ۲۷؛ متن سابق فقط در former و نمایش داده نمی‌شود
  assert.equal(arts['7'].validity.status, 'amended');
  assert.equal(arts['7'].validity.amendedOn, '۱۴۰۰/۱۱/۱۰');
  assert.match(arts['7'].currentText, /۲- \[به‌موجب قانون فهرست قوانین و احکام نامعتبر/);
  assert.ok(arts['7'].versions.find(v => v.status === 'former').text.includes('قضات و مستخدمین دولتی و بلدی و مملکتی'));
  assert.ok(!arts['7'].currentText.includes('قضات و مستخدمین دولتی'));
  assert.equal(arts['27'].validity.status, 'repealed');
  assert.equal(arts['27'].validity.repealedOn, '۱۳۳۱/۱۰/۱۲');
  assert.match(arts['27'].currentText, /نسخ صریح شده است/);
  assert.ok(arts['27'].versions.find(v => v.status === 'former').text.includes('وکلا مکلفند در موقع محاکمه حاضر شوند'));
  assert.ok(!arts['27'].currentText.includes('وکلا مکلفند در موقع محاکمه'));
  // اصلاح‌ها با اعتبار جدا
  assert.equal(arts['15'].validity.status, 'amended');
  assert.equal(arts['15'].validity.amendedOn, '۱۳۶۱/۱۲/۲۶');
  assert.ok(arts['15'].currentText.includes('۴۰۰۰ ریال'));
  assert.ok(arts['15'].versions.find(v => v.status === 'former').text.includes('۴۰۰ ریال'));
  assert.match(arts['15'].adjustment, /\[حل‌نشده از حیث مبلغ جاری\]/);
  assert.equal(arts['28'].validity.status, 'amended');
  assert.equal(arts['28'].validity.amendedOn, '۱۳۴۶/۳/۲۹');
  assert.ok(arts['28'].currentText.includes('تبصره ۳-'));
  assert.match(arts['28'].auditNotes.join(' '), /\[حل‌نشده\] متن سابق مادهٔ ۲۸/);
  assert.ok(!arts['28'].versions.some(v => v.status === 'former'));
  // نسخ ضمنی اجتهادی صریح است و وضعیت قطعی جعل نشده
  assert.equal(arts['46'].validity.status, 'current');
  assert.match(arts['46'].auditNotes.join(' '), /\[اجتهادی\]/);
  // بند دقیق: بند ۲ مادهٔ ۷
  const band = S.lookup({ kind: 'article', article: 7, list: [7], band: 2, law: 'bar-vokala', status: 'linked', target: { law: 'bar-vokala' } });
  assert.match(band.articles[0].highlight.text, /^۲- \[به‌موجب قانون فهرست/);
  const later = S.lookup({ kind: 'article', article: 59, list: [59], law: 'bar-vokala', status: 'linked', target: { law: 'bar-vokala' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [59]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون وکالت همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'bar-vokala') continue;
      const arts = S.store()['bar-vokala'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 9);
});

test('قانون صدور چک همهٔ ۵۴ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'sodoor-chek') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 56); // v65: +مادهٔ ۱۹ روز ۷۹ و مادهٔ ۲۳ روز ۸۱ قانون صدور چک
  assert.deepEqual([...days], [44, 62, 68, 69, 70, 71, 72, 73, 74, 75, 79, 81, 110, 145]);
  const arts = S.store()['sodoor-chek'].articles;
  /* مکررها در ادامهٔ متن مادهٔ پایه‌اند چون کلید داده عددی است */
  assert.match(arts['3'].currentText, /ماده ۳ مکرر \(الحاقی ۱۳۸۲\/۶\/۲\)- چک فقط در تاریخ مندرج/);
  assert.match(arts['5'].currentText, /ماده ۵ مکرر \(الحاقی ۱۳۹۷\/۸\/۱۳\)/);
  assert.match(arts['21'].currentText, /ماده ۲۱ مکرر \(الحاقی ۱۳۹۷\/۸\/۱۳\)/);
  /* اعتبار جدا: الحاقی‌ها، اصلاحی‌ها و مواد دست‌نخوردهٔ ۱۳۵۵ */
  assert.equal(arts['1'].validity.enactedOn, '۱۳۷۲/۸/۱۱');
  assert.equal(arts['1'].validity.amendedOn, '۱۳۹۷/۸/۱۳');
  assert.equal(arts['24'].validity.status, 'current');
  assert.equal(arts['24'].validity.enactedOn, '۱۴۰۰/۱/۲۹');
  assert.equal(arts['25'].validity.enactedOn, '۱۳۹۷/۸/۱۳');
  assert.equal(arts['25'].validity.amendedOn, '۱۴۰۰/۱/۲۹');
  for (const n of ['9', '11', '15', '16', '17', '19', '20']) {
    assert.equal(arts[n].validity.status, 'current', n);
    assert.equal(arts[n].validity.enactedOn, '۱۳۵۵/۴/۱۶', n);
  }
  assert.equal(arts['14'].validity.amendedOn, '۱۳۷۶/۱۰/۱۴');
  assert.equal(arts['21'].validity.amendedOn, '۱۴۰۰/۱/۲۹');
  /* اختلاف ماهوی منابع: متن رسمی/تنقیحی مبناست، نه رونویسی اختبار */
  assert.ok(arts['19'].currentText.includes('صادرکننده چک و صاحب حساب متضامناً'));
  assert.ok(!arts['19'].currentText.includes('صاحب امضا متضامناً'));
  assert.match(arts['19'].auditNotes.join(' '), /\[حل‌نشده از حیث هم‌خوانی متن درس/);
  assert.ok(arts['6'].currentText.includes('سامانه صدور یکپارچه الکترونیکی دسته‌چک (صیاد)'));
  assert.ok(arts['7'].currentText.includes('هر کس مرتکب بزه صدور چک بلامحل'));
  assert.ok(arts['23'].currentText.includes('قانون نحوه اجرای محکومیت‌های مالی'));
  assert.ok(arts['23'].currentText.includes('استیفای مبالغ مذکور'));
  assert.ok(arts['24'].currentText.includes('همچنین پرداخت چک تضمین‌شده به گیرنده'));
  /* متن سابق جدا و هرگز در متن جاری نیست */
  assert.ok(arts['13'].versions.find(v => v.status === 'former').text.includes('ممنوع است'));
  assert.ok(!arts['13'].currentText.includes('ممنوع است'));
  assert.ok(arts['23'].versions.find(v => v.status === 'former').text.includes('قانون چک مصوب خرداد ۱۳۴۴ نسخ می‌شود'));
  assert.ok(arts['6'].versions.some(v => v.status === 'former' && v.text.includes('حداکثر مدت اعتبار چک')));
  /* تعدیل مادهٔ ۷ در adjustment است، نه در متن ماده */
  assert.match(arts['7'].adjustment, /۷۸۰٬۰۰۰٬۰۰۰/);
  assert.match(arts['7'].adjustment, /۳٬۹۰۰٬۰۰۰٬۰۰۰/);
  assert.ok(arts['7'].currentText.includes('ده میلیون'));
  assert.ok(!arts['7'].currentText.includes('۷۸۰'));
  const later = S.lookup({ kind: 'article', article: 26, list: [26], law: 'sodoor-chek', status: 'linked', target: { law: 'sodoor-chek' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [26]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون صدور چک همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'sodoor-chek') continue;
      const arts = S.store()['sodoor-chek'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 2);
});

test('تبصرهٔ ۱ مادهٔ ۲۱ مکرر دقیق برجسته می‌شود؛ بند ۱ مادهٔ ۳ برجسته‌سازی ندارد', () => {
  const note = S.lookup({ kind: 'article', article: 21, list: [21], tab: 1, law: 'sodoor-chek', status: 'linked', target: { law: 'sodoor-chek' } });
  assert.match(note.articles[0].highlight.text, /^تبصره ۱- در مورد برگه چک‌هایی که از دسته‌چک‌های ارائه‌شده پس از پایان اسفندماه سال ۱۳۹۹/);
  assert.equal(note.articles[0].segments.filter(x => x.highlighted).length, 1);
  /* ارجاع روز ۶۲ در بافت قانون تجارت است و مادهٔ ۳ صدور چک بند ندارد؛
     متن ماده می‌آید ولی بند حدسی ساخته نمی‌شود [حل‌نشده در یادداشت ماده] */
  const band = S.lookup({ kind: 'article', article: 3, list: [3], band: 1, law: 'sodoor-chek', status: 'linked', target: { law: 'sodoor-chek' } });
  assert.equal(band.state, 'found');
  assert.equal(band.articles[0].highlight, null);
  assert.match(S.store()['sodoor-chek'].articles['3'].auditNotes.join(' '), /قانون تجارت است/);
});

test('قانون الزام به ثبت رسمی همهٔ ۶۷ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'elzam-sabt') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 68); // v63
  assert.deepEqual([...days], [11, 14, 17, 18, 21, 23, 29, 31, 32, 63, 138, 141, 143, 149, 150, 151, 161, 162, 178]);
  const arts = S.store()['elzam-sabt'].articles;
  assert.equal(Object.keys(arts).length, 15);
  assert.equal(S.store()['elzam-sabt'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['elzam-sabt'].audit.complete, true);
  // تصویب مجلس و تشخیص مصلحت مجمع جدا ثبت شده و اصلاحیه‌ای بر خود قانون نیست
  assert.equal(S.store()['elzam-sabt'].validity.enactedOn, '۱۴۰۱/۹/۶');
  assert.equal(S.store()['elzam-sabt'].validity.amendedOn, null);
  assert.match(S.store()['elzam-sabt'].amendmentNote, /۱۴۰۳\/۲\/۲۶/);
  for (const a of Object.values(arts)) {
    assert.equal(a.validity.status, 'current');
    assert.ok(!a.versions.some(v => v.status === 'former'));
  }
  // اختلاف ماهوی منابع به متن رسمی برگشته است
  assert.ok(arts['5'].currentText.includes('مصوب ۱۳۵۴/۴/۳'));
  assert.ok(!arts['5'].currentText.includes('۱۳۵۴/۴/۴'));
  assert.ok(arts['11'].currentText.includes('با حکم شعب سازمان تعزیرات حکومتی'));
  assert.ok(!arts['11'].currentText.includes('با حکم قانون الزام'));
  // حل‌نشده‌ها صریح‌اند و مبنای کلید نیستند
  assert.match(arts['1'].auditNotes.join(' '), /\[حل‌نشده\] تاریخ اعلان عمومی راه‌اندازی رسمی سامانه/);
  assert.match(arts['10'].auditNotes.join(' '), /\[حل‌نشده\]/);
  // تبصرهٔ دقیق: تبصرهٔ ۴ مادهٔ ۱ و تبصرهٔ ۱ مادهٔ ۳
  const tab = S.lookup({ kind: 'article', article: 1, list: [1], tab: 4, law: 'elzam-sabt', status: 'linked', target: { law: 'elzam-sabt' } });
  assert.match(tab.articles[0].highlight.text, /^تبصره ۴- مفاد این ماده/);
  const tab3 = S.lookup({ kind: 'article', article: 3, list: [3], tab: 1, law: 'elzam-sabt', status: 'linked', target: { law: 'elzam-sabt' } });
  assert.match(tab3.articles[0].highlight.text, /^تبصره ۱- تعرفه دلالان/);
  const later = S.lookup({ kind: 'article', article: 16, list: [16], law: 'elzam-sabt', status: 'linked', target: { law: 'elzam-sabt' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [16]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون الزام به ثبت رسمی همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'elzam-sabt') continue;
      const arts = S.store()['elzam-sabt'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 5);
});

test('قانون کیفیت اخذ پروانه وکالت همهٔ ۶۶ لینک مستقیم را پوشش می‌دهد', () => {
  let checked = 0; const days = new Set();
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || law !== 'bar-keyfiyat') continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text}`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked++; days.add(d);
    }
  }
  assert.equal(checked, 66);
  assert.deepEqual([...days], [163, 164, 165, 166, 167, 168, 171, 174, 176, 177, 178]);
  const arts = S.store()['bar-keyfiyat'].articles;
  assert.equal(Object.keys(arts).length, 7);
  assert.equal(S.store()['bar-keyfiyat'].audit.coverage, 'complete-law-articles');
  assert.equal(S.store()['bar-keyfiyat'].audit.complete, true);
  // اصلاح تسهیل: نصاب علمی جای ظرفیت کمیسیون؛ متن سابق فقط در former
  assert.equal(arts['1'].validity.status, 'amended');
  assert.equal(arts['1'].validity.amendedOn, '۱۴۰۰/۱۲/۲۴');
  assert.ok(arts['1'].currentText.includes('هفتاد درصد (۷۰٪)'));
  assert.ok(arts['1'].currentText.includes('شصت درصد (۶۰٪)'));
  assert.ok(!arts['1'].currentText.includes('کمیسیونی متشکل'));
  assert.ok(arts['1'].versions.find(v => v.status === 'former').text.includes('کمیسیونی متشکل از رئیس کل دادگستری استان'));
  assert.match(arts['1'].adjustment, /میانگین وزنی نمرات ترازشده/);
  assert.match(arts['1'].auditNotes.join(' '), /۱۴۰۱\/۲\/۵/);
  // نسخ جزئی مادهٔ ۳: متن ماده منسوخ، تبصره به استثنای نسخ باقی است (ردیف ۹۲ پیوست)
  assert.equal(arts['3'].validity.status, 'amended');
  assert.equal(arts['3'].validity.repealedOn, '۱۴۰۴/۸/۷');
  assert.match(arts['3'].currentText, /به استثنای تبصره آن، منسوخ اعلام شده است/);
  assert.ok(arts['3'].currentText.includes('تبصره- استفاده از این سهمیه مانع'));
  assert.ok(!arts['3'].currentText.includes('سی درصد (۳۰٪) سهمیه'));
  assert.ok(arts['3'].versions.find(v => v.status === 'former').text.includes('سی درصد (۳۰٪) سهمیه'));
  assert.match(arts['3'].auditNotes.join(' '), /\[حل‌نشده از حیث اثر عملی تبصره\]/);
  // تبصرهٔ دقیق برجسته می‌شود
  const tab = S.lookup({ kind: 'article', article: 1, list: [1], tab: 2, law: 'bar-keyfiyat', status: 'linked', target: { law: 'bar-keyfiyat' } });
  assert.match(tab.articles[0].highlight.text, /^تبصره ۲- برای مشمولان بند «چ»/);
  const tab6 = S.lookup({ kind: 'article', article: 6, list: [6], tab: 4, law: 'bar-keyfiyat', status: 'linked', target: { law: 'bar-keyfiyat' } });
  assert.match(tab6.articles[0].highlight.text, /^تبصره ۴- کسانی که دارای رتبه قضایی/);
  const later = S.lookup({ kind: 'article', article: 8, list: [8], law: 'bar-keyfiyat', status: 'linked', target: { law: 'bar-keyfiyat' } });
  assert.equal(later.state, 'not-added');
  assert.deepEqual(later.missing, [8]);
});

test('هر بازهٔ ارجاع‌شدهٔ قانون کیفیت اخذ پروانه همهٔ اعضایش را دارد (missing صفر)', () => {
  let checked = 0;
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || law !== 'bar-keyfiyat') continue;
      const arts = S.store()['bar-keyfiyat'].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${ref.status}): عضو جاافتادهٔ بازه`);
      checked++;
    }
  }
  assert.equal(checked, 1);
});

test('دستهٔ رتبه‌های ۱۱ تا ۲۰ همهٔ ۹۷ لینک مستقیم را پوشش می‌دهد (missing صفر)', () => {
  const expected = { isar: 14, 'civil-liability': 11, 'elzam-ayinname-3': 11, 'barname-sheshom': 10, afraz: 10, ejra: 9, 'elzam-ayinname-10': 9, bazar: 10, 'former-family': 9, 'malekiyat-sanati': 8 };
  const checked = Object.fromEntries(Object.keys(expected).map(k => [k, 0]));
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || !checked.hasOwnProperty(law)) continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text} (${law})`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, expected);
});

test('دستهٔ رتبه‌های ۱۱ تا ۲۰ همهٔ بازه‌های ارجاع‌شده را کامل دارد (missing صفر)', () => {
  const expected = { isar: 0, 'civil-liability': 0, 'elzam-ayinname-3': 4, 'barname-sheshom': 0, afraz: 0, ejra: 7, 'elzam-ayinname-10': 4, bazar: 10, 'former-family': 0, 'malekiyat-sanati': 7 };
  const checked = Object.fromEntries(Object.keys(expected).map(k => [k, 0]));
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.kind !== 'article' || ref.to == null || !checked.hasOwnProperty(law)) continue;
      const arts = S.store()[law].articles;
      const missing = [];
      for (let n = ref.article; n <= ref.to; n++) if (!arts[String(n)]) missing.push(n);
      assert.deepEqual(missing, [], `روز ${d} ${ref.text} (${law}, ${ref.status}): عضو جاافتادهٔ بازه`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, expected);
});

test('جزء دقیق دستهٔ ۱۱ تا ۲۰: بند چ، تبصره‌ها و جزء ناموجود حدسی ساخته نمی‌شود', () => {
  const band = S.lookup({ kind: 'article', article: 88, list: [88], bandLabel: 'چ', law: 'barname-sheshom', status: 'linked', target: { law: 'barname-sheshom' } });
  assert.match(band.articles[0].highlight.text, /^چ- متن زیر به عنوان ماده \(۵۹\) مکرر/);
  assert.equal(band.articles[0].segments.filter(x => x.highlighted).length, 1);
  const bazar23 = S.lookup({ kind: 'article', article: 23, list: [23], tab: 1, law: 'bazar', status: 'linked', target: { law: 'bazar' } });
  assert.match(bazar23.articles[0].highlight.text, /^تبصره ۱- عرضه عمومی/);
  const bazar46 = S.lookup({ kind: 'article', article: 46, list: [46], tab: 1, law: 'bazar', status: 'choices', target: { law: 'bazar' } });
  assert.equal(bazar46.probable, true);
  assert.match(bazar46.articles[0].highlight.text, /^تبصره ۱- اشخاص زیر/);
  const formerBand = S.lookup({ kind: 'article', article: 16, list: [16], band: 1, law: 'former-family', status: 'choices', target: { law: 'former-family' } });
  assert.match(formerBand.articles[0].highlight.text, /^۱- رضایت همسر اول/);
  for (const ref of [
    { kind: 'article', article: 1, list: [1], tab: 4, law: 'elzam-ayinname-3', status: 'linked', target: { law: 'elzam-ayinname-3' } },
    { kind: 'article', article: 3, list: [3], tab: 2, law: 'elzam-ayinname-3', status: 'choices', target: { law: 'elzam-ayinname-3' } },
    { kind: 'article', article: 9, list: [9], tab: 3, law: 'elzam-ayinname-10', status: 'choices', target: { law: 'elzam-ayinname-10' } },
    { kind: 'article', article: 47, list: [47], bandLabel: 'ت', law: 'bazar', status: 'choices', target: { law: 'bazar' } },
  ]) {
    const out = S.lookup(ref);
    assert.equal(out.state, 'found');
    assert.equal(out.articles[0].highlight, null, ref.law + ' مادهٔ ' + ref.article);
    assert.match(S.store()[ref.law].articles[String(ref.article)].auditNotes.join(' '), /\[حل‌نشده از حیث مقصد ارجاع\]/);
  }
});

test('اعتبار، متن سابق و مادهٔ واردنشدهٔ دستهٔ ۱۱ تا ۲۰ صریح است', () => {
  assert.match(S.store().isar.articles['59'].currentText, /ماده ۵۹ مکرر \(الحاقی به موجب بند چ ماده ۸۸/);
  assert.equal(S.store().isar.articles['13'].validity.amendedOn, '۱۳۹۷/۱۰/۲۲');
  assert.ok(!S.store().isar.articles['13'].versions.some(v => v.status === 'former'));
  assert.match(S.store().isar.articles['13'].auditNotes.join(' '), /\[حل‌نشده از حیث متن سابق کامل\]/);
  assert.ok(S.store()['barname-sheshom'].articles['88'].versions.find(v => v.status === 'former').text.includes('ز- فرزندان شهدا'));
  assert.ok(S.store()['barname-sheshom'].articles['88'].currentText.includes('ز- فرزندان و همسران شهدا'));
  assert.ok(S.store()['elzam-ayinname-3'].articles['8'].versions.find(v => v.status === 'former').text.includes('سقف حق‌التحریر دفترخانه'));
  assert.ok(!S.store()['elzam-ayinname-3'].articles['27'].versions.some(v => v.status === 'former'));
  assert.equal(S.store()['elzam-ayinname-3'].articles['30'].validity.enactedOn, '۱۴۰۴/۸/۲۷');
  assert.ok(S.store().bazar.articles['7'].versions.find(v => v.status === 'former').text.includes('مجوز تأسیس بورسها'));
  assert.ok(!S.store().bazar.articles['19'].versions.some(v => v.status === 'former'));
  assert.match(S.store()['former-family'].articles['15'].auditNotes.join(' '), /\[حل‌نشده از حیث بقای اعتبار\]/);
  for (const [law, article] of [['isar', 1], ['barname-sheshom', 87], ['ejra', 1], ['former-family', 1], ['malekiyat-sanati', 1]]) {
    const out = S.lookup({ kind: 'article', article, list: [article], law, status: 'linked', target: { law } });
    assert.equal(out.state, 'not-added', law);
    assert.deepEqual(out.missing, [article], law);
  }
});

const TOP10 = {
  mahkumiyat: { articles: 29, linked: 52, choices: 48, ranges: 0 }, // v65: +مادهٔ ۱۱ روز ۷۹
  'bar-esteghlal': { articles: 26, linked: 44, choices: 76, ranges: 3 },
  tasfiye: { articles: 60, linked: 37, choices: 20, ranges: 4 },
  kahesh: { articles: 15, linked: 28, choices: 4, ranges: 1 },
  tashdid: { articles: 8, linked: 26, choices: 50, ranges: 1 },
  ghachagh: { articles: 41, linked: 21, choices: 53, ranges: 0 },
  dafatir: { articles: 76, linked: 21, choices: 32, ranges: 8 },
  'ejra-ayinname': { articles: 203, linked: 20, choices: 83, ranges: 19 },
  'barname-haftom': { articles: 4, linked: 19, choices: 10, ranges: 0 },
  'tejarat-electronic': { articles: 53, linked: 18, choices: 85, ranges: 5 },
};
/* سه ناهنجاری مستند ارجاع؛ مادهٔ ساختگی ساخته نمی‌شود */
const TOP10_ANOMALIES = { 'kahesh:104': true, 'tashdid:9': true, 'ghachagh:1367': true };


test('دستهٔ رتبه‌های ۱ تا ۱۰: هر ۲۷۸ لینک مستقیم و مقصد احتمالی متن دارد و missing فقط سه ناهنجاری مستند است', () => {
  const stats = {};
  for (const law of Object.keys(TOP10)) {
    assert.equal(Object.keys(S.store()[law].articles).length, TOP10[law].articles, law);
    stats[law] = { linked: 0, choices: 0, ranges: 0 };
  }
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (!TOP10[law] || ref.kind !== 'article') continue;
      if (ref.to != null && ref.to > ref.article) stats[law].ranges++;
      if (ref.status !== 'linked' && ref.status !== 'choices') continue;
      stats[law][ref.status]++;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text} (${law}/${ref.status})`);
      for (const m of out.missing) {
        assert.ok(TOP10_ANOMALIES[law + ':' + m], `روز ${d} ${ref.text}: missing پیش‌بینی‌نشده ${law}:${m}`);
      }
      if (ref.status === 'choices') assert.equal(out.probable, true, `روز ${d} ${ref.text}: پرچم مقصد احتمالی (هشدار در برگه ارجاع)`);
    }
  }
  let linkedTotal = 0;
  for (const law of Object.keys(TOP10)) {
    assert.equal(stats[law].linked, TOP10[law].linked, law + ' linked');
    assert.equal(stats[law].choices, TOP10[law].choices, law + ' choices');
    assert.equal(stats[law].ranges, TOP10[law].ranges, law + ' ranges');
    linkedTotal += stats[law].linked;
  }
  assert.equal(linkedTotal, 286); // v65
});

test('دستهٔ رتبه‌های ۱ تا ۱۰: نسخ و تعدیل در متن جاری نیست', () => {
  const t67 = S.store()['tejarat-electronic'].articles['67'];
  assert.ok(t67.versions.some(v => v.status === 'former' && v.text.includes('شروع به این جرم')));
  assert.ok(!t67.currentText.includes('شروع به این جرم نیز جرم محسوب'));
  const t68 = S.store()['tejarat-electronic'].articles['68'];
  assert.ok(t68.currentText.includes('پنجاه میلیون'));
  assert.ok(!t68.currentText.includes('۸۲۵'));
  assert.match(t68.adjustment, /۸۲۵٬۰۰۰٬۰۰۰/);
  assert.match(t68.adjustment, /\[حل‌نشده\]/);
  const t32 = S.store()['tejarat-electronic'].articles['32'];
  assert.equal(t32.validity.status, 'amended');
  assert.equal(t32.validity.amendedOn, '۱۳۹۰/۴/۸');
  assert.ok(t32.versions.some(v => v.status === 'former' && v.text.includes('وزارتخانه‌های بازرگانی')));
  assert.equal(S.store().tashdid.articles['6'].validity.status, 'repealed');
  assert.equal(S.store().tasfiye.articles['53'].validity.status, 'repealed');
  assert.equal(S.store().ghachagh.articles['64'].validity.status, 'repealed');
  assert.equal(S.store().dafatir.articles['55'].validity.status, 'repealed');
  const note = S.lookup({ kind: 'article', article: 24, list: [24], tab: 1, law: 'mahkumiyat', status: 'linked', target: { law: 'mahkumiyat' } });
  assert.equal(note.articles[0].segments.filter(x => x.highlighted).length, 1);
});

test('دستهٔ رتبه‌های ۲۱ تا ۵۳: ۸۹ لینک مستقیمِ ۳۰ قانون واردشده missing صفر دارد', () => {
  const expected = {
    'rent-1356': 7, davari: 7, owghaf: 6, 'rafe-mavane': 6, 'javani-jamiat': 5,
    'sabt-sherkat': 7, 'samandehi-maskan': 6, 'eshtebahat-sabti': 5, mokhadder: 4,
    'rent-1376': 4, 'elzam-ayinname-tab10': 3, 'elzam-ayinname-tab3': 3, hadnegar: 3,
    maliat: 4, 'taeen-taklif': 3, 'bar-sandoogh': 2, pishforosh: 2, poolshooyi: 2,
    taavoni: 2, tashil: 2, 'zabitan-ayinname': 2, 'zamin-shahri': 2,
    'afraz-ayinname': 2, 'barname-panjom': 1, dalalan: 1, 'elzam-ayinname-tab8': 1,
    'enteghal-mal-gheyr': 1, masraf: 1, rayane: 2, 'tosee-abzar': 1, // v63: مواد ۷۴۲ و ۷۴۳ صریح شدند
  };
  const checked = Object.fromEntries(Object.keys(expected).map(k => [k, 0]));
  const days = Object.fromEntries(Object.keys(expected).map(k => [k, new Set()]));
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || !checked.hasOwnProperty(law)) continue;
      const out = S.lookup(ref);
      if ((law === 'rayane' && [742, 743].includes(ref.article)) || (law === 'davari' && ref.article === 16) || (law === 'afraz-ayinname' && ref.article === 10)) {
        // ارجاع صریح و مقصد درست است اما متن ماده هنوز در دادهٔ قوانین وارد نشده
        // (رایانه‌ای ۷۴۲/۷۴۳ از v63؛ داوری ۱۶ در v65 روز ۸۰)؛ متن ساختگی ساخته نمی‌شود.
        assert.equal(out.state, 'not-added', `روز ${d} ${ref.text} (${law})`);
      } else {
        assert.equal(out.state, 'found', `روز ${d} ${ref.text} (${law})`);
        assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: مادهٔ جاافتاده`);
      }
      checked[law]++; days[law].add(d);
    }
  }
  assert.deepEqual(checked, expected);
  assert.equal(Object.values(checked).reduce((a, b) => a + b, 0), 97); // v65: +داوری ۱۶ و اشتباهات ثبتی مادهٔ ۳ روز ۱۴۲
  assert.deepEqual([...days['rent-1356']], [18]);
  assert.deepEqual([...days.davari], [80, 163]);
  assert.deepEqual([...days.mokhadder], [109, 132]);
  assert.deepEqual([...days.maliat], [18, 62]);
  assert.deepEqual([...days['elzam-ayinname-tab3']], [153]);
  assert.deepEqual([...days.tashil], [163, 165]);
});

test('دستهٔ رتبه‌های ۲۱ تا ۵۳: هر بازهٔ مستقیم همهٔ اعضایش را دارد (missing صفر)', () => {
  const expected = { mokhadder: 1, 'enteghal-mal-gheyr': 1, 'afraz-ayinname': 1, 'elzam-ayinname-tab3': 1 };
  const checked = Object.fromEntries(Object.keys(expected).map(k => [k, 0]));
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || ref.to == null || !checked.hasOwnProperty(law)) continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'found', `روز ${d} ${ref.text} (${law})`);
      assert.deepEqual(out.missing, [], `روز ${d} ${ref.text}: عضو جاافتادهٔ بازه`);
      assert.equal(out.articles.length, ref.to - ref.article + 1, `روز ${d} ${ref.text}`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, expected);
});

test('سه قانون واردنشدهٔ دم [حل‌نشده]‌اند و متن نادرست نشان نمی‌دهند', () => {
  for (const law of ['sabt-ahval-ayinname', 'samane-ayinname', 'sabt-ayinname']) {
    assert.ok(!S.enteredLaws().includes(law), law + ' نباید وارد شده باشد');
  }
  const expected = { 'sabt-ahval-ayinname': 8, 'samane-ayinname': 6, 'sabt-ayinname': 2 };
  const checked = Object.fromEntries(Object.keys(expected).map(k => [k, 0]));
  for (let d = 1; d <= 178; d++) {
    const md = read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
    for (const ref of P.analyzeMarkdown(md, d, index).refs) {
      const law = (ref.target && ref.target.law) || ref.law;
      if (ref.status !== 'linked' || ref.kind !== 'article' || !checked.hasOwnProperty(law)) continue;
      const out = S.lookup(ref);
      assert.equal(out.state, 'not-added', `روز ${d} ${ref.text} (${law})`);
      assert.deepEqual(out.articles, [], `روز ${d} ${ref.text}: متن نباید نشان داده شود`);
      checked[law]++;
    }
  }
  assert.deepEqual(checked, expected);
});

test('جزء دقیق دستهٔ ۲۱ تا ۵۳: بند، تبصره و بند حرفی همان جزء را مشخص می‌کند', () => {
  const cases = [
    [{ law: 'rent-1356', article: 14, band: 8 }, /^۸- در صورتی که مستأجر در مورد اجاره تعدی یا تفریط/],
    [{ law: 'rent-1356', article: 19, tab: 1 }, /^تبصره ۱- در صورتی که مستأجر بدون رعایت مقررات/],
    [{ law: 'owghaf', article: 1, band: 1 }, /^۱- اداره امور موقوفات عام/],
    [{ law: 'javani-jamiat', article: 56, tab: 4 }, /^تبصره ۴- چنانچه پزشک یا ماما یا دارو فروش/],
    [{ law: 'hadnegar', article: 1, band: 1 }, /^۱- حدنگار \(کاداستر\)/],
    [{ law: 'tashil', article: 5, tab: 2 }, /^تبصره ۲- برای مشمولان بند «چ» ماده \(۸۸\)/],
    [{ law: 'maliat', article: 169, tab: 9 }, /^تبصره ۹-$/],
    [{ law: 'rafe-mavane', article: 28, bandLabel: 'الف' }, /^الف- به منظور کنترل و کاهش مخاطرات سامانه‌ای/],
    [{ law: 'mokhadder', article: 45, bandLabel: 'الف' }, /^الف- مواردی که مباشر جرم/],
    [{ law: 'rayane', article: 731, bandLabel: 'الف' }, /^الف- دسترسی به داده‌های مذکور/],
  ];
  for (const [ref, pattern] of cases) {
    const out = S.lookup({ kind: 'article', list: [ref.article], status: 'linked', target: { law: ref.law }, ...ref });
    assert.equal(out.state, 'found', ref.law + ' مادهٔ ' + ref.article);
    assert.match(out.articles[0].highlight.text, pattern, ref.law + ' مادهٔ ' + ref.article);
    assert.equal(out.articles[0].segments.filter(x => x.highlighted).length, 1, ref.law);
  }
  for (const ref of [
    { law: 'rent-1356', article: 14, band: 99 },
    { law: 'maliat', article: 169, tab: 99 },
    { law: 'tashil', article: 5, tab: 99 },
  ]) {
    const out = S.lookup({ kind: 'article', list: [ref.article], status: 'linked', target: { law: ref.law }, ...ref });
    assert.equal(out.state, 'found', ref.law);
    assert.equal(out.articles[0].highlight, null, ref.law + ': جزء ناموجود حدسی ساخته نمی‌شود');
  }
});

test('مادهٔ ۱۶۹ و ۱۶۹ مکرر مالیات‌ها در یک کلید عددی از هم جدایند', () => {
  const a = S.store().maliat.articles['169'];
  assert.match(a.currentText, /^ماده ۱۶۹- اشخاص حقوقی و صاحبان مشاغل/);
  assert.match(a.currentText, /تبصره ۲ ماده ۱۶۹- \[منسوخه ۱۳۹۸\/۷\/۲۱\]/);
  assert.match(a.currentText, /ماده ۱۶۹ مکرر- به منظور شفافیت فعالیت‌های اقتصادی/);
  assert.match(a.currentText, /تبصره ۹-\n۱- وزارت راه و شهرسازی موظف است/);
  assert.match(a.auditNotes.join(' '), /\[حل‌نشده از حیث متن سابق\]/);
  assert.equal(a.validity.amendedOn, '۱۴۰۳/۲/۱۰');
  const plain = S.lookup({ kind: 'article', article: 169, list: [169], law: 'maliat', status: 'linked', target: { law: 'maliat' } });
  assert.equal(plain.state, 'found');
  assert.deepEqual(plain.missing, []);
});

test('نسخ و متن سابق دستهٔ ۲۱ تا ۵۳ در متن جاری نمایش داده نمی‌شود', () => {
  const barname = S.store()['barname-panjom'].articles['211'];
  assert.equal(barname.validity.status, 'repealed');
  assert.equal(barname.validity.repealedOn, '۱۳۹۹/۸/۵');
  assert.match(barname.currentText, /منسوخ شده است و متن سابق آن نمایش داده نمی‌شود/);
  assert.ok(barname.versions.find(v => v.status === 'former').text.includes('مرکز ملی داده‌های ثبتی'));
  assert.ok(!barname.currentText.includes('مرکز ملی داده‌های ثبتی'));
  const mok32 = S.store().mokhadder.articles['32'];
  assert.equal(mok32.validity.status, 'repealed');
  assert.equal(mok32.validity.repealedOn, '۱۳۹۲/۱۲/۴');
  assert.ok(mok32.versions.some(v => v.status === 'former'));
  const sherkat3 = S.store()['sabt-sherkat'].articles['3'];
  assert.equal(sherkat3.validity.status, 'repealed');
  assert.equal(sherkat3.validity.repealedOn, '۱۴۰۲/۷/۲۰');
  assert.ok(sherkat3.versions.some(v => v.status === 'former'));
  const maliat95 = S.store().maliat.articles['95'];
  assert.equal(maliat95.validity.amendedOn, '۱۳۹۴/۴/۳۱');
  assert.ok(maliat95.versions.find(v => v.status === 'former').text.includes('گروه‌های زیر'));
  assert.ok(!maliat95.currentText.includes('گروه‌های زیر'));
  assert.match(S.store().rayane.articles['731'].adjustment, /۲۰۰\.۰۰۰\.۰۰۰ تا ۶۰۰\.۰۰۰\.۰۰۰/);
  assert.ok(S.store().rayane.articles['731'].currentText.includes('بیست میلیون'));
  assert.ok(!S.store().rayane.articles['731'].currentText.includes('۲۰۰.۰۰۰.۰۰۰'));
});

test('مادهٔ واردنشدهٔ دستهٔ ۲۱ تا ۵۳ صریح not-added است و حل‌نشده متن نمی‌گیرد', () => {
  for (const [law, article] of [['rent-1356', 1], ['davari', 1], ['maliat', 1], ['rayane', 729], ['tashil', 1], ['elzam-ayinname-tab3', 12]]) {
    const out = S.lookup({ kind: 'article', article, list: [article], law, status: 'linked', target: { law } });
    assert.equal(out.state, 'not-added', law);
    assert.deepEqual(out.missing, [article], law);
  }
  const probable = S.lookup({ kind: 'article', article: 28, list: [28], law: 'rafe-mavane', status: 'choices', target: { law: 'rafe-mavane' } });
  assert.equal(probable.state, 'found');
  assert.equal(probable.probable, true);
  assert.equal(S.lookup({ kind: 'article', article: 28, list: [28], law: 'rafe-mavane', status: 'unresolved' }).state, 'excluded');
  assert.ok(S.search('صندوق تثبیت بازار سرمایه').some(h => h.law === 'rafe-mavane' && h.article === 28));
});

