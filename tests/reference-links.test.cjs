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
const analyzeDay = d => P.analyzeMarkdown(dayMd(d), d, index);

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
    1: [107, 98, 8, 1], 36: [111, 108, 3, 0], 62: [147, 139, 4, 4],
    82: [190, 174, 6, 10], 111: [94, 91, 0, 3], 138: [68, 61, 6, 1],
    163: [150, 146, 4, 0],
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
  assert.match(ref.target.heading, /حدنگار/);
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

test('مادهٔ ۵۹ مکرر در فهرست مواد مستقل از مادهٔ ۵۹ تشخیص داده می‌شود', () => {
  const text = 'مواد ۵۹ و ۵۹ مکرر قانون جامع خدمات‌رسانی به ایثارگران';
  const ref = P.findReferences(text, { sourceDay: 163, paragraph: text, paragraphStart: 0,
    headingTrail: ['جدول پوشش برنامه'] }, index)[0];
  assert.deepEqual(ref.list, [59, 59]);
  assert.deepEqual(ref.listMokarrar, [false, true]);
  assert.match(ref.documentId, /59-mokarrar/);
  assert.equal(ref.status, 'linked');
  assert.equal(ref.target.day, 163);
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


test('روز ۸۲: جدول قانون کاهش، مادهٔ اصلاحی را از مادهٔ مقصد جدا می‌کند', () => {
  const trail = ['قانون کاهش مجازات حبس تعزیری ۱۳۹۹، مصوب ۱۳۹۹/۲/۲۳ [تأییدشده از متن فایل]'];
  const row = '| ماده ۱ ب | حبس ماده ۶۲۱: درجه ۴ در عنف یا تهدید | بله | همان |';
  const refs = P.findReferences(row, { sourceDay: 82, paragraph: row, paragraphStart: 0, headingTrail: trail }, index);
  assert.equal(refs[0].law, 'kahesh'); assert.equal(refs[0].status, 'linked'); assert.equal(refs[0].target.day, 82);
  assert.equal(refs[1].law, 'tazirat'); assert.equal(refs[1].status, 'linked'); assert.equal(refs[1].target.day, 106);
  const penRow = '| ماده ۱۲ | مادهٔ ۱۳۴ اصلاح: تعدد جرم بازنویسی شده است | بخشی مساعد | روز ۸۸ |';
  const penRefs = P.findReferences(penRow, { sourceDay: 82, paragraph: penRow, paragraphStart: 0, headingTrail: trail }, index);
  assert.equal(penRefs[1].law, 'pen'); assert.equal(penRefs[1].target.day, 88);
  const repealRow = '| ماده نسخ در پایان قانون | نسخ تبصره ۱ ماده ۱ و تبصره ۶ ماده ۵ قانون ۱۳۶۷ و ماده ۶۶۶ کتاب پنجم | بله | روز ۱۰۳ |';
  const repealRefs = P.findReferences(repealRow, { sourceDay: 82, paragraph: repealRow, paragraphStart: 0, headingTrail: trail }, index);
  assert.deepEqual(repealRefs.slice(0, 2).map(r => r.reason), ['repealed-note', 'repealed-note']);
  assert.equal(repealRefs[2].law, 'tazirat'); assert.equal(repealRefs[2].target.day, 102);
});

test('روز ۸۲: قانون سابق و بخش منسوخ لینک جاری نمی‌گیرند، مادهٔ ۹۱ و ۱۲۲ مقصد دارند', () => {
  const former = 'بند ۷ ماده ۲۷۲ قانون آیین‌دادرسی دادگاه‌های عمومی و انقلاب در امور کیفری';
  const formerRef = P.findReferences(former, { sourceDay: 82, paragraph: former, paragraphStart: 0, headingTrail: ['توضیح رأی'] }, index)[0];
  assert.equal(formerRef.law, 'former-cpp'); assert.equal(formerRef.reason, 'former-law');
  const repealed = 'قاعده در ماده ۷۵۶ قانون رایانه‌ای در فایل منسوخ برچسب خورده است';
  const repealedRef = P.findReferences(repealed, { sourceDay: 82, paragraph: repealed, paragraphStart: 0, headingTrail: ['پاسخ پرونده‌ها'] }, index)[0];
  assert.equal(repealedRef.law, 'rayane'); assert.equal(repealedRef.reason, 'repealed-section');
  const a91 = P.findReferences('شرایط مقرر در ماده ۹۱ این قانون', { sourceDay: 82, paragraph: 'شرایط مقرر در ماده ۹۱ این قانون', paragraphStart: 0, headingTrail: ['توضیح رأی'] }, index)[0];
  assert.equal(a91.law, 'pen'); assert.equal(a91.target.day, 85);
  const a122 = P.findReferences('شروع به آدم‌ربایی طبق ماده ۱۲۲ ق.م.ا.', { sourceDay: 82, paragraph: 'شروع به آدم‌ربایی طبق ماده ۱۲۲ ق.م.ا.', paragraphStart: 0, headingTrail: [] }, index)[0];
  assert.equal(a122.law, 'pen'); assert.equal(a122.target.day, 86);
  const tashdid = P.findReferences('کلاهبرداری موضوع مادهٔ ۱ قانون تشدید', { sourceDay: 82, paragraph: 'کلاهبرداری موضوع مادهٔ ۱ قانون تشدید', paragraphStart: 0, headingTrail: [] }, index)[0];
  assert.equal(tashdid.law, 'tashdid'); assert.equal(tashdid.target.day, 101);
});


test('بازبینی دوم: قانون صریح جاری از ماشهٔ قانون سابق عبور می‌کند و نام‌های مستعار کامل‌اند', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  assert.equal(find('ماده ۱۵ آ.د.ک. ۱۳۹۲', 111, ['قانون سابق'])[0].law, 'cpp');
  assert.notEqual(find('ماده ۱۵ آ.د.ک. ۱۳۹۲', 111, ['قانون سابق'])[0].reason, 'former-law');
  assert.equal(find('مادهٔ ۲۸ قانون وکالت باقی و قابل استناد است', 163, ['مادهٔ قدیمی یا نسخ کلی'])[0].law, 'bar-vokala');
  assert.equal(find('ماده ۱۱۷ قانون حمایت از مالکیت صنعتی ۱۴۰۳', 62)[0].law, 'malekiyat-sanati');
  assert.equal(find('مواد ۵۹ و ۵۹ مکرر قانون جامع ایثارگران', 163)[0].law, 'isar');
  assert.equal(find('مادهٔ ۴۲ آیین‌نامه', 163)[0].law, 'bar-ayinname');
  assert.equal(find('مادهٔ ۲۴ لایحه', 163)[0].law, 'bar-esteghlal');
});

test('بازبینی دوم: مقصدهای صریح و حذف سرتیتر مادر', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  const family12 = find('استثنای مادهٔ ۱۲ فقط اختیار سکونت زوجه را برمی‌دارد', 36, ['حمایت خانواده، مادهٔ ۱۲ — سکونت زوجه'])[0];
  assert.equal(family12.law, 'family'); assert.match(family12.target.heading, /سکونت زوجه/);
  const cadastre = find('مواد ۱ و ۲ قانون جامع حدنگار', 138)[0];
  assert.equal(cadastre.target.day, 138); assert.match(cadastre.target.heading, /حدنگار/);
  const sabt25 = find('مادهٔ ۲۵ قانون ثبت', 138)[0];
  assert.equal(sabt25.status, 'linked'); assert.equal(sabt25.target.day, 142);
  const sabtMokarrar = find('مادهٔ ۲۵ مکرر قانون ثبت', 138)[0];
  assert.match(sabtMokarrar.target ? sabtMokarrar.target.heading : sabtMokarrar.choices[0].heading, /مکرر/);
  const comm20 = find('ماده ۲۰ قانون تجارت', 62)[0];
  assert.equal(comm20.status, 'linked'); assert.equal(comm20.target.day, 64);
});


