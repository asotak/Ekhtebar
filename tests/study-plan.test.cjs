const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/study-plan.js');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const COURSES = [
  { id: 'civil', name: 'حقوق مدنی', from: 1, to: 34, c: '#111' },
  { id: 'bar', name: 'قوانین و مقررات وکالت', from: 163, to: 178, c: '#222' },
];

test('three cycles allocate all 178 units each, interleaved across lessons', () => {
  const { items, info, finish } = P.buildSchedule(P.DEFAULTS.start, P.DEFAULTS.exam);
  assert.equal(items.length, 534);
  assert.deepEqual(info.durations, [60, 45, 28]);
  assert.equal(info.compressed, false);
  assert.equal(finish, '2027-04-20');
  for (const c of [1, 2, 3]) {
    const a = items.filter(i => i.cycle === c);
    assert.equal(a.length, 178);
    assert.deepEqual(a.map(i => i.unit).sort((x, y) => x - y), Array.from({ length: 178 }, (_, i) => i + 1));
  }
  const perDay = c => {
    const m = {};
    items.filter(i => i.cycle === c).forEach(i => { m[i.date] = (m[i.date] || 0) + 1; });
    return Object.values(m);
  };
  assert.equal(perDay(1).filter(n => n === 3).length, 58);
  assert.equal(perDay(1).filter(n => n === 2).length, 2);
  assert.equal(perDay(2).filter(n => n === 4).length, 43);
  assert.equal(perDay(2).filter(n => n === 3).length, 2);
  assert.ok(perDay(3).every(n => n === 6 || n === 7));
  assert.equal(perDay(3).length, 28);
});

test('shorter window compresses cycles, longer window keeps buffer', () => {
  const short = P.cycleDurations('2026-12-09', '2027-03-01');
  assert.equal(short.compressed, true);
  assert.equal(short.durations.reduce((a, b) => a + b, 0), P.diffDays('2026-12-09', '2027-03-01'));
  const s = P.buildSchedule('2026-12-09', '2027-03-01');
  assert.equal(s.items.length, 534);
  const long = P.cycleDurations('2026-12-09', '2027-06-01');
  assert.deepEqual(long.durations, [60, 45, 28]);
  assert.ok(long.buffer > 0);
  assert.equal(P.cycleDurations('2027-01-01', '2026-01-01').ok, false);
});

test('status reports overdue/behind, ahead, pace and progress', () => {
  const state = P.normalizeState(null);
  // روز چهارم برنامه، هیچ‌کدام انجام نشده: ۹ واحد عقب
  let st = P.status(state, '2026-12-12', COURSES);
  assert.equal(st.behind, 9);
  assert.equal(st.onTrack, false);
  assert.equal(st.todayItems.length, 3);
  assert.ok(st.pace > 4);
  // انجام همهٔ تا امروز + یک واحد آینده: سر برنامه و جلو
  const done = {};
  st.items.filter(i => i.date <= '2026-12-12').forEach(i => { done[i.id] = 1; });
  done['c1-u13'] = 1;
  st = P.status({ ...state, done }, '2026-12-12', COURSES);
  assert.equal(st.behind, 0);
  assert.equal(st.onTrack, true);
  assert.equal(st.ahead, 1);
  assert.equal(st.byCycle[0].done, 13);
  assert.equal(st.byLesson[0].total, 34 * 3);
  assert.equal(st.byLesson[1].total, 16 * 3);
});

test('spaced reviews and weekly mock are separate tasks', () => {
  const st = P.status(null, '2026-12-15', COURSES); // هفتمین روز برنامه
  assert.deepEqual(st.reviews.map(r => r.back), [1, 3]);
  assert.ok(st.reviews.every(r => r.units.length === 3));
  assert.ok(st.mock);
  assert.equal(st.mock.done, false);
});

