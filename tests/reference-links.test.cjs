'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');
const builder = require('../tools/build-reference-index.js');
const audit171 = require('../tools/build-reference-audit-171.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const dayMd = d => read('content-src/days/day-' + String(d).padStart(3, '0') + '.md');
const analyzeDay = d => P.analyzeMarkdown(dayMd(d), d, index);

test('نمایه هر ۱۷۸ روز را پوشش می‌دهد و با منبع هم‌گام است', () => {
  assert.equal(Object.keys(index.days).length, 178);
  assert.deepEqual(index.pilotDays, [1, 36, 62, 82, 111, 138, 163]);
  assert.ok(index.intervals.length > 1500);
  const expected = builder.buildIndex();
  const canonical = x => ({ ...x, intervals: x.intervals.slice().sort((a, b) => {
    const aa = JSON.stringify(a), bb = JSON.stringify(b);
    return aa < bb ? -1 : aa > bb ? 1 : 0;
  }) });
  assert.deepEqual(canonical(index), canonical(expected));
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
    1: [107, 98, 8, 1], 36: [111, 110, 1, 0], 62: [160, 151, 5, 4],  // +13 ارجاع نکته‌های طلایی تازه,
    82: [190, 174, 6, 10], 111: [94, 90, 1, 3], 138: [68, 61, 6, 1],
    163: [150, 143, 7, 0],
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

test('نسخهٔ v62، قالب پشتیبان ۱ و فایل‌های ارجاع در مانیفست آفلاین‌اند', () => {
  assert.deepEqual(require('../src/version.js'),
    { app: 'v62', cache: 'ek-v62-author-teaching-rewrite', backupFormat: 1 });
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
  assert.ok(analyzeDay(72).refs.some(r => r.law === 'pen'));
  assert.ok(analyzeDay(75).refs.some(r => r.law === 'sodoor-chek'));
  assert.ok(analyzeDay(79).refs.some(r => r.law === 'comm'));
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
  assert.equal(at(85, 1).law, 'atfal');
  assert.ok(at(69, 57).choices.every(c => c.day === 68));
  assert.ok(at(143, 27).choices === undefined || at(143, 27).law === 'elzam-sabt');
  // آیین دادرسی کیفری: جدول روز ۱۱۱، آیین‌نامهٔ ضابطان، شوراها، بازهٔ منسوخ
  assert.equal(at(113, 23).law, 'zabitan-ayinname');
  assert.equal(at(122, 21).law, 'shora');
  assert.equal(at(133, 171).status, 'unresolved');
  assert.equal(at(133, 171).reason, 'repealed-list');
  assert.equal(at(132, 22).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */); assert.equal(at(132, 22).law, 'cpp-ayinname-557');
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
  assert.ok(analyzeDay(99).refs.some(r => r.law === 'pen'));
  assert.equal(at(101, 1).law, 'tashdid');
  assert.equal(at(109, 78).law, 'pen');
  assert.equal(at(88, 55).status, 'linked');
  assert.equal(at(51, 47).law, 'samane-ayinname');
  assert.equal(at(61, 103).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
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

test('ممیزی ۱۷۱ روز fresh6: خانواده‌های باقی‌مانده', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  // قانون خاصِ دارای مبحث آموزشی و عضو فهرست
  assert.equal(at(5, 52).law, 'family'); assert.equal(at(5, 52).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(24, 4).law, 'civil-liability'); assert.equal(at(26, 50).law, 'family');
  assert.equal(at(40, 5).target.heading, 'ابلاغ الکترونیکی ثنا');
  assert.ok(at(22, 4).choices.some(c => c.day === 21));
  // برخورد شماره‌ای شورا/محکومیت‌های مالی و مقصد صلح
  assert.equal(at(44, 112).law, 'mahkumiyat');
  assert.equal(at(47, 9).target.heading, 'دادگاه صلح — نصاب و قیدها');
  assert.equal(at(122, 22).target.heading, 'دادگاه صلح — نصاب و قیدها');
  // تجارت: منسوخِ باقی، مکرر، بافت یکتا و هویت قانون
  assert.notEqual(at(65, 202).status, 'unresolved');
  assert.equal(at(74, 33).law, 'sodoor-chek'); assert.ok(!/مکرر/.test(at(74, 33).target.heading));
  assert.ok(analyzeDay(80).refs.some(r => r.law === 'tejarat-electronic'));
  assert.equal(at(79, 32).law, 'comm'); assert.equal(at(65, 121).target.day, 67);
  // جزا: سابق، مطبوعات، شمارهٔ اصلی رایانه‌ای و بافت یکتا
  assert.equal(at(88, 52).status, 'unresolved'); assert.equal(at(88, 52).reason, 'former-law');
  assert.equal(at(99, 10).law, 'matbuat'); assert.equal(at(83, 78).target.day, 103); // v62: ترتیب روز ۸۳ با افزوده‌های مؤلف‌محور جابه‌جا شد؛ همان ارجاع مادهٔ ۷۳۱
  assert.ok(analyzeDay(108).refs.some(r => r.law === 'ekhlal')); assert.ok(analyzeDay(110).refs.some(r => r.law === 'ghachagh-insan'));
  assert.equal(at(89, 5).law, 'pen'); assert.equal(at(108, 98).law, 'ghachagh');
  // آیین دادرسی کیفری و ثبت: قانون روز ۱۲۳، آیین‌نامه‌ها و مقصد ساختگی
  assert.equal(at(123, 52).law, 'cpp');
  assert.equal(at(153, 98).law, 'elzam-ayinname-tab10');
  assert.equal(at(147, 28).law, 'ejra-ayinname');
  assert.equal(at(146, 107).law, 'ejra');
  assert.equal(at(152, 26).status, 'unresolved');
  // وکالت: سبد آلوده و صندوق انتخابات
  assert.equal(at(171, 17).status, 'choices' /* محافظه‌کارانه */); assert.equal(at(171, 17).target.day, 172);
  assert.equal(at(164, 30).law, 'bar-ayinname');
});


test('ممیزی ۱۷۱ روز fresh7: خانواده‌های نظام‌مند نمونهٔ تازه', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(18, 102).law, 'rent-1376'); assert.equal(at(16, 24).law, 'civil');
  assert.equal(at(6, 24).status, 'linked'); assert.equal(at(30, 48).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(40, 54).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */); assert.equal(at(40, 74).law, 'shora');
  assert.equal(at(63, 125).law, 'malekiyat-sanati'); assert.ok(analyzeDay(75).refs.some(r => r.law === 'sodoor-chek'));
  assert.equal(at(80, 160).law, 'davari'); assert.equal(at(81, 28).law, 'eslahi-tejarat');
  assert.equal(at(64, 29).status, 'unresolved'); assert.equal(at(71, 72).status, 'choices');
  assert.equal(at(76, 4).law, 'acp'); assert.equal(at(79, 76).law, 'comm'); assert.equal(at(81, 42).law, 'sodoor-chek');
  assert.equal(at(99, 33).law, 'pen'); assert.equal(at(109, 92).law, 'poolshooyi');
  assert.ok(analyzeDay(108).refs.some(r => r.law === 'ekhlal')); assert.ok(analyzeDay(110).refs.some(r => r.law === 'tazirat'));
  assert.notEqual(at(115, 30).target.day, 134); assert.equal(at(132, 30).status, 'unresolved');
  assert.equal(at(136, 1).status, 'unresolved'); assert.equal(at(137, 20).status, 'choices' /* محافظه‌کارانه */);
  assert.equal(at(165, 64).law, 'bar-keyfiyat');
  assert.equal(at(146, 68).law, 'barname-haftom'); assert.equal(at(156, 1).target.day, 156);
  assert.equal(at(160, 115).law, 'sabt-ahval-ayinname'); assert.equal(at(149, 14).law, 'sabt');
  assert.equal(at(152, 156).law, 'elzam-ayinname-3'); assert.equal(at(153, 178).law, 'elzam-ayinname-tab8');
  assert.equal(at(146, 115).law, 'ejra');
});


test('ممیزی ۱۷۱ روز fresh8: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(7, 28).law, 'family'); assert.equal(at(40, 70).law, 'shora');
  assert.notEqual(at(49, 3).law, 'acp'); assert.equal(at(50, 42).status, 'linked');
  assert.equal(at(153, 20).law, 'elzam-ayinname-tab3'); assert.equal(at(152, 163).law, 'elzam-ayinname-10');
  assert.equal(at(161, 4).law, 'sabt'); assert.equal(at(161, 112).law, 'hesbi');
  assert.equal(at(153, 17).law, 'elzam-sabt'); assert.equal(at(162, 28).law, 'elzam-sabt');
  assert.equal(at(135, 31).target.day, 117); assert.equal(at(87, 8).target.day, 87);
  assert.equal(at(103, 16).law, 'tashdid'); assert.equal(at(109, 110).law, 'mokhadder');
  assert.equal(at(110, 51).law, 'pen'); assert.equal(at(66, 123).status, 'unresolved');
  assert.equal(at(72, 103).law, 'sodoor-chek'); assert.ok(analyzeDay(75).refs.some(r => r.law === 'acp'));
  assert.equal(at(80, 112).law, 'davari'); assert.equal(at(78, 59).law, 'tasfiye');
  assert.ok((at(165, 2).choices || []).length >= 2); assert.notEqual(at(173, 23).target.day, 163);
});


test('ممیزی ۱۷۱ روز fresh9: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(43, 4).status, 'unresolved'); assert.equal(at(152, 46).law, 'elzam-ayinname-3');
  assert.equal(at(153, 149).law, 'elzam-ayinname-tab8'); assert.equal(at(154, 22).law, 'hesbi');
  assert.equal(at(161, 5).law, 'sabt'); assert.equal(at(146, 28).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(73, 14).law, 'sodoor-chek'); assert.equal(at(81, 67).law, 'davari');
  assert.equal(at(80, 231).law, 'masraf'); assert.ok(analyzeDay(109).refs.some(r => r.law === 'mokhadder'));
  assert.equal(at(85, 93).law, 'pen'); assert.equal(at(108, 95).law, 'ghachagh');
  assert.equal(at(164, 31).law, 'bar-ayinname'); assert.equal(at(165, 76).law, 'bar-esteghlal');
  assert.equal(at(112, 13).law, 'cpp');
});

test('ممیزی ۱۷۱ روز fresh10: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(52, 17).law, 'shora'); assert.equal(at(61, 30).law, 'acp');
  assert.equal(at(131, 67).law, 'cpp'); assert.equal(at(146, 4).law, 'ejra-ayinname');
  assert.equal(at(152, 108).law, 'elzam-ayinname-10'); assert.equal(at(154, 31).law, 'hesbi');
  assert.equal(at(150, 57).status, 'unresolved'); assert.equal(at(161, 6).law, 'sabt');
  assert.equal(at(65, 41).law, 'comm'); assert.equal(at(81, 17).law, 'eslahi-tejarat');
  assert.equal(at(89, 33).law, 'pen'); assert.equal(at(109, 86).law, 'poolshooyi');
  assert.equal(at(169, 7).law, 'bar-vokala'); assert.equal(at(165, 65).law, 'bar-esteghlal');
  assert.equal(at(25, 91).law, 'hesbi'); assert.equal(at(4, 6).law, 'former-family');
});