test('بازبینی دوم تازه: فهرست کامل، مکرر هر عضو و مقصد هر عضو', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  const family = find('قانون حمایت خانواده ۱۳۹۱، مواد ۱ و ۴ و ۱۲ و ۲۹', 36)[0];
  assert.deepEqual(family.list, [1, 4, 12, 29]);
  assert.equal(family.law, 'family');
  assert.equal(family.status, 'choices');
  assert.ok(family.choices.some(c => c.day === 7));
  const sabt = find('مواد ۶، ۱۶، ۲۰، ۲۵ و ۲۵ مکرر', 138)[0];
  assert.deepEqual(sabt.list, [6, 16, 20, 25, 25]);
  assert.deepEqual(sabt.listMokarrar, [false, false, false, false, true]);
  assert.match(sabt.documentId, /articles-6-16-20-25-25-mokarrar/);
  assert.equal(sabt.choices.length, 5);
  const civil = find('مواد ۱۲۸۱، ۱۲۹۷ و ۱۲۹۸ قانون مدنی', 62)[0];
  assert.equal(civil.status, 'linked');
  assert.match(civil.target.heading, /سندیت دفاتر/);
});

test('بازبینی دوم تازه: سرتیتر عنوانی/مرور/رأی مقصد ماده نمی‌شود', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  assert.match(find('ماده ۵۸۱ قانون تجارت', 62)[0].target.heading, /اسم تجارتی/);
  assert.match(find('تبصره ۶ ماده ۱۹ قانون مجازات اسلامی', 82)[0].target.heading, /ماده ۱۹/);
  assert.equal(find('مادهٔ ۱۵ قانون آیین دادرسی کیفری', 111)[0].target.day, 111);
  assert.equal(find('مواد ۷ و ۸ قانون ثبت', 138)[0].choices.length, 2);
  assert.equal(find('مواد ۱۶ و ۲۰ قانون ثبت', 138)[0].choices.every(c => c.day === 140), true);
  assert.equal(find('مادهٔ ۵۹ قانون جامع ایثارگران', 163)[0].target.day, 163);
  const adv = find('نظریه ۷/۹۴/۵۳۰', 111)[0];
  assert.equal(adv.status, 'linked'); assert.match(adv.target.heading, /نظریهٔ مشورتی/);
  const prec = find('رأی ۸۲۸', 111)[0];
  assert.equal(prec.status, 'linked'); assert.equal(prec.target.day, 126);
});

