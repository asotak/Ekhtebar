'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');
const builder = require('../tools/build-reference-index.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const dayMd = d => read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');

test('نمایه هر ۱۷۸ روز را پوشش می‌دهد و با منبع هم‌گام است', () => {
  assert.equal(Object.keys(index.days).length, 178);
  assert.deepEqual(index.pilotDays, [1, 36, 62, 82, 111, 138, 163]);
  assert.ok(index.intervals.length > 1500);
  assert.equal(read('src/reference-index.js'), builder.indexSource(builder.buildIndex()));
});

test('مثال روز ۱ کاربر: تبصره، رأی ۳۰، شوراها، حمایت خانواده و مادهٔ ۱۲۰۷', () => {
  const para = dayMd(1).split(/\n\s*\n/).find(b => b.includes('بلوغ، رشد و عقل'));
  const refs = P.findReferences(para, {
    sourceDay: 1, paragraph: para, paragraphStart: 0,
    headingTrail: ['مبنا از صفر و درخت تصمیم'],
  }, index);
  const byText = Object.fromEntries(refs.map(r => [r.text, r]));
  for (const t of ['تبصرهٔ مادهٔ ۱۲۱۰', 'تبصرهٔ ۲ مادهٔ ۱۲۱۰', 'مادهٔ ۱۲۰۷']) {
    assert.equal(byText[t].status, 'linked', t);
    assert.equal(byText[t].target.day, 1, t);
    assert.match(byText[t].target.heading, /۱۲۰۷ تا ۱۲۱۰/, t);
  }
  assert.equal(byText['رأی وحدت رویهٔ ۳۰'].status, 'linked');
  assert.equal(byText['رأی وحدت رویهٔ ۳۰'].target.day, 1);
  assert.match(byText['رأی وحدت رویهٔ ۳۰'].target.heading, /رویه/);
  assert.equal(byText['بند ۱۱ مادهٔ ۱۲'].law, 'shora');
  assert.equal(byText['بند ۱۱ مادهٔ ۱۲'].target.day, 36);
  assert.equal(byText['مادهٔ ۴'].law, 'family');
  assert.equal(byText['مادهٔ ۴'].target.day, 36);
  assert.deepEqual(P.confidenceTags(para), ['[حل‌نشده]']);
});

test('قانون چسبیده به ارجاع خوانده می‌شود، نه نام قانون در جملهٔ قبل', () => {
  const text = 'ورشکسته محجور نیست؛ ممنوعیت او حکم خاص قانون تجارت است و نباید با محجور مادهٔ ۱۲۰۷ یکی شود. مادهٔ ۵۹۰ قانون تجارت اقامتگاه شخص حقوقی است.';
  const refs = P.findReferences(text, { sourceDay: 1, paragraph: text, paragraphStart: 0 }, index);
  assert.equal(refs.find(r => r.article === 1207).law, 'civil');
  assert.equal(refs.find(r => r.article === 590).law, 'comm');
  assert.equal(refs.find(r => r.article === 590).target.day, 1, JSON.stringify(refs.filter(r => r.article === 590)));
});

test('ارجاع مبهم میان قانون‌ها مقصد قطعی نمی‌سازد', () => {
  const text = 'مادهٔ ۳ در این فرض چه حکمی دارد؟';
  const refs = P.findReferences(text, { sourceDay: 163, paragraph: text, paragraphStart: 0 }, index);
  assert.equal(refs.length, 1);
  assert.notEqual(refs[0].status, 'linked');
});

test('تاریخ، مبلغ و شمارهٔ عادی ارجاع نیستند', () => {
  const text = 'در تاریخ ۱۴۰۲/۰۶/۰۶ مبلغ ۵۰۰ میلیون ریال و مهلت ۳۰ روز مقرر شد.';
  const refs = P.findReferences(text, { sourceDay: 1, paragraph: text, paragraphStart: 0 }, index);
  assert.equal(refs.length, 0);
});

test('بخش تست، سؤال واقعی و پاسخنامهٔ خام از شمارش و لینک بیرون‌اند', () => {
  assert.equal(P.isExcludedSection(['تست‌های تألیفی — هسته و ذخیره', 'هسته دور اول']), true);
  assert.equal(P.isExcludedSection(['سؤال‌های واقعی اختبار']), true);
  assert.equal(P.isExcludedSection(['پاسخنامه']), true);
  assert.equal(P.isExcludedSection(['پاسخنامه', 'پاسخ پرونده‌ها']), false);
  assert.equal(P.isExcludedSection(['دام‌های آزمونی']), false);
  assert.equal(P.isExcludedSection(['هفت نکته طلایی']), false);
});