test('ممیزی ۱۷۱ روز fresh11: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  const find = (day, pred) => analyzeDay(day).refs.find(pred);
  // بخش آزمون با ارقام فارسی نامزد لینک نیست
  assert.equal(P.isExcludedSection(['۱۳. آزمون ۲۴ سؤالی']), true);
  assert.equal(P.isExcludedSection(['12. آزمون مختص چک: ۲۴ تست']), true);
  assert.equal(P.isExcludedSection(['بخش ۱۳ — تله‌های تستی مهم این روز']), false);
  // خانواده/سابق و فهرست مختلط
  assert.equal(find(4, r => r.text.includes('بند ۲ مادهٔ ۴')).law, 'family');
  assert.equal(find(28, r => r.article === 15 && r.law === 'former-family').status, 'linked');
  const mixed = find(2, r => r.text.includes('۱۰۱۲') && r.text.includes('۱۳۰'));
  assert.ok(mixed.choices.some(c => c.law === 'hesbi'));
  // کیفیت، لایحه و مقصد دقیق
  assert.equal(find(165, r => r.article === 1 && r.law === 'bar-keyfiyat').target.heading.includes('مادهٔ ۱ قانون کیفیت'), true);
  assert.equal(find(165, r => r.article === 5 && r.law === 'bar-keyfiyat').target.day, 164);
  assert.ok(analyzeDay(164).refs.some(r => r.article === 16 && r.law === 'bar-esteghlal'));
  // تجارت: بازار/لایحه/منسوخ/چک
  assert.ok(analyzeDay(69).refs.some(r => r.law === 'bazar' && r.list && r.list.includes(47)));
  assert.ok(analyzeDay(66).refs.some(r => r.law === 'eslahi-tejarat' && r.status === 'unresolved' && r.list && r.list.includes(51)));
  assert.equal(find(64, r => r.article === 51 && r.law === 'comm').status, 'unresolved');
  // جزا: شمارهٔ اصلی رایانه‌ای و مقصد گذرا
  assert.ok(analyzeDay(103).refs.some(r => r.law === 'rayane' && r.article === 731));
  assert.ok(analyzeDay(104).refs.some(r => r.law === 'rayane' && r.article === 743));
  // آ.د.م/آ.د.ک/ثبت: مقصد مرزی و قانون صریح
  assert.equal(find(47, r => r.article === 195).status, 'linked');
  assert.ok(analyzeDay(116).refs.some(r => r.article === 130 && r.law === 'cpp' && r.target && r.target.day === 116));
  assert.ok(analyzeDay(153).refs.some(r => r.article === 69 && r.law === 'tanzim-mali'));
  assert.ok(analyzeDay(153).refs.some(r => r.article === 56 && r.law === 'jangal'));
  assert.ok(analyzeDay(152).refs.some(r => r.article === 11 && r.law === 'elzam-sabt'));
});