test('بازبینی دوم تازه: قانون برنامهٔ ششم و آیین‌نامه هویت درست و بدون مقصد جعلی', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  const a88 = find('بند «چ» مادهٔ ۸۸ قانون برنامهٔ ششم', 163)[0];
  assert.equal(a88.law, 'barname-sheshom'); assert.equal(a88.status, 'linked');
  assert.equal(a88.target.day, 163);
  const ayin = find('آیین‌نامهٔ ۱۴۰۰ در مواد ۷۶، ۱۲۹ و ۱۶۰ به مادهٔ ۲۸ قانون وکالت ارجاع می‌دهد', 163)[0];
  assert.equal(ayin.law, 'bar-ayinname');
  const a28 = find('قانون وکالت ۱۳۱۵ قدیمی است، مادهٔ ۲۸ آن قابل استناد است', 163)[0];
  assert.equal(a28.law, 'bar-vokala'); assert.equal(a28.status, 'linked');
  const a3 = find('نسخ صدر مادهٔ ۳ و سهمیهٔ صدور', 163)[0];
  assert.equal(a3.law, 'bar-keyfiyat');
});

test('بازبینی دوم تازه: ماشهٔ منسوخ/سابق فقط به همان ارجاع می‌چسبد', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  assert.notEqual(find('رأی‌های سابق مبنا نیستند؛ فقط به نص مواد ۱۵ و ۲۱ تکیه کن', 111)[0].reason, 'former-law');
  assert.equal(find('از لایحه ۱۳۴۷: مواد ۵۱ و ۵۳ تا ۷۱ و تبصره‌های آن‌ها منسوخ اعلام شده است', 62)[0].law, 'eslahi-tejarat');
  assert.equal(find('مبالغ مواد ۱۵، ۱۶ و ۱۸ تعدیل شده است', 62)[0].status, 'choices');
  assert.equal(find('ماده ۳ بند ۱ اعمال تجاری را مطلق می‌داند', 62, ['سندیت دفاتر — مقایسه با مدنی'])[0].law, 'comm');
});

