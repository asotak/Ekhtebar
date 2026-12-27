const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Parser = require('../src/parser.js');

function dayMd(d) {
  return fs.readFileSync(path.join(__dirname, '../content-src/days/day-' + String(d).padStart(3, '0') + '.md'), 'utf8');
}

test('پاسخ‌چارچوب و تحلیل نمونه به فیلد پاسخ آیتم وصل می‌شود (مشاهدهٔ پاسخ)', () => {
  const md = ['# روز ۱ — نمونه', '', '## ۸. سؤال‌های واقعی آزمون‌های قبل', '',
    '### آزمون نمونه — اناطه', '', 'سؤال: قرار اناطه چیست؟', '',
    'پاسخ‌چارچوب: مادهٔ ۲۱ قانون آیین دادرسی کیفری؛ تعقیب معلق و پرونده موقتاً بایگانی می‌شود.', '',
    '### آزمون نمونه دوم', '', 'صورت سؤال دوم اینجاست و به اندازه کافی طولانی است.', '',
    '**تحلیل نمونه:** پاسخ تحلیلی کامل همین‌جا نوشته شده است.'].join('\n');
  const r = Parser.parseDay(md, 1);
  const real = r.written.filter(x => x.kind === 'real');
  assert.equal(real.length, 2);
  assert.match(real[0].answer, /مادهٔ ۲۱/);
  assert.match(real[1].answer, /پاسخ تحلیلی کامل/);
});

test('راهنمای پرونده‌ها در پاسخنامه به پروندهٔ هم‌شماره وصل می‌شود', () => {
  const md = ['# روز ۱ — نمونه', '', '## پرونده‌ها', '',
    '**پرونده ۱ — نمونه.** صورت پروندهٔ اول به اندازه کافی طولانی نوشته شده است تا آیتم شود.', '',
    '**پرونده ۲ — نمونه.** صورت پروندهٔ دوم هم به اندازه کافی طولانی نوشته شده است.', '',
    '## پاسخنامه', '', '### راهنمای پرونده‌ها', '',
    '1. پاسخ کامل پروندهٔ اول با مادهٔ حاکم.', '2. پاسخ کامل پروندهٔ دوم با مادهٔ حاکم.'].join('\n');
  const r = Parser.parseDay(md, 1);
  assert.equal(r.written.length, 2);
  assert.match(r.written[0].answer, /پاسخ کامل پروندهٔ اول/);
  assert.match(r.written[1].answer, /پاسخ کامل پروندهٔ دوم/);
});

test('هر سه سؤال واقعی روز ۱۱۱ در مشاهدهٔ پاسخ، پاسخ کامل دارند و حواله‌ای نیستند', () => {
  const r = Parser.parseDay(dayMd(111), 111);
  const real = r.written.filter(x => x.kind === 'real');
  assert.equal(real.length, 3);
  for (const it of real) {
    assert.ok(it.answer && it.answer.length > 200, it.title);
    assert.doesNotMatch(it.answer, /بسنده کن|حل‌نشده|را ببین/);
  }
  assert.match(real[0].answer, /نیابت/);
  assert.match(real[1].answer, /۲۸۳/);
});

test('هیچ سؤال واقعی در هر ۱۷۸ روز پاسخ خالی در مشاهدهٔ پاسخ ندارد', () => {
  let total = 0; const empty = [];
  for (let d = 1; d <= 178; d++) {
    const r = Parser.parseDay(dayMd(d), d);
    for (const it of r.written.filter(x => x.kind === 'real')) {
      total++;
      if (!it.answer || it.answer.trim().length < 100) empty.push(d + ':' + it.title);
    }
  }
  assert.ok(total >= 237, 'real total ' + total);
  assert.deepEqual(empty, []);
});

test('راهنمای تحلیلی و شماره‌گذاری **۱.** به پرونده وصل می‌شود', () => {
  const md = ['# روز ۱ — نمونه', '', '## پرونده‌ها', '',
    '**پرونده ۱ — نمونه.** صورت پروندهٔ اول به اندازه کافی طولانی نوشته شده است تا آیتم شود.', '',
    '**پرونده ۲ — نمونه.** صورت پروندهٔ دوم هم به اندازه کافی طولانی نوشته شده است.', '',
    '## پاسخنامه', '', '### راهنمای تحلیلی', '',
    '**۱.** پاسخ کامل پروندهٔ اول با مادهٔ حاکم و شرایطش.', '**۲.** پاسخ کامل پروندهٔ دوم با مادهٔ حاکم و شرایطش.'].join('\n');
  const r = Parser.parseDay(md, 1);
  assert.equal(r.written.length, 2);
  assert.match(r.written[0].answer, /پاسخ کامل پروندهٔ اول/);
  assert.match(r.written[1].answer, /پاسخ کامل پروندهٔ دوم/);
});