test('ممیزی ۱۷۱ روز fresh12: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(65, 11).law, 'comm');
  assert.equal(at(65, 177).status, 'unresolved');
  assert.equal(at(66, 109).law, 'eslahi-tejarat');
  assert.equal(at(76, 33).law, 'acp');
  assert.equal(at(79, 86).law, 'mahkumiyat');
  assert.equal(at(80, 217).law, 'davari');
  assert.equal(at(73, 94).target.heading.includes('8.1'), true);
  assert.equal(at(74, 98).target.day, 74);
  assert.equal(at(64, 82).status, 'unresolved');
  assert.equal(at(79, 99).law, 'comm');
  assert.equal(at(108, 119).law, 'pen');
  assert.equal(at(110, 101).law, 'bazar');
  assert.equal(at(104, 3).law, 'pen');
  assert.equal(at(85, 60).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(89, 2).law, 'pen');
  assert.equal(at(89, 66).status, 'unresolved');
  assert.equal(at(107, 78).status, 'unresolved');
  assert.equal(at(49, 27).status, 'choices' /* محافظه‌کارانه */);
});

test('ممیزی ۱۷۱ روز fresh13: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(73, 43).target.day, 72);
  assert.equal(at(81, 83).law, 'comm');
  assert.ok(at(65, 225).choices.every(c => c.law === 'comm'));
  assert.equal(at(85, 112).law, 'pen');
  assert.equal(at(109, 67).law, 'mokhadder');
  assert.equal(at(108, 28).law, 'gomrok');
  assert.ok(at(98, 3).choices.every(c => c.law === 'pen'));
  assert.ok(!analyzeDay(101).refs.some(r => r.article === 1308));
  assert.equal(at(149, 21).law, 'taeen-taklif');
  assert.equal(at(150, 64).law, 'elzam-sabt');
  assert.equal(at(152, 63).law, 'elzam-sabt');
  assert.equal(at(148, 25).law, 'afraz');
  assert.equal(at(148, 38).law, 'hesbi');
  assert.equal(at(112, 36).law, 'cpp');
  assert.equal(at(132, 1).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(49, 51).law, 'tarfe-karshenas');
  assert.equal(at(11, 6).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(164, 63).law, 'bar-keyfiyat');
});

