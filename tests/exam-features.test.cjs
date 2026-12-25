const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const X = require('../src/exam.js');
const Parser = require('../src/parser.js');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const LESSONS = ['civil', 'acp', 'comm', 'pen', 'cpp', 'reg', 'bar']
  .map(id => ({ id, name: id }));

function content() {
  const W = { __EK: { md: {} } };
  const dir = path.join(__dirname, '../src/content');
  fs.readdirSync(dir).filter(x => /^(days-.*|index)\.js$/.test(x)).sort().forEach(file => {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window: W }, { filename: file });
  });
  return W.__EK;
}

/* ---------- نمره، وزن و آستانه‌ها ---------- */
test('lesson average weights written 3 and oral 1, only when both exist', () => {
  assert.equal(X.weightedLesson(12, 16), 13);
  assert.equal(X.weightedLesson(10, 10), 10);
  assert.equal(X.weightedLesson(0, 20), 5);
  assert.equal(X.weightedLesson(14.5, 12.25), 13.94);
  assert.equal(X.weightedLesson(12, null), null);
  assert.equal(X.weightedLesson('', 12), null);
  assert.equal(X.weightedLesson(undefined, undefined), null);
  // خالی صفر نیست و نمرهٔ بیرون از بازه پذیرفته نمی‌شود
  assert.equal(X.scoreOrNull(''), null);
  assert.equal(X.scoreOrNull(0), 0);
  assert.equal(X.scoreOrNull(20), 20);
  assert.equal(X.scoreOrNull(20.5), null);
  assert.equal(X.scoreOrNull(-1), null);
  assert.equal(X.scoreOrNull('۱۲٫۵'), 12.5);
});

test('report card: five lessons at least 10 and overall 12, with honest missing scores', () => {
  const full = {};
  LESSONS.forEach(l => { full[l.id] = { written: 12, oral: 12 }; });
  let r = X.reportCard(LESSONS, full);
  assert.equal(r.allComplete, true);
  assert.equal(r.count10, 7);
  assert.equal(r.overall, 12);
  assert.equal(r.passing, true);

  // معدل ۱۲ ولی فقط چهار درس دست‌کم ۱۰: قبولی تمرینی نیست
  const four = {
    civil: { written: 20, oral: 20 }, acp: { written: 20, oral: 20 },
    comm: { written: 20, oral: 20 }, pen: { written: 20, oral: 20 },
    cpp: { written: 2, oral: 2 }, reg: { written: 2, oral: 2 }, bar: { written: 0, oral: 0 },
  };
  r = X.reportCard(LESSONS, four);
  assert.equal(r.count10, 4);
  assert.ok(r.overall >= 12);
  assert.equal(r.fiveAtLeast10, false);
  assert.equal(r.passing, false);

  // پنج درس دقیقاً ۱۰ و دو درس ۱۷: معدل ۱۲، هر دو آستانه برآورده
  const edge = {};
  LESSONS.forEach((l, i) => { edge[l.id] = i < 5 ? { written: 10, oral: 10 } : { written: 17, oral: 17 }; });
  r = X.reportCard(LESSONS, edge);
  assert.equal(r.overall, 12);
  assert.equal(r.passing, true);

  // ناقص: معدل کل و حکم قبولی داده نمی‌شود، میانگین جزئی جدا می‌آید
  r = X.reportCard(LESSONS, { civil: { written: 16, oral: 12 }, acp: { written: 18 } });
  assert.equal(r.completeCount, 1);
  assert.equal(r.rows[0].weighted, 15);
  assert.equal(r.rows[1].weighted, null);
  assert.equal(r.rows[1].atLeast10, null);
  assert.equal(r.overall, null);
  assert.equal(r.overallAtLeast12, null);
  assert.equal(r.partialAverage, 15);
  assert.equal(r.passing, null);

  r = X.reportCard(LESSONS, {});
  assert.equal(r.completeCount, 0);
  assert.equal(r.partialAverage, null);
  assert.equal(r.passing, null);
});

test('session score needs every question scored', () => {
  assert.equal(X.sessionScore([10, 14, 12]), 12);
  assert.equal(X.sessionScore([10, '', 12]), null);
  assert.equal(X.sessionScore([]), null);
  assert.equal(X.sessionScore([0, 20]), 10);
});