test('short law name, mixed-list identity, former identity, parent removal', () => {
  const d36 = analyzeDay(36).refs.find(r => r.text.includes('مادهٔ ۴') && r.law === 'family');
  assert.ok(d36 && d36.target.day === 36);
  const mixed = analyzeDay(62).refs.find(r => r.text.includes('۱۴') && r.text.includes('۱۲۹۷'));
  assert.equal(mixed.documentId, 'mixed:commercial-code:14+civil-code:1297');
  const former = analyzeDay(82).refs.filter(r => r.article === 272);
  assert.ok(former.length && former.every(r => r.law === 'former-cpp' && r.status === 'unresolved'));
  const d163 = analyzeDay(163).refs;
  const m41 = d163.find(r => r.article === 41 && r.law === 'bar-vokala');
  assert.equal(m41.status, 'linked'); assert.equal(m41.target.day, 171);
  const range = d163.find(r => r.article === 1 && r.to === 10 && r.law === 'bar-ayinname');
  assert.equal(range.status, 'linked'); assert.equal(range.target.day, 166);
  const band = d163.find(r => r.article === 76 && r.band === 20);
  assert.equal(band.status, 'linked'); assert.equal(band.target.day, 170);
  assert.ok(band.target.heading.includes('۱۱ تا ۲۰'));
  const m54 = d163.filter(r => r.article === 54 && r.list.length === 1).at(-1);
  assert.equal(m54.law, 'bar-ayinname'); assert.equal(m54.target.day, 168);
});

test('مادهٔ ۱ آن قانون پس از قانون الزام در جدول مرور، حدنگار نیست', () => {
  const ref = analyzeDay(138).refs[63];
  assert.equal(ref.article, 1);
  assert.equal(ref.law, 'elzam-sabt');
  assert.equal(ref.target.day, 150);
});

test('ممیزی ۱۷۱ روز: رگرسیون خانواده‌های نظام‌مند', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  // «۳۰ دقیقه» عضو فهرست ماده نیست
  assert.deepEqual(find('مواد ۵ و ۳۰ دقیقه مهلت', 36)[0].list, [5]);
  // خط منابع: نام کامل آیین دادرسی مدنی زیر «مدنی» گم نمی‌شود
  const src = find('منابع: قانون آیین دادرسی مدنی، مادهٔ ۵۱', 36)[0];
  assert.equal(src.law, 'acp');
  // جفت ماده–قانون در یک سرتیتر
  assert.equal(P.headingLawForArticle('مادهٔ ۱ لایحهٔ استقلال و مادهٔ ۲ آیین‌نامه', 1, 164), 'bar-esteghlal');
  assert.equal(P.headingLawForArticle('مادهٔ ۱ لایحهٔ استقلال و مادهٔ ۲ آیین‌نامه', 2, 164), 'bar-ayinname');
  // قانون‌های خاص روزهای چندقانونی
  assert.equal(find('مادهٔ ۱۰ قانون داوری', 80)[0].law, 'davari');
  assert.equal(find('مادهٔ ۵ قانون حمایت ۱۳۹۹', 85)[0].law, 'atfal');
  assert.equal(find('مادهٔ ۲ قانون قاچاق کالا و ارز', 108)[0].law, 'ghachagh');
  assert.equal(find('مادهٔ ۷ قانون صدور چک', 110)[0].law, 'sodoor-chek');
  // منسوخ/سابق لینک جاری نمی‌گیرد
  assert.equal(find('مادهٔ ۷۰۶ قانون مدنی منسوخ است', 20)[0].reason, 'repealed-article');
  assert.equal(find('مادهٔ ۳۲۶ قانون آیین دادرسی مدنی منسوخ است', 50)[0].reason, 'repealed-article');
  // فهرست چندبخشی انتخاب شفاف می‌ماند و همهٔ عضوها مقصد دارند
  const list = find('مواد ۷ و ۸ قانون ثبت', 138)[0];
  assert.equal(list.status, 'choices'); assert.equal(list.choices.length, 2);
  // تعزیرات کتاب پنجم از شمارهٔ ماده شناخته می‌شود
  assert.equal(find('مادهٔ ۶۶۶', 102)[0].law, 'tazirat');
  // عنوان آیین‌نامهٔ مادهٔ ۳: خود مادهٔ ۳ قانون الزام است
  assert.equal(find('آیین‌نامهٔ مادهٔ ۳', 152)[0].law, 'elzam-sabt');
});