test('ممیزی ۱۷۱ روز fresh14: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(18, 88).law, 'rent-1356');
  assert.equal(at(26, 75).law, 'mahkumiyat');
  assert.equal(at(152, 97).law, 'elzam-ayinname-10');
  assert.equal(at(153, 93).law, 'elzam-ayinname-tab10');
  assert.equal(at(149, 54).law, 'taeen-taklif');
  assert.equal(at(150, 96).law, 'elzam-sabt');
  assert.equal(at(152, 160).law, 'elzam-ayinname-3');
  assert.equal(at(161, 9).law, 'sabt');
  assert.equal(at(150, 49).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
  assert.equal(at(63, 162).law, 'elzam-sabt');
  assert.equal(at(65, 166).law, 'comm');
  assert.equal(at(65, 198).law, 'eslahi-tejarat');
  assert.equal(at(66, 120).law, 'eslahi-tejarat');
  assert.equal(at(63, 2).status, 'choices');
  assert.equal(at(64, 34).law, 'comm');
  assert.equal(at(68, 132).law, 'eslahi-tejarat');
  assert.equal(at(79, 95).law, 'eslahi-tejarat');
  assert.ok(at(78, 65).choices.length >= 4);
  assert.equal(at(110, 63).law, 'bazar');
  assert.equal(at(108, 29).law, 'ghachagh');
  assert.equal(at(132, 31).law, 'former-tashkil');
  assert.equal(at(132, 30).law, 'former-justice-amendments-1356');
  assert.ok(at(43, 19).choices.length >= 5);
  assert.ok(at(164, 5).choices.some(c => c.heading.includes('۳-۵')));
});