test('شمارش روزهای نمونه: نامزد، لینک مطمئن، انتخاب و بدون مقصد', () => {
  const expected = {
    1: [107, 99, 5, 3], 36: [111, 104, 6, 1], 62: [147, 133, 9, 5],
    82: [190, 140, 2, 48], 111: [94, 82, 5, 7], 138: [68, 45, 19, 4],
    163: [150, 119, 11, 20],
  };
  for (const day of P.PILOT_DAYS) {
    const { counts } = P.analyzeMarkdown(dayMd(day), day, index);
    assert.deepEqual(
      [counts.candidate, counts.linked, counts.choices, counts.unresolved],
      expected[day], 'روز ' + day);
  }
});

test('گزیدهٔ برگه از بخش مقصد می‌آید و برچسب اطمینان حفظ می‌شود', () => {
  const md = dayMd(1);
  const target = { day: 1, heading: 'رویه و نظریات و وضعیت منبع', law: null };
  const ex = P.excerptFor(md, target, { kind: 'precedent', number: 30 });
  assert.match(ex, /رأی وحدت رویه/);
  assert.match(ex, /اثبات رشد/);
});

test('نسخهٔ v31، قالب پشتیبان ۱ و فایل‌های ارجاع در مانیفست آفلاین‌اند', () => {
  assert.deepEqual(require('../src/version.js'),
    { app: 'v31', cache: 'ek-v31-reference-links-pilot', backupFormat: 1 });
  const manifest = require('../src/precache-manifest.js');
  const urls = manifest.files.map(f => f.url);
  assert.ok(urls.includes('src/reference-index.js'));
  assert.ok(urls.includes('src/references.js'));
  assert.ok(urls.includes('src/reference-registry.js'));
  assert.match(read('index.html'), /src\/reference-index\.js/);
  assert.match(read('index.html'), /src\/references\.js/);
});

test('رفتن با ارجاع جلسهٔ مطالعه نمی‌سازد و متن حقوقی دست نخورده است', () => {
  assert.match(read('src/reader.js'), /const refMode = !!\(q\.get\('ref'\) \|\| q\.get\('refreturn'\)\)/);
  assert.match(read('src/reader.js'), /const studySession = refMode \? null/);
});

test('شناسهٔ قانون‌محور، شمارهٔ یکسان در چند قانون، بازه و روز دیگر', () => {
  const find = (text, day) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: [] }, index);
  assert.equal(find('تبصرهٔ ۲ مادهٔ ۱۲۱۰ قانون مدنی', 1)[0].documentId, 'civil-code:1210:note-2');
  assert.equal(find('مادهٔ ۴ قانون حمایت خانواده', 36)[0].documentId, 'family-protection-law:4');
  assert.equal(find('بند ۱۱ مادهٔ ۱۲ قانون شوراهای حل اختلاف', 1)[0].documentId,
    'dispute-resolution-councils-law-1402:12:clause-11');
  assert.equal(find('رأی وحدت رویهٔ ۳۰', 1)[0].documentId, 'unification-precedent:30');
  const range = find('مواد ۲۱۱ تا ۲۱۳ قانون مدنی', 1)[0];
  assert.equal(range.documentId, 'civil-code:211-213');
  assert.equal(range.registryStatus, 'resolved');
  const otherDay = find('تفصیل در روز ۶۴ می‌آید', 62)[0];
  assert.equal(otherDay.kind, 'day'); assert.equal(otherDay.target.day, 64);
});

test('ابهام و قانون ناشناخته/سابق مقصد قطعی نمی‌سازد', () => {
  const find = (text, day) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: [] }, index);
  assert.equal(find('ماده ۱۱۷ قانون مالکیت صنعتی ۱۴۰۳', 62)[0].law, 'malekiyat-sanati');
  assert.equal(find('مادهٔ ۱ قانون جامع حدنگار', 138)[0].law, 'hadnegar');
  assert.equal(find('ماده ۲۷۲ قانون قدیم', 82)[0].reason, 'former-law');
  assert.equal(find('این رأی ۱۳۷۵ است', 62).length, 0);
  const same = find('قانون مجازات اسلامی در تخفیف اثر دارد؛ مادهٔ ۳۷ همان قانون ملاک است', 111);
  assert.equal(same[same.length - 1].law, 'pen');
});

