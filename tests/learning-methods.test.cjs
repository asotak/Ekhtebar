'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const L = require('../src/learning.js');
const H = require('../src/history.js');
const Plan = require('../src/study-plan.js');
const Exam = require('../src/exam.js');
const read = p => fs.readFileSync(p, 'utf8');

test('session completion is distinct from read and delayed pass needs +10/+21', () => {
  const s = { checks: {}, returns: {} };
  assert.equal(L.unitStatus({ session: s, read: true }), 'read');
  L.SESSION_STEPS.forEach(x => { s.checks[x.id] = true; });
  s.errorState = 'none';
  assert.equal(L.sessionComplete(s), true);
  assert.equal(L.unitStatus({ session: s, read: true }), 'session-complete');
  s.returns['3'] = { result: 'pass' };
  assert.equal(L.delayedPassed(s), false);
  s.returns['10'] = { result: 'pass' };
  assert.equal(L.unitStatus({ session: s, read: true }), 'delayed-passed');
});

test('core/reserve preserves cycle-2 measurement material', () => {
  const tests = Array.from({ length: 16 }, (_, i) => ({ id: i + 1 }));
  assert.deepEqual(L.splitCoreReserve(tests, 1, 'test').core.map(x => x.id), [1,2,3,4,5,6,7,8]);
  assert.equal(L.splitCoreReserve(tests, 52, 'test').core.length, 10);
  assert.equal(L.splitCoreReserve(Array.from({length:24},(_,i)=>({id:i+1})), 82, 'test').core.length, 12);
  assert.equal(L.splitCoreReserve([{id:1},{id:2},{id:3}], 1, 'written').core.length, 1);
});

test('planner returns are +1 +3 +10 +21 with task types', () => {
  const state = { start:'2026-12-18', exam:'2027-05-10', done:{}, reviewDone:{}, mockDone:{}, archives:[], legacyMigrated:true };
  const st = Plan.status(state, '2026-12-29');
  assert.deepEqual([...new Set(st.reviews.map(r => r.back))].sort((a,b)=>a-b), [1,3,10]);
  const st2 = Plan.status(state, '2027-01-08');
  assert.ok(st2.reviews.some(r => r.back === 21 && /مهلت/.test(r.task)));
});

test('review cap prioritizes errors and overdue, defaults are numeric', () => {
  const rev = {
    card: { t:'c', due:'2026-12-18' },
    gold: { t:'n', due:'2026-12-17' },
    wrong: { t:'q', due:'2026-12-18', confidence:'guess' },
    written: { t:'w', due:'2026-12-16' },
  };
  const keys = Object.keys(rev);
  assert.deepEqual(L.selectDueReviews(rev, keys, { today:'2026-12-18', minutes:8, maxItems:10 }), ['written','gold','card']);
  assert.ok(L.selectDueReviews(rev, keys).length > 0);
  assert.equal(L.normalizeConfidence(true), 'hesitant');
  assert.equal(L.normalizeConfidence('guess'), 'guess');
});

test('auto cards are capped and spread, existing queue untouched', () => {
  const parsed = {
    cards: Array.from({length:20},(_,i)=>({stableId:'c'+i})),
    goldItems: Array.from({length:7},(_,i)=>({stableId:'n'+i})),
  };
  const selected = L.selectAutoCards(parsed, { 'c:c0': {} }, 5);
  assert.equal(selected.length, 5);
  assert.ok(!selected.some(x => x.key === 'c:c0'));
});

test('fresh restart archives learning once; preserve state is untouched by archive helper absence', () => {
  const S = {
    rev: Object.fromEntries(Array.from({length:9},(_,i)=>['q'+i,{t:'q',day:1,due:'2026-12-18'}])),
    learning: { v:1, sessions:{'1:1':{checks:{pre:true}}}, reviewLog:[{ts:1}], wellbeing:{}, minimumDays:{}, reserveOverrides:{}, mixed:[] },
    archive: { v:1, att:{}, rev:{}, wr:{}, topics:{}, reviewQueues:[] },
    att: { 1: { keep: { n:1 } } },
  };
  H.archiveReviewQueue(S, { archivedAt: 10, start:'2026-12-18', exam:'2027-05-10' });
  assert.equal(Object.keys(S.rev).length, 0);
  assert.deepEqual(S.learning.sessions, {});
  assert.equal(S.archive.reviewQueues.length, 1);
  assert.equal(S.archive.learning.length, 1);
  assert.equal(S.att[1].keep.n, 1);
  H.archiveReviewQueue(S, { archivedAt: 11, start:'2026-12-18', exam:'2027-05-10' });
  assert.equal(S.archive.reviewQueues.length, 1);
  assert.equal(S.archive.learning.length, 1);
});

test('dashboard decision and minimum day avoid debt spiral', () => {
  assert.equal(L.dashboardDecision({ sleepAvg:5, energyAvg:2 }).id, 'reduce-load');
  assert.equal(L.dashboardDecision({ delayedPct:50, delayedN:10 }).id, 'worked-examples');
  assert.equal(L.dashboardDecision({ delayedPct:95, delayedN:12 }).id, 'raise-difficulty');
  const min = L.minimumPlan({ overdue:[{unit:1},{unit:82},{unit:35},{unit:2}] });
  assert.equal(min.spread[0].suggestedOffset, 0);
  assert.ok(min.spread[3].suggestedOffset >= 2);
  assert.match(min.rule, /دو برابر/);
});

test('old backup without learning restores; new learning validates', () => {
  const old = { app:'ekhtebar', version:2, state:{ settings:{}, read:{}, study:{}, att:{}, rev:{}, wr:{}, marks:{}, act:{}, extra:{}, courses:{}, final:{}, archive:{reviewQueues:[]} }, topicState:{}, studyPlan:{}, extra:{} };
  assert.equal(Exam.restoreBackupData(old, null).state.learning, undefined);
  const bad = JSON.parse(JSON.stringify(old)); bad.state.learning = [];
  assert.throws(() => Exam.restoreBackupData(bad, null), /learning/);
  const good = JSON.parse(JSON.stringify(old)); good.state.learning = { sessions:{} }; good.state.archive.learning = [];
  assert.deepEqual(Exam.restoreBackupData(good, null).state.learning, { sessions:{} });
});

test('visible wiring: confidence, mixed unlabeled, session, dashboard, oral, cache', () => {
  assert.match(read('src/quiz.js'), /مطمئن.*مردد.*حدس/s);
  assert.match(read('src/quiz.js'), /بدون برچسب درس\/مبحث/);
  assert.match(read('src/reader.js'), /renderSessionCard/);
  assert.match(read('src/study.js'), /داشبورد تصمیم هفتگی/);
  assert.match(read('src/exam.js'), /فقط یک واقعه را عوض کن/);
  assert.match(read('index.html'), /src\/learning\.js/);
  assert.match(read('sw.js'), /self\.AppVersion\.cache/);
  assert.match(read('src/precache-manifest.js'), /src\/learning\.js/);
});

test('learning step title and hint render on separate lines (phone screenshot 2026-12-23)', () => {
  const css = read('src/app.css');
  assert.match(css, /\.learning-step b\{display:block/);
  assert.match(css, /\.learning-step small\{display:block/);
});