test('ممیزی ۱۷۱ روز fresh4: ربودن قانون همسایه و خانواده‌های قطعی', () => {
  const find = (text, day, trail) => P.findReferences(text, { sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [] }, index);
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  // قانون چسبیده به ماده بر ذکر همسایه (مواد مخدر/آیین‌نامهٔ بعدی) مقدم است
  assert.equal(at(167, 45).law, 'bar-keyfiyat');
  assert.equal(at(167, 59).law, 'bar-keyfiyat');
  assert.equal(at(165, 78).law, 'bar-esteghlal');
  assert.equal(at(166, 35).law, 'bar-ayinname');
  assert.equal(at(171, 10).law, 'bar-ayinname');
  assert.equal(at(174, 38).law, 'bar-esteghlal');
  assert.equal(at(174, 49).law, 'bar-sandoogh');
  assert.equal(at(165, 63).target.day, 168);
  // رأی وحدت رویهٔ ۸۱۹ مقصد رویه دارد؛ هرس عمومی آن را نمی‌کشد
  assert.equal(at(55, 23).status, 'linked');
  // مادهٔ کم‌شمارهٔ قانون خاص پیش‌فرض روز نمی‌گیرد
  assert.equal(at(18, 94).law, 'rent-1376');
  assert.equal(at(4, 67).law, 'former-family');
  assert.equal(at(10, 27).law, 'family');
  assert.equal(at(26, 46).law, 'mahkumiyat');
  assert.equal(at(30, 70).law, 'afraz');
  assert.equal(at(34, 26).law, 'acp');
  // هم‌شماره‌ها: مجازات/چک/تجارت/تعزیرات/لایحه
  assert.equal(at(72, 214).law, 'pen');
  assert.equal(at(75, 96).law, 'sodoor-chek');
  assert.equal(at(79, 124).law, 'comm');
  assert.equal(at(81, 88).law, 'tazirat');
  assert.equal(at(81, 36).law, 'eslahi-tejarat');
  assert.equal(at(78, 3).law, 'tasfiye');
  assert.equal(at(75, 14).law, 'acp');
  assert.equal(at(80, 30).law, 'tejarat-electronic');
  assert.equal(at(80, 197).law, 'davari');
  // برخورد شماره‌ای جزا و ارث سرتیتر
  assert.equal(at(86, 10).law, 'pen');
  assert.equal(at(96, 29).law, 'tazirat');
  assert.equal(at(107, 47).target.day, 101);
  assert.equal(at(109, 71).law, 'mokhadder');
  assert.equal(at(85, 71).law, 'atfal');
  assert.equal(at(107, 64).law, 'tashdid');
  assert.equal(at(110, 49).law, 'ghachagh');
  // فهرست: عضوها قانون/مقصد خودشان را دارند و عضو بیگانه ساخته نمی‌شود
  assert.deepEqual(at(108, 66).choices.map(c => c.law), ['ghachagh', 'tazirat']);
  assert.deepEqual(at(110, 87).choices.map(c => c.law), ['pen', 'pen']);
  assert.ok(at(85, 1).choices.every(c => c.law === 'atfal'));
  assert.ok(at(69, 57).choices.every(c => c.day === 68));
  assert.ok(at(143, 27).choices === undefined || at(143, 27).law === 'elzam-sabt');
  // آیین دادرسی کیفری: جدول روز ۱۱۱، آیین‌نامهٔ ضابطان، شوراها، بازهٔ منسوخ
  assert.equal(at(113, 23).law, 'zabitan-ayinname');
  assert.equal(at(122, 21).law, 'shora');
  assert.equal(at(133, 171).status, 'unresolved');
  assert.equal(at(133, 171).reason, 'repealed-list');
  assert.equal(at(132, 22).status, 'unresolved');
  // ثبت/حسبی: قانون مادر الزام، همان لایحه، آیین‌نامهٔ افراز، حسبی
  assert.equal(at(153, 16).law, 'elzam-sabt');
  assert.equal(at(161, 14).law, 'eshtebahat-sabti');
  assert.equal(at(148, 24).law, 'afraz-ayinname');
  assert.equal(at(162, 30).law, 'hesbi');
  assert.equal(at(161, 106).law, 'sabt');
  assert.equal(at(160, 104).law, 'sabt-ahval-ayinname');
  // نمونهٔ یکتا و قانون نام‌بردهٔ بدون مقصد آموزشی، لینک جعلی نمی‌سازد
  const mgmt = find('مادهٔ ۵ قانون مدیریت خدمات کشوری', 167)[0];
  assert.equal(mgmt.law, 'modiriyat-khadamat');
  assert.notEqual(mgmt.status, 'linked');
});

