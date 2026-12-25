'use strict';
/* قفل‌های ممیزی فنی ۲۰۲۶-۱۲-۲۲: مسیر برگشت، کارت بدون پاسخ، نشت null،
   ترتیب اسکریپت، قفل تأیید انتشار و نقش منابع. محتوای حقوقی را نمی‌سنجد. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const Parser = require('../src/parser.js');
const Learning = require('../src/learning.js');
const { validateAudit, validateSources } = require('../tools/source-roles.js');

test('core پیش از learning بارگذاری می‌شود و هیچ اسکریپت قانونی دوبار نیست', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('src/core.js') < html.indexOf('src/learning.js'), 'learning بدون App مرده می‌ماند');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(scripts).size, scripts.length, 'اسکریپت تکراری: ' + scripts.filter((s, i) => scripts.indexOf(s) !== i));
  assert.equal(scripts.length, 109); // + quiz-session.js در v60
});

test('کارت بدون پاسخ: شمارش کل و حذف از انتخاب خودکار', () => {
  let total = 0, answerless = 0; const days = [];
  for (let d = 1; d <= 178; d++) {
    const p = Parser.parseDay(read('content-src/days/day-' + String(d).padStart(3, '0') + '.md'), d);
    total += p.cards.length;
    const n = p.cards.filter(c => !c.back || !String(c.back).trim()).length;
    answerless += n; if (n) days.push(d);
  }
  assert.equal(total, 1211); // v63: کارت‌های درون‌خطی روزهای ۱۱۷ تا ۱۲۲ خوانا شدند
  assert.equal(answerless, 140);
  assert.equal(days.length, 27);
  const parsed = { cards: [{ stableId: 'a', back: '' }, { stableId: 'b', back: 'پاسخ' }, { stableId: 'c', back: '  ' }], goldItems: [] };
  assert.deepEqual(Learning.selectAutoCards(parsed, {}, 5).map(x => x.key), ['c:b']);
  const quiz = read('src/quiz.js');
  assert.match(quiz, /pruneAnswerlessCards/);
  assert.match(quiz, /archiveReview\(key\)/);
  assert.doesNotMatch(quiz, /برای این کارت پاسخ نوشته نشده است/);
});

test('برگشت به مبدأ: جلسهٔ مرور، پشتهٔ ناوبری، جست‌وجو و آزمون روز', () => {
  const main = read('src/main.js'), quiz = read('src/quiz.js'), reader = read('src/reader.js'), study = read('src/study.js');
  assert.match(main, /App\._navStack/);
  assert.match(main, /App\.navBack/);
  assert.match(main, /qp\.q = params\.q/, 'scope آزمون روز نباید در slice گم شود');
  assert.match(main, /#\/search' \+ \(q \|\| cs\.value/);
  assert.match(quiz, /App\._reviewSession/);
  assert.match(quiz, /session\.revealed/);
  assert.match(reader, /App\.navBack\('#\/lib\/' \+ course\.id\)/);
  assert.match(study, /App\.navBack\(listHash\)/);
  for (const f of ['src/quiz.js', 'src/study.js', 'src/exam.js']) {
    assert.doesNotMatch(read(f), /target: '_blank'/, f + ': پیوند روز باید هم‌زبانه باشد تا برگشت گم نشود');
  }
});

test('نشت خام null/undefined/NaN در مسیرهای رندر شناخته‌شده نیست', () => {
  const core = read('src/core.js');
  assert.match(core, /Number\.isFinite/);
  assert.match(core, /\[object Object\]/);
  for (const f of fs.readdirSync(path.join(root, 'src')).filter(x => x.endsWith('.js'))) {
    const s = read('src/' + f);
    assert.doesNotMatch(s, /\.append\((?:[^()]|\([^()]*\))*\?\s*(?:[^()]|\([^()]*\))*:\s*null\s*[,)]/, f + ': append شرطی با null متن «null» می‌سازد');
    assert.doesNotMatch(s, /\.prepend\((?:[^()]|\([^()]*\))*\?\s*(?:[^()]|\([^()]*\))*:\s*null\s*[,)]/, f);
  }
  assert.doesNotMatch(read('src/reader.js'), /el\.append\(bar, prog, tocBg, toc, sessionCard/);
});

test('قفل تأیید انتشار و نقش منابع واقعاً رد می‌کند', () => {
  const bad = msg => { throw new Error(msg); };
  assert.throws(() => validateAudit({ status: 'audited-local', releaseApproval: 'pending-user' }, bad), /approved/);
  assert.throws(() => validateAudit({ status: 'audited-local' }, bad), /approved/);
  assert.throws(() => validateAudit({ status: 'audited-local', releaseApproval: 'yes' }, bad), /approved/);
  assert.throws(() => validateAudit({ status: 'audited-local', releaseApproval: 'approved' }, bad), /تاریخ/);
  validateAudit({ status: 'audited-local', releaseApproval: 'approved', approvedOn: '2026-12-20', approvedBy: 'user' }, bad);

  const official = { name: 'رسمی', url: 'https://qavanin.ir/x', role: 'official' };
  const cross = { name: 'مقابله', url: 'https://example.com/y', role: 'cross-check' };
  validateSources([official, cross], 't', bad);
  assert.throws(() => validateSources([{ ...official, role: 'متن رسمی' }, cross], 't', bad), /نقش منبع/);
  assert.throws(() => validateSources([{ name: 'x', url: 'https://example.com/a' }, cross], 't', bad), /نقش منبع/);
  assert.throws(() => validateSources([{ name: 'x', url: 'https://shenasname.ir/a', role: 'official' }, cross], 't', bad), /غیررسمی/);
  assert.throws(() => validateSources([official, { ...cross, role: 'republication' }], 't', bad), /مقابله/);
  assert.throws(() => validateSources([{ name: 'x', url: 'https://example.com/a', role: 'republication' }, cross], 't', bad), /استثنا/);
  assert.throws(() => validateSources([{ name: 'x', url: 'https://example.com/a', role: 'republication', exception: { type: 'no-official-fetch' } }, cross], 't', bad), /استثنا/);
  assert.throws(() => validateSources([{ ...official, exception: { type: 'no-official-fetch', basis: 'x' } }, cross], 't', bad), /فقط برای بازنشر/);
  assert.throws(() => validateSources([{ name: 'x', url: 'https://example.com/a', role: 'primary-monthly' }, cross], 't', bad), /نقش منبع/);
  validateSources([{ name: 'x', url: 'https://example.com/a', role: 'republication', exception: { type: 'accepted-primary-republication', basis: 'تصمیم کاربر' } }, cross], 't', bad);
});

test('خروجی ساخته‌شده متن جاری/بخش‌بندی/جست‌وجو را تکرار نمی‌کند', () => {
  for (const dir of ['src/statutes', 'src/precedents']) {
    for (const f of fs.readdirSync(path.join(root, dir)).filter(x => x.endsWith('.js'))) {
      const s = read(dir + '/' + f);
      assert.ok(!s.includes('"currentText"'), dir + '/' + f);
      assert.ok(!s.includes('"searchText"'), dir + '/' + f);
      assert.ok(!s.includes('"segments"'), dir + '/' + f);
    }
  }
});

test('نمایش موبایل: scroll-margin، dvh و شکستن رشتهٔ بلند', () => {
  const css = read('src/app.css');
  assert.match(css, /scroll-margin-top/);
  assert.match(css, /max-height:88dvh/);
  assert.match(css, /@media\(max-width:480px\)\{\.two\{grid-template-columns:1fr\}/);
  assert.doesNotMatch(css, /border-inline-start:4px solid var\(--acc\)\}/);
});