/* ---------- انتخاب سؤال و وضعیت جلسه ---------- */
test('written selection is per lesson, real first, labelled fallback only when needed', () => {
  const pool = [
    { id: '1:w0', day: 1, course: 'civil', kind: 'analytic', title: 'تحلیلی یک', a: false },
    { id: '2:w0', day: 2, course: 'civil', kind: 'analytic', title: 'تحلیلی دو', a: false },
    { id: '82:w0', day: 82, course: 'pen', kind: 'real', title: 'واقعی اول', a: true },
    { id: '82:w1', day: 82, course: 'pen', kind: 'real', title: 'واقعی اول', a: true }, // تکراری همان روز
    { id: '83:w0', day: 83, course: 'pen', kind: 'real', title: 'واقعی دوم', a: false },
    { id: '84:w0', day: 84, course: 'pen', kind: 'case', title: 'پرونده', a: true },
  ];
  let s = X.selectQuestions(pool, { courseId: 'pen', count: 2, rand: () => 0 });
  assert.equal(s.realAvailable, 2); // تکراری یک بار شمرده شد
  assert.deepEqual(s.items.map(i => i.kind), ['real', 'real']);
  assert.equal(s.items[0].a, true); // پاسخ‌دار در اولویت
  assert.equal(s.usedFallback, false);
  assert.ok(s.items.every(i => i.course === 'pen'));

  s = X.selectQuestions(pool, { courseId: 'pen', count: 3, rand: () => 0 });
  assert.equal(s.usedFallback, true);
  assert.equal(s.items[2].fallback, true);
  assert.equal(s.items[2].kind, 'case');

  s = X.selectQuestions(pool, { courseId: 'civil', count: 5, rand: () => 0 });
  assert.equal(s.noReal, true);
  assert.ok(s.items.every(i => i.fallback));
  assert.equal(s.shortfall, 3);
});

test('answers stay hidden until a written or oral session ends', () => {
  let s = X.createSession('written');
  assert.equal(X.answersVisible(s), false);
  assert.equal(X.endSession(s).phase, 'setup'); // جلسهٔ شروع‌نشده پاسخ نشان نمی‌دهد
  s = X.startSession(s, 1000);
  assert.equal(s.phase, 'running');
  assert.equal(X.sessionLocked(s), true);
  assert.equal(X.answersVisible(s), false);
  s = X.endSession(s, 2000);
  assert.equal(X.answersVisible(s), true);
  assert.equal(X.sessionLocked(s), false);

  let o = X.startSession(X.createSession('oral'), 1000);
  assert.equal(o.phase, 'thinking');
  assert.equal(X.answersVisible(o), false);
  o = X.advanceOral(o, 2000);
  assert.equal(o.phase, 'speaking');
  assert.equal(X.answersVisible(o), false);
  o = X.advanceOral(o, 3000);
  assert.equal(o.phase, 'ended');
  assert.equal(X.answersVisible(o), true);
});

test('real content: every lesson can run a session and an article drill', () => {
  const ek = content();
  const ranges = [['civil', 1, 34], ['acp', 35, 61], ['comm', 62, 81], ['pen', 82, 110],
    ['cpp', 111, 137], ['reg', 138, 162], ['bar', 163, 178]];
  const pool = ek.index.flatMap(m => (m.written || []).map(w => Object.assign({}, w,
    { day: m.day, course: ranges.find(c => m.day >= c[1] && m.day <= c[2])[0] })));
  for (const [id, from, to] of ranges) {
    const s = X.selectQuestions(pool, { courseId: id, count: 5, rand: () => 0.42 });
    assert.equal(s.items.length, 5, id);
    assert.ok(s.items.every(i => i.course === id), id);
    if (s.realAvailable >= 5) assert.ok(s.items.every(i => i.kind === 'real' && !i.fallback), id);
    let articles = 0;
    for (let d = from; d <= to; d++) articles += X.extractArticles(ek.md[String(d).padStart(3, '0')], d).length;
    assert.ok(articles >= 20, id + ' articles: ' + articles);
  }
});