test('ممیزی ۱۷۱ روز fresh15: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.ok(at(11, 8).choices.some(c => c.day === 1));
  assert.equal(at(18, 80).law, 'civil');
  assert.equal(at(65, 53).law, 'comm');
  assert.equal(at(66, 6).law, 'comm');
  assert.equal(at(81, 109).target.day, 73);
  assert.equal(at(79, 15).law, 'comm');
  assert.equal(at(81, 82).law, 'masraf');
  assert.equal(at(146, 85).law, 'barname-haftom');
  assert.equal(at(152, 79).law, 'elzam-ayinname-3');
  assert.equal(at(153, 18).law, 'elzam-ayinname-tab3');
  assert.equal(at(153, 123).law, 'elzam-ayinname-3');
  assert.ok(at(139, 13).choices.some(c => /مکرر/.test(c.heading)));
  assert.equal(at(161, 110).law, 'elzam-sabt');
  assert.equal(at(123, 20).law, 'cpp');
  assert.equal(at(131, 25).target.day, 87);
  assert.equal(at(134, 102).status, 'choices');
  assert.equal(at(102, 21).law, 'tashdid');
  assert.equal(at(105, 16).law, 'comm');
  assert.equal(at(107, 80).status, 'unresolved');
  assert.ok(at(106, 12).choices.some(c => /۱۵۷/.test(c.heading)));
  assert.equal(at(110, 116).law, 'ghachagh-insan');
  assert.ok(at(43, 6).status === 'linked' ? at(43, 6).target.day !== 71 : at(43, 6).choices.every(c => c.day !== 71));
  assert.equal(at(52, 33).law, 'acp');
  assert.equal(at(172, 4).law, 'bar-ayinname');
  assert.equal(at(174, 36).law, 'bar-ayinname');
});

test('ممیزی ۱۷۱ روز fresh16: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(39, 44).target.heading.includes('بندهای ۹ تا ۱۱'), true);
  assert.ok(at(41, 56).choices.filter(c => c.member === 84).length >= 4);
  assert.ok(!at(46, 9).choices.some(c => c.day === 46));
  assert.equal(at(81, 73).law, 'eslahi-tejarat');
  assert.equal(at(64, 84).law, 'eslahi-tejarat');
  assert.equal(at(64, 84).status, 'unresolved');
  assert.equal(at(65, 196).status, 'unresolved');
  assert.ok(at(74, 125).choices.some(c => (c.members || []).includes(317)));
  assert.equal(at(79, 4).law, 'comm');
  assert.ok(!at(79, 4).choices || at(79, 4).choices.every(c => c.law === 'comm'));
  assert.equal(at(79, 17).law, 'comm');
  assert.equal(at(80, 58).law, 'tejarat-electronic');
  assert.equal(at(80, 224).law, 'davari');
  assert.equal(at(165, 28).law, 'isar');
  assert.equal(at(170, 7).choices.length, 4);
  assert.equal(at(145, 8).law, 'sabt');
  assert.equal(at(151, 11).law, 'elzam-sabt');
  assert.equal(at(153, 108).law, 'elzam-sabt');
  assert.equal(at(151, 14).law, 'elzam-sabt');
  assert.ok(!at(146, 11).choices.some(c => /واحد تولیدی/.test(c.heading)));
  assert.equal(at(153, 176).law, 'elzam-ayinname-tab8');
  assert.equal(at(146, 18).status, 'linked');
  assert.equal(at(153, 96).law, 'elzam-ayinname-10');
  assert.ok(at(133, 17).choices.some(c => (c.members || []).join(',') === '606,607,613'));
  assert.ok(at(134, 102).choices.some(c => (c.members || []).includes(317)));
  assert.equal(at(132, 30).law, 'former-justice-amendments-1356');
  assert.equal(at(88, 59).status, 'unresolved');
  assert.equal(at(101, 95).law, 'enteghal-mal-gheyr');
  assert.equal(at(110, 108).law, 'bazar');
  assert.equal(at(84, 26).choices.filter(c => /ماده ۱۵۷/.test(c.heading)).length, 1);
  assert.ok(at(86, 4).choices.every(c => c.law === 'pen'));
  assert.ok(analyzeDay(101).refs.some(r => r.article === 45 && r.law === 'former-general-penal'));
  assert.ok(analyzeDay(101).refs.some(r => r.article === 238 && r.law === 'former-general-penal'));
});

test('ممیزی ۱۷۱ روز fresh17: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(8, 110).status, 'unresolved');
  assert.equal(at(18, 98).law, 'maliat');
  assert.ok(at(41, 80).choices.filter(c => (c.members || []).includes(84)).length >= 4);
  assert.equal(at(69, 290).law, 'bazar');
  assert.equal(at(65, 1).status, 'unresolved');
  assert.ok(!(at(67, 32).choices || []).some(c => /ماده ۸۳/.test(c.heading)));
  assert.equal(at(107, 18).status, 'unresolved');
  assert.equal(at(107, 67).law, 'tashdid');
  assert.equal(at(108, 35).law, 'ghachagh');
  assert.ok(at(90, 42).choices.some(c => (c.members || []).includes(104)));
  assert.equal(at(107, 77).status, 'unresolved');
  assert.equal(at(101, 53).law, 'enteghal-mal-gheyr');
  assert.equal(at(113, 9).target.day, 114);
  assert.equal(at(143, 48).status, 'unresolved');
  assert.equal(at(146, 72).law, 'ejra');
  assert.equal(at(149, 20).law, 'elzam-sabt');
  assert.equal(at(152, 11).law, 'elzam-ayinname-10');
  assert.ok(at(146, 6).choices.some(c => (c.members || []).includes(136)));
  assert.equal(at(161, 3).law, 'sabt');
  assert.equal(at(153, 111).law, 'shahrdari');
  assert.equal(at(160, 28).documentId, 'admin-precedent:201');
});

