'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const QS = require('../src/quiz-session.js');
const Parser = require('../src/parser.js');
const Exam = require('../src/exam.js');

test('v64: مقصدهای خانه، درس، تست و پرونده در همهٔ جلسه‌های روز نام‌دارند', () => {
  const main = read('src/main.js'), reader = read('src/reader.js'), quiz = read('src/quiz.js'), study = read('src/study.js');
  assert.match(main, /App\.contextNav = function/);
  for (const src of [reader, quiz, study]) assert.match(src, /contextNav/);
  assert.match(quiz, /خروج به درس روز/);
  assert.match(quiz, /تست قبلی/); assert.match(quiz, /تست بعدی/);
  assert.match(study, /پرونده‌های روز/);
  assert.match(reader, /☰ فهرست/); assert.match(reader, /⋯ ابزارها/);
});

test('v64: تاریخچه با شناسهٔ ورودی است و لایه‌ها Back را می‌بندند', () => {
  const main = read('src/main.js');
  assert.match(main, /scrollRestoration = 'manual'/);
  assert.match(main, /App\._pendingTraversal/);
  assert.match(main, /App\.overlayOpened/);
  assert.match(main, /st\.ekOverlay/);
  assert.match(main, /route-view/);
  assert.match(main, /location\.replace\('#\/exam\/written'\)/);
  assert.match(main, /aria-current/);
  assert.match(main, /اینجا هستی/);
  assert.doesNotMatch(main, /App\.closeSheet\(\); App\.sheet\('گزارش ورود'/);
});

test('v64: اطمینان پیش‌فرض «مطمئن» نیست و انتخاب‌نشده مردد ثبت می‌شود', () => {
  const s = QS.createSession([{ day: 82, stableId: 'qv1-082-x', id: 1 }], { kind: 'day', day: 82 }, 1000, 'x');
  assert.deepEqual(s.conf, [null]);
  const back = QS.normalizeSession(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.conf, [null]);
  assert.match(read('src/quiz.js'), /hesitant/);
});

test('v64: مرور و مجموعهٔ مخلوط پس از reload/بازگشت پایدارند', () => {
  const study = read('src/study.js');
  assert.match(read('src/quiz.js'), /reviewSession/);
  assert.match(study, /_mixedWriteIds/);
  assert.match(study, /مجموعهٔ مخلوط تازه/);
  assert.match(read('src/core.js'), /reviewSession: null/);
});

test('v64: شناسهٔ پایدار نوشتنی و مسیرهای ناشناخته مقصد روشن دارند', () => {
  const study = read('src/study.js'), exam = read('src/exam.js');
  assert.match(study, /wv1-/);
  assert.match(study, /این بخش تمرین نوشتن پیدا نشد/);
  assert.match(exam, /این بخش تمرین آزمون پیدا نشد/);
  assert.match(exam, /settings\?backup=1/);
  assert.match(read('src/main.js'), /backup-card/);
});

test('v64: ارجاع احتمالی روی موبایل دیده می‌شود و بازگشت شبح نمی‌سازد', () => {
  const refs = read('src/references.js'), css = read('src/app.css');
  assert.match(css, /ref-probable::after/);
  assert.match(refs, /destDay/);
  assert.match(refs, /بازگشت به فهرست مقصدها/);
  assert.match(refs, /location\.replace\('#\/day\/' \+ entry\.day/);
  assert.match(refs, /if \(target\.day !== day\) App\._overlayRouteClear = true;\s+App\.closeSheet\(\);/);
});

test('v64: پشتیبان خراب و فایل بیش‌ازحد بزرگ رد می‌شود', () => {
  assert.throws(() => Exam.restoreBackupData({ app: 'ekhtebar', v: 2, state: { ann: [null] } }), /ann/);
  assert.throws(() => Exam.restoreBackupData({ app: 'ekhtebar', v: 2, state: { settings: { fs: 999 } } }), /settings\.fs/);
  const main = read('src/main.js');
  assert.match(main, /64 \* 1024 \* 1024/);
  assert.match(main, /files\.length > 400/);
  assert.match(main, /32 \* 1024 \* 1024/);
});

test('v64: فهرست عملی روز ۶۸ هشدار کاذب مجموعهٔ تست نمی‌سازد', () => {
  const md = read('content-src/days/day-068.md');
  const parsed = Parser.parseDay(md, 68);
  assert.equal(parsed.tests.length, 24);
  assert.ok(!parsed.issues.some(x => x.includes('کمتر از ۴ تست')));
});

test('v64: شروع و به‌روزرسانی صفحهٔ خالی یا از دست رفتن کار نمی‌سازد', () => {
  const main = read('src/main.js'), index = read('index.html');
  assert.match(index, /در حال باز کردن برنامه/);
  assert.match(main, /start\(\)\.catch/);
  assert.match(main, /App\.flush && App\.flush/);
  assert.match(main, /quizSession/);
  assert.match(main, /بررسی به‌روزرسانی انجام نشد/);
});
