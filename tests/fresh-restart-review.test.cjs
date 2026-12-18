const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const History = require('../src/history.js');
const Plan = require('../src/study-plan.js');
const Exam = require('../src/exam.js');

function nineDue() {
  const rev = {};
  for (let i = 1; i <= 9; i++) {
    rev['c:cv1-001-' + i] = { t: 'c', day: 1, ref: 'cv1-001-' + i, due: '2026-12-17', step: -1, lapses: 0 };
  }
  return rev;
}

function loadApp() {
  const store = new Map();
  const App = {
    S: {
      settings: { goal: '2027-05-10', cap: 40 },
      read: { 1: 111 }, att: { 1: { 'qv1-001-x': { f: { c: 0, ts: 1 }, n: 1, w: 1, s: 0 } } },
      rev: nineDue(), ann: [{ id: 'a1', day: 1, note: 'یادداشت' }], wr: {}, marks: { 1: ['بخش'] },
      act: { '2026-12-17': { r: 1, q: 1, v: 40 } }, last: { day: 1, y: 10 }, extra: {}, final: {},
      holiday: { start: '2026-12-16' },
      archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] },
    },
    view: {},
    h: () => ({}), fa: x => String(x), $: () => null, $$: () => [],
    today: () => '2026-12-17',
    addDays: Plan.addDays,
    save() {}, async flush() { store.set('state', JSON.parse(JSON.stringify(App.S))); return true; },
    updBadge() { App.badge = App.dueCount(); },
    idb: {
      async get(k) { return store.has(k) ? JSON.parse(JSON.stringify(store.get(k))) : undefined; },
      async set(k, v) { store.set(k, JSON.parse(JSON.stringify(v))); return true; },
    },
  };
  store.set('studyPlan', {
    v: 2, start: '2026-12-18', exam: '2027-05-10',
    done: {}, reviewDone: {}, mockDone: {},
    archives: [{ archivedAt: 1, start: '2026-12-16', exam: '2027-05-10', done: { 'c1-u1': 1 }, reviewDone: {}, mockDone: {} }],
    legacyMigrated: true,
  });
  const window = { App, HistoryPure: History };
  const context = { window, App, console, setTimeout: () => 0, clearTimeout: () => {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/quiz.js'), 'utf8'), context);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/study-plan.js'), 'utf8'), context);
  return { App, store };
}

test('fresh restart archives 9 due reviews, badge/home due count becomes zero, preserved progress remains', async () => {
  const { App, store } = loadApp();
  assert.equal(App.dueList().length, 0, 'holiday hides queue before restart');
  App.S.holiday = null;
  assert.equal(App.dueCount(), 0, 'daily cap already consumed before restart');
  App.S.act['2026-12-17'].v = 0;
  assert.equal(App.dueCount(), 9);

  // کاربر قبلاً شروع تازه زده و تیک‌ها بایگانی شده‌اند؛ زدن دوباره با همان تاریخ باید صف ۹تایی را بایگانی کند.
  App.S.act['2026-12-17'].v = 40;
  App.S.holiday = { start: '2026-12-16' };
  assert.equal(await App.freshRestartPlan('2026-12-18', '2027-05-10'), true);
  assert.deepEqual(App.S.rev, {});
  assert.equal(App.dueList().length, 0);
  assert.equal(App.dueCount(), 0);
  assert.equal(App.badge, 0);
  assert.equal(App.S.holiday, null, 'old holiday must not hide the new queue');
  assert.equal(App.S.archive.reviewQueues.length, 1);
  assert.equal(App.S.archive.reviewQueues[0].reason, 'fresh-restart');
  assert.equal(App.S.archive.reviewQueues[0].start, '2026-12-18');
  assert.equal(Object.keys(App.S.archive.reviewQueues[0].items).length, 9);
  assert.equal(store.get('studyPlan').archives.length, 1, 'planner archive is not duplicated');
  assert.equal(App.S.read[1], 111, 'read progress intentionally preserved');
  assert.ok(App.S.att[1]['qv1-001-x'], 'attempts intentionally preserved');
  assert.equal(App.S.ann.length, 1, 'notes intentionally preserved');
  assert.deepEqual(App.S.marks, { 1: ['بخش'] }, 'marks intentionally preserved');

  // صف تازهٔ همان روز نباید زیر سقف مصرف‌شدهٔ پیش از شروع تازه پنهان شود.
  App.addReview('c:cv1-001-new', { t: 'c', day: 1, ref: 'cv1-001-new' }, '2026-12-17');
  assert.equal(App.dueCount(), 1);
});