test('قانون اداره تصفیه فقط با قرینهٔ نزدیک به ارجاع ۳۶ و ۵۸ انتخاب می‌شود', () => {
  const distant = 'مادهٔ ۵۸ دربارهٔ حکم این بخش است. ' +
    'این توضیح مستقل دربارهٔ ورشکستگی و تشریفات آن است. '.repeat(5) +
    'در حوزه‌ای دیگر ادارهٔ تصفیهٔ امور ورشکستگی تشکیل می‌شود.';
  const farRef = P.findReferences(distant, {
    sourceDay: 0, paragraph: distant, paragraphStart: 0,
    headingTrail: ['ورشکستگی و مسئولیت مدیران'],
  }, index).find(r => r.article === 58);
  assert.ok(farRef);
  assert.notEqual(farRef.law, 'tasfiye', JSON.stringify(farRef));

  const near = 'در قانون ادارهٔ تصفیهٔ امور ورشکستگی، مادهٔ ۵۸ طبقات مطالبات را بیان می‌کند.';
  const nearRef = P.findReferences(near, {
    sourceDay: 0, paragraph: near, paragraphStart: 0,
    headingTrail: ['قانون ادارهٔ تصفیهٔ امور ورشکستگی'],
  }, index).find(r => r.article === 58);
  assert.ok(nearRef);
  assert.equal(nearRef.law, 'tasfiye');

  const distant36 = 'مادهٔ ۳۶ در این بحث آمده است. ' +
    'این توضیح مستقل دربارهٔ ورشکستگی و تشریفات آن است. '.repeat(8) +
    'در حوزه‌ای دیگر ادارهٔ تصفیهٔ امور ورشکستگی تشکیل می‌شود.';
  const farRef36 = P.findReferences(distant36, {
    sourceDay: 0, paragraph: distant36, paragraphStart: 0,
    headingTrail: ['ورشکستگی و مسئولیت مدیران'],
  }, index).find(r => r.article === 36);
  assert.ok(farRef36);
  assert.notEqual(farRef36.law, 'tasfiye', JSON.stringify(farRef36));

  const near36 = 'در قانون ادارهٔ تصفیهٔ امور ورشکستگی، مادهٔ ۳۶ دربارهٔ ادارهٔ امور است.';
  const nearRef36 = P.findReferences(near36, {
    sourceDay: 0, paragraph: near36, paragraphStart: 0,
    headingTrail: ['قانون ادارهٔ تصفیهٔ امور ورشکستگی'],
  }, index).find(r => r.article === 36);
  assert.ok(nearRef36);
  assert.equal(nearRef36.law, 'tasfiye');
});

test('ممیزی ۱۷۱ روز fresh18: خانواده‌های نظام‌مند', () => {
  const at = (day, ordinal) => analyzeDay(day).refs[ordinal - 1];
  assert.equal(at(112, 47).law, 'shora');
  assert.equal(at(80, 174).law, 'masraf');
  assert.equal(at(75, 20).law, 'eslahi-tejarat');
  assert.equal(at(81, 68).law, 'davari');
  assert.equal(at(145, 31).law, 'bank-markazi');
  assert.equal(at(146, 30).law, 'ejra-vahad-tolidi');
  assert.equal(at(151, 28).law, 'tamin-ejtemaei');
  assert.equal(at(110, 24).law, 'sodoor-chek');
  assert.ok(at(83, 58).choices.some(c => (c.members || []).includes(677))); // v62: همان ارجاع ۷۴۶ و ۶۷۷، ترتیب تازه
  assert.equal(at(64, 85).status, 'choices');
  assert.equal(at(65, 174).status, 'choices' /* محافظه‌کارانه: قانون صریح نیست */);
});