test('article extraction takes statute lines and headings, not prose mentions or tables', () => {
  const md = [
    '# روز ۱', '## متن مواد', '### اهلیت',
    '**ماده ۹۵۷:** حمل از حقوق مدنی متمتع می‌گردد، مشروط بر اینکه زنده متولد شود.',
    '',
    'ماده ۲۱۲ می‌گوید باطل و این اشارهٔ وسط نثر است و نباید تمرین ماده شود.',
    '| ماده ۳۰۰ | ردیف جدول نباید بیاید چون متن ماده نیست |',
    '> **ماده ۴۰۰:** نقل‌قول حاشیه‌ای هم تمرین ماده نیست و نباید بیاید.',
    '### مادهٔ ۵ [تأییدشده]',
    'متن مادهٔ پنج در پاراگراف زیر سرتیتر آمده است و به اندازهٔ کافی بلند است.',
    '',
    '**مادهٔ ۵۷۱ ـ** سازمان قضایی نیروهای مسلح شامل دادسرا و دادگاه‌های نظامی است.',
  ].join('\n');
  const out = X.extractArticles(md, 1);
  assert.deepEqual(out.map(a => a.article), [957, 5, 571]);
  assert.equal(out[0].heading, 'اهلیت');
  assert.match(out[0].text, /حمل از حقوق مدنی/);
});

/* ---------- دفتر خطا و صف مرور ---------- */
test('error causes include directive and learning causes and feed the existing review schema', () => {
  assert.deepEqual(X.CAUSE_IDS, ['article-not-found', 'rule-unknown', 'wrong-application', 'time', 'presentation', 'cross-out', 'outside-box', 'uncertain-answer', 'illegible', 'qualifier-exception', 'similar-institution', 'deadline-authority', 'misread']);
  assert.equal(X.makeErrorEntry({ cause: 'bad-cause' }), null);
  const w = X.makeErrorEntry({ source: 'written', cause: 'time', course: 'cpp', day: 111, ref: '111:w0', title: 'اناطه', score: 8 }, 1000, 'e1');
  assert.deepEqual(X.reviewTarget(w), { key: 'w:111:w0', item: { t: 'w', day: 111, ref: '111:w0', legacyRef: null } });
  const o = X.makeErrorEntry({ source: 'oral', cause: 'rule-unknown', day: 82, ref: '82:w1' }, 2000, 'e2');
  assert.equal(X.reviewTarget(o).key, 'w:82:w1');
  const q = X.makeErrorEntry({ source: 'quiz', cause: 'wrong-application', day: 1, ref: '3' }, 3000, 'e3');
  assert.deepEqual(X.reviewTarget(q), { key: 'q:1:3', item: { t: 'q', day: 1, ref: '3', legacyRef: null } });
  const d = X.makeErrorEntry({ source: 'drill', cause: 'article-not-found', day: 133, ref: '۳-۵. مواد ۶۰۲ تا ۶۱۳', elapsedMs: 95000 }, 4000, 'e4');
  assert.deepEqual(X.reviewTarget(d).item, { t: 's', day: 133, ref: '۳-۵. مواد ۶۰۲ تا ۶۱۳' });
  assert.equal(d.elapsedMs, 95000);
  const all = [w, o, q, d];
  assert.deepEqual(X.filterErrors(all, { cause: 'time' }).map(e => e.id), ['e1']);
  assert.deepEqual(X.filterErrors(all, {}).map(e => e.id), ['e4', 'e3', 'e2', 'e1']); // تازه‌ترین اول
  assert.deepEqual(X.filterErrors(all, { source: 'quiz' }).map(e => e.id), ['e3']);
});

/* ---------- پشتیبان و بازیابی واقعی ---------- */
test('backup reminder is due weekly, snoozable, and quiet after a backup', () => {
  const now = 100 * 86400000;
  assert.equal(X.backupDue({}, now), true);
  assert.equal(X.backupDue({ lastBackupAt: now - 6 * 86400000 }, now), false);
  assert.equal(X.backupDue({ lastBackupAt: now - 7 * 86400000 }, now), true);
  const snoozed = X.snoozeBackup({}, 3, now);
  assert.equal(X.backupDue(snoozed, now + 2 * 86400000), false);
  assert.equal(X.backupDue(snoozed, now + 4 * 86400000), true);
});