test('repeated fresh restart is idempotent; a later queue archives separately without overwriting', async () => {
  const { App, store } = loadApp();
  App.S.holiday = null;
  await App.freshRestartPlan('2026-12-18', '2027-05-10');
  await App.freshRestartPlan('2026-12-18', '2027-05-10');
  assert.equal(App.S.archive.reviewQueues.length, 1, 'empty queue creates no duplicate archive');
  assert.equal(store.get('studyPlan').archives.length, 1);

  App.S.rev = nineDue();
  await App.freshRestartPlan('2026-12-18', '2027-05-10');
  assert.equal(App.S.archive.reviewQueues.length, 2, 'same keys archive as a separate entry');
  assert.equal(Object.keys(App.S.archive.reviewQueues[0].items).length, 9);
  assert.equal(Object.keys(App.S.archive.reviewQueues[1].items).length, 9);
  assert.deepEqual(App.S.rev, {});
});

test('preserve-ticks date change keeps planner ticks and does not archive review queue', async () => {
  const { App } = loadApp();
  App.S.holiday = null;
  assert.equal(await App.setPlanDates('2026-12-19', '2027-05-10'), true);
  assert.equal(Object.keys(App.S.rev).length, 9);
  assert.equal(App.S.archive.reviewQueues.length, 0);
  const state = { start: '2026-12-16', exam: '2027-05-10', done: { 'c1-u1': 1 }, reviewDone: {}, mockDone: {}, archives: [] };
  assert.deepEqual(Plan.changeDates(state, '2026-12-19', '2027-05-10').done, state.done);
});

test('invalid fresh-restart dates archive nothing', async () => {
  const { App } = loadApp();
  assert.equal(await App.freshRestartPlan('2027-05-10', '2026-12-18'), false);
  assert.equal(Object.keys(App.S.rev).length, 9);
  assert.equal(App.S.archive.reviewQueues.length, 0);
});

test('storage failure is not reported as success and retry does not duplicate archive', async () => {
  const { App } = loadApp();
  await App.loadPlan();
  const flush = App.flush;
  App.flush = async () => false;
  assert.equal(await App.freshRestartPlan('2026-12-18', '2027-05-10'), false);
  assert.equal(App.S.archive.reviewQueues.length, 1);
  App.flush = flush;
  assert.equal(await App.freshRestartPlan('2026-12-18', '2027-05-10'), true);
  assert.equal(App.S.archive.reviewQueues.length, 1);
});

test('review archive is included in backup and restore; legacy backup remains compatible', () => {
  const S = { rev: nineDue(), archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] }, act: {} };
  assert.equal(History.archiveReviewQueue(S, { reason: 'fresh-restart', start: '2026-12-18', exam: '2027-05-10', today: '2026-12-17', archivedAt: 123 }), 9);
  const payload = Exam.backupPayload({ state: S, topicState: null, studyPlan: null, extra: {}, contentVersion: 'ek-v24-learning-methods-p0-p1' }, 456);
  const restored = Exam.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.deepEqual(restored.state.rev, {});
  assert.equal(restored.state.archive.reviewQueues.length, 1);
  assert.equal(Object.keys(restored.state.archive.reviewQueues[0].items).length, 9);
  assert.equal(restored.state.archive.reviewQueues[0].archivedAt, 123);

  const legacy = Exam.restoreBackupData({ app: 'ekhtebar', state: { rev: nineDue() } });
  assert.equal(Object.keys(legacy.state.rev).length, 9, 'old backup restores its active queue as before');
  assert.throws(() => Exam.restoreBackupData({ app: 'ekhtebar', state: { archive: { reviewQueues: {} } } }), /archive\.reviewQueues/);
});

test('fresh-start date states: tomorrow has no planner review/mock due; past start surfaces overdue schedule', () => {
  const base = { start: '2026-12-18', exam: '2027-05-10', done: {}, reviewDone: {}, mockDone: {}, archives: [] };
  const before = Plan.status(base, '2026-12-17', []);
  assert.equal(before.phase, 'before');
  assert.equal(before.reviews.length, 0);
  assert.equal(before.mocks.length, 0);
  assert.ok(before.focusItems.every(it => !before.state.done[it.id]));

  const today = Plan.status({ ...base, start: '2026-12-17' }, '2026-12-17', []);
  assert.equal(today.reviews.length, 0);
  assert.equal(today.mocks.length, 0);

  const past = Plan.status({ ...base, start: '2026-12-01' }, '2026-12-17', []);
  assert.ok(past.overdue.length > 0);
  assert.ok(past.overdueReviews.length > 0);
  assert.ok(past.overdueMocks.length > 0);
});

test('fresh restart copy states queue archive and preserved progress accurately', () => {
  const plan = fs.readFileSync(path.join(__dirname, '../src/study-plan.js'), 'utf8');
  assert.match(plan, /کل صف فعال مرور و وضعیت جلسه\/بازگشت یادگیری بایگانی می‌شوند/);
  assert.match(plan, /نشان مرور صفر می‌شود/);
  assert.match(plan, /خوانده‌شده‌ها، پاسخ تست‌ها، یادداشت‌ها، نوشتنی‌ها و پیشرفت مباحث دست نمی‌خورد/);
  assert.match(plan, /ذخیرهٔ تاریخ‌ها.*تیک‌ها و صف مرور را حفظ می‌کند/);
});