test('قانون‌های چندگانهٔ تجارت و چک به بخش مجاور نشت نمی‌کنند', () => {
  assert.equal(P.detectLawIn('قانون توسعه ابزارها و نهادهای مالی جدید به منظور تسهیل اجرای سیاستهای کلی اصل ۴۴'), 'tosee-abzar');
  assert.equal(P.lawPlausible('tosee-abzar', 18), true);
  assert.equal(P.lawPlausible('tosee-abzar', 19), false);

  const has = (law, day, article, heading) => index.intervals.some(x =>
    x.law === law && x.day === day && x.from <= article && x.to >= article &&
    x.heading.startsWith(heading));

  // مادهٔ ۵ لایحهٔ اصلاحی تجارت است، نه مادهٔ ۵ قانون بازار اوراق بهادار.
  assert.equal(has('bazar', 69, 5, '۴. انحلال شرکت سهامی'), false);
  assert.equal(has('eslahi-tejarat', 69, 5, '۴. انحلال شرکت سهامی'), true);

  // مواد ۱ و ۲ قانون توسعه ابزارها در بخش تعاریف/صندوق‌ها و مادهٔ ۵ در بخش داوری است.
  assert.equal(has('tosee-abzar', 69, 1, '۸.۱ تعاریف مهم'), true);
  assert.equal(has('tosee-abzar', 69, 2, '۸.۱ تعاریف مهم'), true);
  assert.equal(has('tosee-abzar', 69, 5, '۸.۴ بازار ثانویه'), true);

  // روز ۷۲ بخش ۳ قانون تجارت است؛ بخش‌های بعدی قانون صدور چک‌اند.
  const chequeTargets = [
    [2, '۵.۴ خسارت تأخیر در چک'],
    [12, '۵.۴ خسارت تأخیر در چک'],
    [3, '۴.۲ «چهار تکلیف» صادرکننده'],
    [5, '۶.۳ ماده ۵'],
    [7, '۶.۴ مجازات ماده ۷'],
    [2, '۷.۱ دارنده کیست؟'],
    [11, '۷.۴ رابطه ۳۱۵ و ماده ۱۱'],
  ];
  for (const [article, heading] of chequeTargets) {
    assert.equal(has('sodoor-chek', 72, article, heading), true, heading + ' / ' + article);
    assert.equal(has('comm', 72, article, heading), false, heading + ' / ' + article);
  }
  // مادهٔ ۳۱۵ همان بخش همچنان مادهٔ قانون تجارت است.
  assert.equal(has('comm', 72, 315, '۳.۲ تحلیل ماده به ماده'), true);
});

test('مادهٔ ۱۴۷ اصلاحی قانون ثبت به بخش انتقالی درست پیوند می‌خورد', () => {
  assert.equal(P.detectLawIn('مادهٔ ۱۴۷ اصلاحی قانون ثبت'), 'sabt');
  assert.equal(P.lawPlausible('sabt', 147), true);
  assert.equal(P.lawPlausible('taeen-taklif', 147), false);

  const historicalTargets = index.intervals.filter(x =>
    x.day === 149 && x.from <= 147 && x.to >= 147 &&
    x.heading.startsWith('۳-۱۶. مادهٔ ۱۶'));
  assert.ok(historicalTargets.some(x => x.law === 'sabt'));
  assert.equal(historicalTargets.some(x => x.law === 'taeen-taklif'), false);

  const paragraph = 'پرونده‌های مادهٔ ۱۴۷ سابق قانون ثبت، طبق مادهٔ ۱۶ قانون تعیین تکلیف رسیدگی می‌شوند.';
  const refs = P.findReferences(paragraph, {
    sourceDay: 149, paragraph, paragraphStart: 0,
    headingTrail: ['مادهٔ ۱۶ قانون تعیین تکلیف'],
  }, index);
  const old147 = refs.find(r => r.article === 147);
  assert.ok(old147);
  assert.equal(old147.law, 'sabt');
  assert.equal(old147.status, 'choices'); // محافظه‌کارانه: مقصد احتمالی، لینک مستقیم نیست
  assert.equal(old147.target.day, 149);
  assert.match(old147.target.heading, /مادهٔ ۱۶/);
});

test('فعال‌سازی فقط طبقهٔ مستقیم محافظه‌کارانه است، نه نتیجهٔ غربال کمی', () => {
  const report = audit171.audit();
  assert.equal(Object.keys(report.perDay).length, 171);
  for (const day of Object.values(report.perDay)) {
    assert.ok(['pass', 'fail'].includes(day.screening));
    assert.equal(day.readiness, 'conservative-direct-active');
  }
  assert.match(report.readinessRule, /فقط طبقهٔ مستقیم محافظه‌کارانه پس از قبولی fresh20/);
  assert.match(report.screeningRule, /تأیید مقصد یا صحت حقوقی نیست/);
});


test('مواد ۵۱ تا ۵۷ قانون اداره تصفیه به بخش صندوق‌ها می‌روند، نه ماده ۵۸', () => {
  const refs = analyzeDay(79).refs.filter(r => r.law === 'tasfiye');
  const range = refs.find(r => r.article === 51 && r.to === 57 && r.target && r.target.day === 79);
  assert.ok(range, 'بازهٔ مواد ۵۱ تا ۵۷ باید نمایه شود');
  assert.match(range.target.heading, /7\.6 صندوق‌ها/);
  const article58 = refs.find(r => r.article === 58 && r.target.day === 79);
  assert.ok(article58);
  assert.match(article58.target.heading, /7\.5 ماده ۵۸/);
});