test('automated restore: exported backup round-trips state, exam data, topics, plan and imported days', () => {
  const state = {
    v: 1, read: { 1: 111 }, rev: { 'w:111:w0': { t: 'w', day: 111, ref: '111:w0', due: '2026-12-16', step: -1, lapses: 0 } },
    ann: [{ id: 'a1', day: 1, quote: 'اهلیت', note: 'یادداشت', hl: true, ts: 1 }],
    exam: Object.assign(X.emptyExam(), {
      sessions: [{ id: 's1', course: 'cpp', score: 13.5, items: [] }],
      errors: [X.makeErrorEntry({ source: 'written', cause: 'presentation', day: 111, ref: '111:w0' }, 5000, 'e9')],
      scores: { cpp: { written: 13.5, oral: 11 } },
      backup: { lastBackupAt: 123456 },
      checklist: { docs: 999 },
    }),
  };
  const payload = X.backupPayload({
    state,
    topicState: { schemaVersion: 1, topics: { 'civil.x': { attempts: 3, correct: 2 } } },
    studyPlan: { v: 2, start: '2026-12-09', exam: '2027-04-21', done: { 'c1-u1': 1 } },
    extra: { 'x:111': { md: '# روز ۱۱۱' } },
  }, 777);
  assert.equal(payload.app, 'ekhtebar');
  assert.equal(payload.v, 2);
  // همان مسیر فایل واقعی: متن JSON، خواندن دوباره، بازیابی
  const restored = X.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.deepEqual(restored.state, state);
  assert.equal(restored.state.exam.scores.cpp.written, 13.5);
  assert.equal(restored.state.exam.errors[0].cause, 'presentation');
  assert.equal(restored.topicState.topics['civil.x'].attempts, 3);
  assert.equal(restored.studyPlan.done['c1-u1'], 1);
  assert.equal(restored.extra['x:111'].md, '# روز ۱۱۱');
  restored.state.read[1] = 0;
  assert.equal(state.read[1], 111); // بازیابی رونوشت است، نه همان شیء

  // پشتیبان کهنه بدون مبحث، برنامه و دادهٔ آزمون
  const legacy = X.restoreBackupData({ app: 'ekhtebar', v: 1, state: { v: 1, read: { 2: 5 } } });
  assert.equal(legacy.topicState, null); // نبودن در پشتیبان کهنه یعنی نگه‌داشتن فعلی
  assert.equal(legacy.studyPlan, null);
  assert.equal(legacy.state.read[2], 5);
  assert.deepEqual(X.normalizeExam(legacy.state.exam), X.emptyExam());

  // فایل نامعتبر و کلید دست‌کاری‌شده
  assert.throws(() => X.restoreBackupData({ app: 'other', state: {} }), /معتبر نیست/);
  assert.throws(() => X.restoreBackupData(null), /معتبر نیست/);
  const tampered = X.restoreBackupData({ app: 'ekhtebar', state: {}, extra: { state: { hacked: 1 }, 'x:1': { md: 'x' } } });
  assert.deepEqual(Object.keys(tampered.extra), ['x:1']);
});

/* ---------- چک‌لیست، هشدار، روز ۱۳۳ و سیم‌کشی ---------- */
test('exam-day checklist carries every directive point and the undated-PDF warning', () => {
  const text = X.CHECKLIST.map(i => i.text).join(' ');
  for (const phrase of ['سه روز پیش', '۳۰ دقیقه', 'نمرهٔ صفر', 'اصل پروانهٔ معتبر کارآموزی',
    'اصل کارت ملی', 'کارت ورود', 'بدون شرح و بدون حاشیه‌نویسی', 'تلفن', 'چه استفاده بشود چه نشود',
    'فقط داخل کادر', 'پشت برگه اعتبار ندارد', 'آبی یا مشکی', 'نشانهٔ شناسایی',
    'مشخص و قطعی', 'خوانا و بدون خط‌خوردگی', 'نمره نمی‌گیرد']) {
    assert.ok(text.includes(phrase), phrase);
  }
  assert.match(X.CHECKLIST_NOTE, /تاریخ صدور ندارد/);
  assert.match(X.CHECKLIST_NOTE, /اطلاعیهٔ جاری کانون/);
  assert.equal(new Set(X.CHECKLIST.map(i => i.id)).size, X.CHECKLIST.length);
});