test('ارجاع مادهٔ ۱۸۶ در صلاحیت دادگاه صلح به آیین دادرسی مدنی می‌رود', () => {
  const text = 'تقاضای سازش مادهٔ ۱۸۶';
  const ref = P.findReferences(text, { sourceDay: 36, paragraph: text, paragraphStart: 0,
    headingTrail: ['دادگاه صلح — نصاب و قیدها'] }, index)[0];
  assert.equal(ref.law, 'acp');
  assert.equal(ref.status, 'linked');
  assert.equal(ref.target.day, 58);
  assert.match(ref.target.heading, /درخواست سازش/);
});

test('ارجاع تاریخی در عنوان رأی به مادهٔ هم‌شمارهٔ قانون فعلی وصل نمی‌شود', () => {
  const text = 'مادهٔ ۱۷';
  const ref = P.findReferences(text, { sourceDay: 111, paragraph: text, paragraphStart: 0,
    headingTrail: ['رأی وحدت رویهٔ ۵۲۹ — مادهٔ ۱۷ قانون سابق'] }, index)[0];
  assert.equal(ref.status, 'unresolved');
  assert.equal(ref.reason, 'former-law');
});

test('مادهٔ ۲ حدنگار مقصد مستقل و دقیق دارد', () => {
  const text = 'مادهٔ ۲ قانون جامع حدنگار';
  const ref = P.findReferences(text, { sourceDay: 138, paragraph: text, paragraphStart: 0,
    headingTrail: ['حدنگار (کاداستر)'] }, index)[0];
  assert.equal(ref.law, 'hadnegar');
  assert.equal(ref.status, 'linked');
  assert.equal(ref.target.day, 138);
  assert.match(ref.target.heading, /مواد ۱ و ۲ قانون جامع حدنگار/);
});

test('بند و تبصرهٔ مادهٔ ۲۵ به بخش متناظر خود هدایت می‌شوند', () => {
  const bandText = 'بند ۸ مادهٔ ۲۵ قانون ثبت';
  const band = P.findReferences(bandText, { sourceDay: 138, paragraph: bandText, paragraphStart: 0,
    headingTrail: ['تفکیک مراجع'] }, index)[0];
  assert.equal(band.status, 'linked');
  assert.match(band.target.heading, /بند ۸ مادهٔ ۲۵/);
  const noteText = 'تبصرهٔ ۴ مادهٔ ۲۵ قانون ثبت';
  const note = P.findReferences(noteText, { sourceDay: 138, paragraph: noteText, paragraphStart: 0,
    headingTrail: ['تفکیک مراجع'] }, index)[0];
  assert.equal(note.status, 'linked');
  assert.match(note.target.heading, /تبصره‌های مادهٔ ۲۵/);
});

test('مادهٔ ۵۹ مکرر در فهرست مواد مستقل از مادهٔ ۵۹ تشخیص داده می‌شود و لینک حدسی نمی‌گیرد', () => {
  const text = 'مواد ۵۹ و ۵۹ مکرر قانون جامع خدمات‌رسانی به ایثارگران';
  const ref = P.findReferences(text, { sourceDay: 163, paragraph: text, paragraphStart: 0,
    headingTrail: ['جدول پوشش برنامه'] }, index)[0];
  assert.deepEqual(ref.list, [59, 59]);
  assert.deepEqual(ref.listMokarrar, [false, true, false]);
  assert.match(ref.documentId, /59-mokarrar/);
  assert.equal(ref.status, 'unresolved');
  assert.equal(ref.reason, 'list-includes-mokarrar');
});

test('رجیستری از رخدادها جداست و نسخهٔ زمانی حدس زده نمی‌شود', () => {
  const registry = require('../src/reference-registry.js');
  const doc = registry.docs['dispute-resolution-councils-law-1402:12'];
  assert.ok(doc && doc.d.length > 5);
  for (const v of Object.values(registry.temporal)) {
    assert.equal(v.amended, 'unknown/[حل‌نشده]');
    assert.equal(v.consolidation, 'unknown/[حل‌نشده]');
  }
});