test('بازه‌های قانون مبارزه با پولشویی به دو بخش درست هدایت می‌شوند', () => {
  const find = text => P.findReferences(text, {
    sourceDay: 109, paragraph: text, paragraphStart: 0,
    headingTrail: ['قانون مبارزه با پولشویی ۱۳۸۶'],
  }, index)[0];
  const firstRange = find('مواد ۴ تا ۷ مکرر قانون مبارزه با پولشویی');
  assert.equal(firstRange.law, 'poolshooyi');
  assert.equal(firstRange.status, 'linked');
  assert.match(firstRange.target.heading, /ماده ۴ تا ۷ مکرر/);
  const secondRange = find('مواد ۸ تا ۱۴ قانون مبارزه با پولشویی');
  assert.equal(secondRange.law, 'poolshooyi');
  assert.equal(secondRange.status, 'linked');
  assert.match(secondRange.target.heading, /مواد ۸ تا ۱۴/);
});

test('لینک محافظه‌کارانه: فقط قانون صریح یا سرتیتر دقیق همان روز لینک مستقیم است', () => {
  const find = (text, day, trail) => P.findReferences(text, {
    sourceDay: day, paragraph: text, paragraphStart: 0, headingTrail: trail || [],
  }, index)[0];
  // قانون صریح کنار ارجاع در روز غیرنمونه: لینک مستقیم
  const explicit = find('مادهٔ ۵۹۰ قانون تجارت اقامتگاه شخص حقوقی است.', 2);
  assert.equal(explicit.status, 'linked');
  assert.equal(explicit.law, 'comm');
  // حدس پیش‌فرض روز در روز غیرنمونه: انتخاب شفاف، نه لینک مستقیم
  const guessed = find('حکم مادهٔ ۱۰۰ در این فرض چیست؟', 2);
  assert.notEqual(guessed.status, 'linked');
  if (guessed.status === 'choices') assert.equal(guessed.reason, 'conservative-unverified-law');
  // روز نمونهٔ بازبینی‌شده از تنزل مستثناست
  const pilot = analyzeDay(1).refs.filter(r => r.status === 'linked');
  assert.ok(pilot.length >= 98);
  assert.ok(!analyzeDay(1).refs.some(r => r.reason === 'conservative-unverified-law'));
  // در ۱۷۱ روز، هر لینک مستقیم باید در طبقهٔ مطمئن باشد
  const report = audit171.audit();
  assert.ok(report.conservative.directLinked > 0);
  assert.ok(report.conservative.demoted > 0);
  assert.equal(report.totals.linked, report.conservative.directLinked);
});

test('رأی وحدت رویه به محل آموزش همان روز می‌رود، نه ذکر حاشیه‌ای درس دیگر', () => {
  const refs = analyzeDay(72).refs.filter(r => r.kind === 'precedent' && /۵۳۶/.test(r.text));
  assert.ok(refs.length >= 1);
  for (const r of refs) {
    assert.equal(r.status, 'linked');
    assert.equal(r.target.day, 72);
    assert.match(r.target.heading, /۵\.۲/);
  }
});

test('فعال‌سازی مرحله‌ای: لینک مستقیم محافظه‌کارانه در هر ۱۷۸ روز مرئی است', () => {
  const src = read('src/references.js');
  // قفل روزهای نمونه از نمایش برداشته شده؛ PILOT_DAYS فقط استثنای تنزل است
  assert.ok(!/if \(!PILOT_DAYS\.includes\(day\)/.test(src));
  assert.match(src, /day >= 1 && day <= 178/);
  // انتخاب احتمالی متمایز و با هشدار شفاف نشان داده می‌شود
  assert.match(src, /ref-probable/);
  assert.match(src, /مقصد احتمالی است و قطعی نیست/);
  // شمارش مرئی هر ۱۷۸ روز: مستقیم + انتخاب؛ بدون مقصد بی‌لینک
  let linked = 0, choices = 0, unresolved = 0, probable = 0;
  for (let d = 1; d <= 178; d++) {
    const { refs, counts } = analyzeDay(d);
    linked += counts.linked; choices += counts.choices; unresolved += counts.unresolved;
    probable += refs.filter(r => r.reason === 'conservative-unverified-law').length;
    if (!P.PILOT_DAYS.includes(d)) {
      for (const r of refs) {
        if (r.status === 'linked') assert.ok(P.isTrustedDirectLink(r) || r.trustedBy === 'explicit-law-name',
          'لینک مستقیم غیرمطمئن روز ' + d + ': ' + r.text);
      }
    }
  }
  assert.deepEqual([linked, choices, unresolved, probable], [5701, 9809, 332, 8915]);  // v62: +۲۰ ارجاع افزودهٔ روز ۸۳ با مقصد ممیزی‌شده؛ انتخاب‌ها احتمالی و شفاف‌اند
});