test('day 133 splits into four study parts plus practice from its own headings, or none if they move', () => {
  const ek = content();
  const parts = X.day133Parts(Parser.parseDay(ek.md['133'], 133).headings);
  assert.equal(parts.length, 5);
  assert.equal(parts[0].fromText, null);
  assert.match(parts[1].fromText, /۶۱۴/);
  assert.match(parts[2].fromText, /۶۴۹/);
  assert.match(parts[4].fromText, /سؤال‌های واقعی/);
  assert.equal(parts[4].toText, null);
  assert.deepEqual(X.day133Parts([{ level: 2, text: 'چیز دیگری' }]), []);
  // برنامه‌ریز و ۱۷۸ واحد دست نخورده‌اند
  const plan = require('../src/study-plan.js');
  assert.equal(plan.UNITS, 178);
  assert.equal(plan.buildSchedule(plan.DEFAULTS.start, plan.DEFAULTS.exam).items.length, 534);
});

test('exam UI is wired, locked during sessions, disclaimed, cached and printable', () => {
  const main = read('src/main.js'), exam = read('src/exam.js'), css = read('src/app.css');
  const study = read('src/study.js'), plan = read('src/study-plan.js'), reader = read('src/reader.js');
  assert.match(main, /name === 'exam'\) r = await App\.view\.exam/);
  assert.match(main, /'#\/exam', 'تمرین آزمون واقعی'/);
  assert.match(main, /if \(App\.examLocked\)/);
  assert.match(main, /history\.replaceState\(\{ ekEntry: navEntryId\(\) \}, '', App\.examLockedHash\)/);
  assert.match(main, /App\.renderBackupReminder\(el\)/);
  assert.match(main, /lastBackupAt: Date\.now\(\)/);
  assert.match(css, /body\.exam-locked #top,body\.exam-locked #nav/);
  assert.match(css, /@page\{size:A4/);
  assert.match(css, /\.sheet-box\{/);
  // جلسهٔ واقعی: کاغذ و کادر، بدون کادر تایپی، پیش‌فرض تمرینی
  assert.match(exam, /دست‌نویس و فقط داخل کادر هر سؤال روی کاغذ/);
  assert.match(exam, /در برنامه هیچ کادر تایپی نیست/);
  assert.match(exam, /پیش‌فرض تمرینی، نه رسمی/);
  assert.match(exam, /جایگزین تمرینی/);
  assert.doesNotMatch(exam.slice(exam.indexOf('function runWritten'), exam.indexOf('function scoreWritten')), /textarea/);
  assert.match(exam, /داخل کادرها هیچ نشانهٔ شناسایی ننویس/);
  // هشدار پاسخ تحلیلی هر جا پاسخ سؤال واقعی دیده می‌شود
  assert.match(X.DISCLAIMER, /کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست/);
  assert.match(study, /App\.realAnswerDisclaimer\(\)/);
  assert.match(reader, /realAnswerDisclaimer/);
  assert.match(read('src/topic-ui.js'), /realAnswerDisclaimer/);
  assert.match(main, /کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست/);
  // ناسازگاری آزمون هفتگی برنامه‌ریز برطرف شد: یک درس در هر جلسه
  assert.doesNotMatch(plan, /شبیه‌سازی نوشتاری ۹۰ دقیقه‌ای از هر هفت درس/);
  assert.match(plan, /یک جلسهٔ نوشتاری واقعی از یک درس در هر هفته/);
  assert.match(plan, /href: '#\/exam\/written'/);
  assert.doesNotMatch(study, /شبیه‌سازی آزمون ۹۰ دقیقه‌ای/);
  // فایل تازه در صفحه و پیش‌حافظه، با نسخهٔ کش تازه
  assert.match(read('index.html'), /src\/exam\.js/);
  const sw = read('sw.js') + read('src/precache-manifest.js');
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/); assert.match(sw, /const VER = self\.AppVersion\.cache/);
  assert.match(sw, /"src\/exam\.js"/);
  // دادهٔ تازه افزایشی است
  assert.match(read('src/core.js'), /exam: \{ v: 1, sessions: \[\]/);
  assert.match(read('src/quiz.js'), /App\.errorCausePicker/);
});

test('embedded answers never reach a session prompt', () => {
  const pool = [
    { id: '73:w0', day: 73, course: 'comm', kind: 'real', title: 'سؤال‌های واقعی آزمون و پاسخ نمونه', a: false },
    { id: '118:w9', day: 118, course: 'comm', kind: 'case', title: 'پاسخنامه', a: false },
    { id: '76:w0', day: 76, course: 'comm', kind: 'real', title: 'سؤال واقعی', a: true },
  ];
  const s = X.selectQuestions(pool, { courseId: 'comm', count: 5, rand: () => 0 });
  assert.deepEqual(s.items.map(i => i.id), ['76:w0']);
  const item = X.safeItem({ prompt: 'صورت سؤال این است؟\n\n**راهنمای پاسخ آموزشی:** حکم چنین است.', answer: '' });
  assert.equal(item.prompt, 'صورت سؤال این است؟');
  assert.match(item.answer, /حکم چنین است/);
  // پاسخ جدا دست نمی‌خورد
  assert.equal(X.safeItem({ prompt: 'سؤال؟', answer: 'پاسخ' }).answer, 'پاسخ');
});

test('exam state normalizes in place so an open view never loses live mutations', () => {
  const raw = { sessions: [], activeWritten: { items: [{ id: '1:w0' }], endsAt: 9 } };
  const e = X.normalizeExam(raw);
  assert.equal(e, raw);
  assert.deepEqual(e.errors, []);
  e.activeWritten = null;
  assert.equal(raw.activeWritten, null);
  assert.match(read('src/main.js'), /activeExam && Date\.now\(\) < activeExam\.endsAt/);
});

test('active oral session survives reload on the same wall-clock timeline', () => {
  const t0 = 1000000;
  const active = {
    course: 'cpp', thinkMin: 2, speakMin: 5, phase: 'thinking',
    startedAt: t0, phaseEndsAt: t0 + 2 * 60000,
    item: { id: '111:w0', day: 111, kind: 'real', course: 'cpp', fallback: false },
  };
  // بازبارگذاری وسط فکر کردن: همان سؤال، همان پایان مرحله
  let s = X.oralStatus(active, t0 + 60000);
  assert.equal(s.phase, 'thinking');
  assert.equal(s.phaseEndsAt, t0 + 120000);
  assert.equal(s.item.id, '111:w0');
  assert.equal(X.answersVisible(s), false);
  // غیبت تا بعد از فکر کردن: گفتن از پایان فکر کردن حساب می‌شود، نه از لحظهٔ برگشت
  s = X.oralStatus(active, t0 + 3 * 60000);
  assert.equal(s.phase, 'speaking');
  assert.equal(s.speakingAt, t0 + 120000);
  assert.equal(s.phaseEndsAt, t0 + 7 * 60000);
  assert.equal(X.answersVisible(s), false);
  // غیبت تا بعد از هر دو: پایان‌یافته و آمادهٔ نمره، نه گمشده
  s = X.oralStatus(active, t0 + 8 * 60000);
  assert.equal(s.phase, 'ended');
  assert.equal(s.endedAt, t0 + 7 * 60000);
  assert.equal(X.answersVisible(s), true);
  // شروع دستی گفتن هم با همان ساعت ذخیره‌شده برمی‌گردد
  const manual = Object.assign({}, active, { phase: 'speaking', speakingAt: t0 + 30000, phaseEndsAt: t0 + 30000 + 5 * 60000 });
  assert.equal(X.oralStatus(manual, t0 + 60000).phaseEndsAt, manual.phaseEndsAt);
  assert.equal(X.oralStatus(manual, t0 + 400000).phase, 'ended');
  assert.equal(X.oralStatus(null, t0), null);
  // دادهٔ خراب یا کهنه، جلسهٔ خیالی نمی‌سازد
  assert.equal(X.normalizeExam({ activeOral: { phase: 'thinking' } }).activeOral, null);
  assert.equal(X.normalizeExam({}).activeOral, null);
  assert.deepEqual(X.normalizeExam({ activeOral: active }).activeOral, active);
  // مسیرهای دیگر وسط شفاهی تمام‌نشده به خود شفاهی برمی‌گردند
  const main = read('src/main.js');
  assert.match(main, /window\.ExamPure\.oralStatus\(App\.S\.exam\.activeOral, Date\.now\(\)\)/);
  assert.match(main, /activeOral\.phase !== 'ended'/);
  assert.match(main, /location\.hash = '#\/exam\/oral'/);
  const exam = read('src/exam.js');
  assert.match(exam, /E\.activeOral = active; App\.save\(\); await App\.flush\(\);/);
  assert.match(exam, /E\.activeOral = null; App\.save\(\); App\.flush\(\); App\.toast\('شفاهی ثبت شد'\)/);
});

test('written and oral sessions are mutually exclusive, even when expired and unscored', () => {
  const written = { activeWritten: { items: [{ id: '1:w0' }], endsAt: 1 }, activeOral: null };
  const oral = { activeWritten: null, activeOral: { phase: 'ended', item: { id: '1:w0', day: 1 }, phaseEndsAt: 1 } };
  assert.equal(X.blockingSession(written, 'oral'), 'written');
  assert.equal(X.blockingSession(written, 'written'), null);
  assert.equal(X.blockingSession(oral, 'written'), 'oral');
  assert.equal(X.blockingSession(oral, 'oral'), null);
  assert.equal(X.blockingSession(X.emptyExam(), 'oral'), null);
  const exam = read('src/exam.js');
  assert.match(exam, /blockingSession\(E, 'written'\)\) return blockedView\(el, 'oral'\)/);
  assert.match(exam, /blockingSession\(E, 'oral'\)\) return blockedView\(el, 'written'\)/);
  assert.match(exam, /blockingSession\(App\.examState\(\), 'written'\)/);
  assert.match(exam, /blockingSession\(App\.examState\(\), 'oral'\)/);
  assert.match(exam, /active\.endsAt = Math\.min\(active\.endsAt, Date\.now\(\)\)/);
});