test('optional opening never marks mandatory; only explicit toggle does', () => {
  const state = P.normalizeState(null);
  const after = P.openOptional(state, 1);
  assert.deepEqual(after.done, {});
  const toggled = P.toggleDone(after, 'c1-u1', 123);
  assert.equal(toggled.done['c1-u1'], 123);
  assert.deepEqual(P.toggleDone(toggled, 'c1-u1').done, {});
  assert.deepEqual(state.done, {}); // ورودی دست‌نخورده
});

test('dates and corrupt state normalize safely (old backups)', () => {
  assert.equal(P.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(P.diffDays('2026-12-09', '2027-04-21'), 133);
  assert.equal(P.isDate('2027-02-30'), false);
  const s = P.normalizeState({ start: 'bad', done: [] });
  assert.equal(s.start, P.DEFAULTS.start);
  assert.deepEqual(s.done, {});
  assert.deepEqual(P.normalizeState(null).done, {});
});

test('plan UI is wired, optional study stays free, cache includes new file', () => {
  const main = read('src/main.js');
  const ui = read('src/study-plan.js');
  assert.match(main, /name === 'plan'/);
  assert.match(main, /'#\/plan', 'برنامهٔ سه‌دوره‌ای'/);
  assert.match(main, /studyPlan: await App\.planSnapshot\(\)/);
  assert.match(main, /App\.restorePlan\(j\.studyPlan \|\| null\)/);
  assert.match(ui, /مطالعهٔ اختیاری/);
  assert.match(ui, /href: '#\/lib'/);
  assert.match(ui, /انجام شد/);
  assert.match(read('index.html'), /src\/study-plan\.js/);
  const sw = read('sw.js');
  assert.match(sw, /const VER = 'ek-v15-auto-update'/);
  assert.match(sw, /'src\/study-plan\.js'/);
});

test('today has mandatory units and untouched old defaults migrate to today', () => {
  const st = P.status(null, '2026-12-09', COURSES);
  assert.deepEqual(st.todayItems.map(i => i.unit), [1, 82, 35]); // ترکیبی: مدنی، جزا، آیین دادرسی مدنی
  assert.equal(st.daysToExam, 133);
  assert.equal(st.phase, 'active');
  const migrated = P.normalizeState({ start: '2026-12-10', exam: '2027-04-22', done: {}, reviewDone: {}, mockDone: {} });
  assert.equal(migrated.start, '2026-12-09');
  assert.equal(migrated.exam, '2027-04-21');
  // حالت ذخیره‌شدهٔ نسخهٔ قدیمی حتی اگر برنامه باز شده و تاریخ هدف قدیمی (۲۹ اسفند) همگام شده باشد
  const migratedOldGoal = P.normalizeState({ start: '2026-12-10', exam: '2027-03-20', done: {}, reviewDone: {}, mockDone: {} });
  assert.equal(migratedOldGoal.start, '2026-12-09');
  assert.equal(migratedOldGoal.exam, '2027-04-21');
  const withProgress = P.normalizeState({ start: '2026-12-10', exam: '2027-04-22', done: { 'c1-u1': 1 } });
  assert.equal(withProgress.start, '2026-12-10'); // پیشرفت موجود جابه‌جا نمی‌شود
  assert.equal(withProgress.exam, '2027-04-22');
  const before = P.status({ start: '2026-12-20', exam: '2027-05-01' }, '2026-12-09', COURSES);
  assert.equal(before.phase, 'before');
  assert.equal(before.focusDate, '2026-12-20');
  assert.deepEqual(before.focusItems.map(i => i.unit), [1, 82, 35]);
});

test('missed weekly mock stays visible and invalid exam date is repaired', () => {
  const st = P.status(null, '2026-12-17', COURSES);
  assert.equal(st.mock.date, '2026-12-15');
  assert.equal(st.mock.overdue, true);
  const doneMock = P.status({ mockDone: { 'mock:2026-12-15': 1 } }, '2026-12-17', COURSES);
  assert.equal(doneMock.mock, null);
  assert.equal(P.normalizeState({ start: '2026-12-09', exam: '2026-12-01' }).exam, '2027-04-21');
});

test('home and plan name the lesson for every mandatory unit; one exam countdown', () => {
  const ui = read('src/study-plan.js');
  const main = read('src/main.js');
  const core = read('src/core.js');
  assert.match(ui, /groupedItems\(st\.focusItems/);
  assert.match(ui, /courseName\(it\.unit\) \+ ' · روز '/);
  assert.match(ui, /تکلیف اجباری امروز/);
  assert.match(ui, /App\.S\.settings\.goal = examIn\.value/);
  assert.match(main, /روز تا آزمون تقریبی/);
  assert.doesNotMatch(main, /روز تا هدف/);
  assert.match(core, /goal: '2027-04-21'/);
  assert.match(core, /goal === '2027-03-20'/);
});

test('daily mandatory study mixes lessons; no single-lesson day; weighted finish', () => {
  const lessonOf = u => P.LESSONS.findIndex(l => u >= l.from && u <= l.to);
  const { items } = P.buildSchedule(P.DEFAULTS.start, P.DEFAULTS.exam);
  for (const c of [1, 2, 3]) {
    const a = items.filter(i => i.cycle === c);
    const byDate = {};
    a.forEach(i => { (byDate[i.date] = byDate[i.date] || []).push(i.unit); });
    const days = Object.values(byDate);
    // هیچ روز تک‌درسی نیست
    assert.ok(days.every(day => new Set(day.map(lessonOf)).size >= 2), 'cycle ' + c);
    // ترتیب واحدهای هر درس حفظ می‌شود
    P.LESSONS.forEach((l, li) => {
      const seq = a.filter(i => lessonOf(i.unit) === li).map(i => i.unit);
      assert.deepEqual(seq, Array.from({ length: l.to - l.from + 1 }, (_, i) => l.from + i));
    });
    // همهٔ درس‌ها نزدیک پایان دور تمام می‌شوند (توزیع وزنی، نه تمام‌شدن زودهنگام درس کوچک)
    const finishDay = P.LESSONS.map((l, li) =>
      Math.max(...days.map((day, di) => day.some(u => lessonOf(u) === li) ? di : -1)));
    assert.ok(Math.min(...finishDay) >= days.length - 3, 'cycle ' + c + ' finish ' + finishDay);
    if (c < 3) {
      // دور اول و دوم: هر واحد روز از درس متفاوت
      assert.ok(days.every(day => new Set(day.map(lessonOf)).size === day.length), 'cycle ' + c + ' distinct');
    } else {
      // دور سوم: تکرار فقط اجتناب‌ناپذیر (مدنی ۳۴ و جزا ۲۹ واحد در ۲۸ روز)
      const dupDays = days.filter(day => new Set(day.map(lessonOf)).size < day.length).length;
      assert.ok(dupDays <= 7, 'cycle 3 dup days ' + dupDays);
      assert.ok(days.every(day => new Set(day.map(lessonOf)).size >= 4));
    }
  }
  // سه روز اول دور اول: هر روز ۳ درس متفاوت
  const first3 = [0, 1, 2].map(d => items.filter(i => i.cycle === 1 && i.dayIndex === d).map(i => i.unit));
  assert.deepEqual(first3, [[1, 82, 35], [2, 83, 111], [3, 84, 36]]);
});

test('completed ticks survive the interleaved schedule (same item ids)', () => {
  const done = { 'c1-u1': 111, 'c1-u82': 222, 'c2-u163': 333 };
  const st = P.status({ done }, '2026-12-09', COURSES);
  assert.equal(st.doneCount, 3);
  assert.deepEqual(st.todayItems.filter(i => st.state.done[i.id]).map(i => i.unit), [1, 82]);
  const ui = read('src/study-plan.js');
  assert.match(ui, /هیچ روزی فقط یک درس نیست/);
  assert.match(ui, /روش ترکیبی/);
});
