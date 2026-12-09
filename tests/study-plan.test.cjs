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

test('three cycles allocate all 178 units sequentially each', () => {
  const { items, info, finish } = P.buildSchedule(P.DEFAULTS.start, P.DEFAULTS.exam);
  assert.equal(items.length, 534);
  assert.deepEqual(info.durations, [60, 45, 28]);
  assert.equal(info.compressed, false);
  assert.equal(finish, '2027-04-21');
  for (const c of [1, 2, 3]) {
    const a = items.filter(i => i.cycle === c);
    assert.equal(a.length, 178);
    assert.deepEqual(a.map(i => i.unit), Array.from({ length: 178 }, (_, i) => i + 1));
  }
  const perDay = c => {
    const m = {};
    items.filter(i => i.cycle === c).forEach(i => { m[i.date] = (m[i.date] || 0) + 1; });
    return Object.values(m);
  };
  assert.deepEqual(perDay(1).slice(0, 59), Array(59).fill(3));
  assert.equal(perDay(1)[59], 1);
  assert.deepEqual(perDay(2).slice(0, 44), Array(44).fill(4));
  assert.equal(perDay(2)[44], 2);
  assert.ok(perDay(3).every(n => n === 6 || n === 7));
  assert.equal(perDay(3).length, 28);
});

test('shorter window compresses cycles, longer window keeps buffer', () => {
  const short = P.cycleDurations('2026-12-10', '2027-03-01');
  assert.equal(short.compressed, true);
  assert.equal(short.durations.reduce((a, b) => a + b, 0), P.diffDays('2026-12-10', '2027-03-01'));
  const s = P.buildSchedule('2026-12-10', '2027-03-01');
  assert.equal(s.items.length, 534);
  const long = P.cycleDurations('2026-12-10', '2027-06-01');
  assert.deepEqual(long.durations, [60, 45, 28]);
  assert.ok(long.buffer > 0);
  assert.equal(P.cycleDurations('2027-01-01', '2026-01-01').ok, false);
});

test('status reports overdue/behind, ahead, pace and progress', () => {
  const state = P.normalizeState(null);
  // روز چهارم برنامه، هیچ‌کدام انجام نشده: ۹ واحد عقب
  let st = P.status(state, '2026-12-13', COURSES);
  assert.equal(st.behind, 9);
  assert.equal(st.onTrack, false);
  assert.equal(st.todayItems.length, 3);
  assert.ok(st.pace > 4);
  // انجام همهٔ تا امروز + یک واحد آینده: سر برنامه و جلو
  const done = {};
  st.items.filter(i => i.date <= '2026-12-13').forEach(i => { done[i.id] = 1; });
  done['c1-u13'] = 1;
  st = P.status({ ...state, done }, '2026-12-13', COURSES);
  assert.equal(st.behind, 0);
  assert.equal(st.onTrack, true);
  assert.equal(st.ahead, 1);
  assert.equal(st.byCycle[0].done, 13);
  assert.equal(st.byLesson[0].total, 34 * 3);
  assert.equal(st.byLesson[1].total, 16 * 3);
});

test('spaced reviews and weekly mock are separate tasks', () => {
  const st = P.status(null, '2026-12-16', COURSES); // هفتمین روز برنامه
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
  assert.equal(P.diffDays('2026-12-10', '2027-04-22'), 133);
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
  assert.match(sw, /const VER = 'ek-v12-study-plan'/);
  assert.match(sw, /'src\/study-plan\.js'/);
});