test('ممیزی ۱۷۱ روز fresh5: خانواده‌های قطعی نمونهٔ دوم', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(164, 29).law, 'bar-ayinname');
  assert.equal(at(164, 54).law, 'bar-esteghlal');
  assert.equal(at(178, 47).law, 'civil');
  assert.equal(at(134, 9).law, 'cpp');
  assert.equal(at(120, 40).law, 'cpp');
  assert.equal(at(130, 37).law, 'zendan');
  assert.equal(at(133, 206).law, 'niroohaye-mosallah');
  assert.equal(at(99, 36).law, 'pen');
  assert.equal(at(101, 1).law, 'tashdid');
  assert.equal(at(109, 78).law, 'pen');
  assert.equal(at(88, 55).status, 'linked');
  assert.equal(at(51, 47).law, 'samane-ayinname');
  assert.equal(at(61, 103).status, 'linked');
  assert.equal(at(30, 44).law, 'afraz');
  assert.equal(at(25, 56).law, 'hesbi');
  assert.equal(at(16, 10).status, 'linked');
  assert.equal(at(18, 36).law, 'rent-1376');
  assert.equal(at(63, 135).law, 'malekiyat-sanati');
  assert.equal(at(81, 14).law, 'eslahi-tejarat');
  assert.equal(at(66, 111).status, 'unresolved');
  assert.equal(at(81, 86).law, 'mahkumiyat');
  assert.equal(at(69, 229).law, 'tazirat');
  assert.equal(at(72, 183).law, 'comm');
  assert.equal(at(146, 135).law, 'ejra');
  assert.equal(at(153, 119).law, 'elzam-ayinname-tab10');
  assert.equal(at(146, 12).status, 'linked');
  assert.equal(at(151, 39).law, 'shahrdari');
  assert.equal(at(153, 3).law, 'elzam-ayinname-tab3');
});