test('day 133 hidden targets are revealed and the active button tells the truth', () => {
  const reader = read('src/reader.js');
  assert.match(reader, /const activeBtn = part \? btn : allBtn/);
  assert.match(reader, /b === activeBtn/);
  assert.match(reader, /revealAll = \(\) => showPart\(null, allBtn, true\)/);
  assert.match(reader, /if \(revealAll && isHidden\(hd\)\) revealAll\(\); hd\.scrollIntoView/);
  assert.match(reader, /if \(revealAll && isHidden\(hit\)\) revealAll\(\); hit\.scrollIntoView/);
});

test('backup time is recorded only after the file is built and the download starts', () => {
  const main = read('src/main.js');
  const fn = main.slice(main.indexOf('async function exportBackup'), main.indexOf('async function importBackup'));
  assert.ok(fn.indexOf('backupPayload') < fn.indexOf('download('));
  assert.ok(fn.indexOf('download(') < fn.indexOf('lastBackupAt: Date.now()'));
  assert.match(fn, /catch \(e\) \{ exam\.backup = previous; throw e; \}/);
});

test('article drill text stops at notes and traps but keeps quoted statute and lists', () => {
  const md = [
    '# روز ۸', '## مواد',
    '**ماده ۸۶۱:** موجب ارث دو امر است: نسب و سبب و این متن کامل ماده برای تمرین است.',
    '> 🔑 نکته: این نکتهٔ جزوه است و نباید در متن ماده بیاید.',
    '> ⚖️ تضاد با قرابت: این هم تحلیل جزوه است.',
    '',
    '**ماده ۱۰۴۵:** نکاح با اقارب نسبی ذیل ممنوع است، اگرچه قرابت حاصل از شبهه یا زنا باشد:',
    '۱) نکاح با پدر و اجداد و با مادر و جدات، هر قدر بالا برود',
    '- دام: این دام جزوه است و نباید بیاید.',
    '',
    '**ماده ۹۴ [تأییدشده]:**',
    '> شرکت با مسئولیت محدود شرکتی است که بین دو یا چند نفر برای امور تجارتی تشکیل شده است.',
    '',
    '### ماده ۳۰۵ — حق واخواهی',
    '> «محکوم‌علیه غایب حق دارد به حکم غیابی اعتراض نماید. این اعتراض واخواهی نامیده می‌شود.»',
    '',
    '**ماده ۱۰۱۵:** وظایف و مسئولیت‌های امین، همان است که برای قیم مقرر است و متن ماده همین است.',
    '**مواد ۱۰۱۹ تا ۱۰۲۳ (خلاصه):** خلاصهٔ مواد دیگر نباید ادامهٔ این ماده شود.',
  ].join('\n');
  const out = X.extractArticles(md, 8);
  const by = n => out.find(a => a.article === n);
  assert.doesNotMatch(by(861).text, /نکتهٔ جزوه|تضاد/);
  assert.match(by(1045).text, /نکاح با پدر/);
  assert.doesNotMatch(by(1045).text, /دام جزوه/);
  assert.match(by(94).text, /شرکت با مسئولیت محدود/);
  assert.match(by(305).text, /واخواهی نامیده می‌شود/);
  assert.doesNotMatch(by(1015).text, /خلاصهٔ مواد دیگر/);
});
