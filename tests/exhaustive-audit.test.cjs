const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Parser = require('../src/parser.js');
const History = require('../src/history.js');
const Plan = require('../src/study-plan.js');
const Exam = require('../src/exam.js');

function loadDays() {
  const window = { __EK: { md: {} } };
  const dir = path.join(__dirname, '../src/content');
  fs.readdirSync(dir).filter(x => /^days-.*\.js$/.test(x)).sort().forEach(file => {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window });
  });
  return window.__EK.md;
}

test('history migration archives changed pre-upgrade records and is idempotent', () => {
  const md = loadDays();
  const parsed49 = Parser.parseDay(md['049'], 49);
  const S = {
    historyV: 0,
    att: { 49: {
      1: { f: { c: 1, ts: History.UPGRADE_CUTOFF - 1000 }, n: 1, w: 0, s: 1 },
      7: { f: { c: 0, ts: History.UPGRADE_CUTOFF + 1000 }, n: 1, w: 1, s: 0 },
    } },
    rev: { 'q:49:1': { t: 'q', day: 49, ref: '1', due: '2026-12-18', step: 0 } },
    wr: { '49:w0': { draft: 'x', hist: [{ ts: History.UPGRADE_CUTOFF - 1000, g: 'part' }] } },
  };
  const { report } = History.migrateState(S, { 49: parsed49 });
  assert.equal(S.historyV, 2);
  assert.ok(S.archive.att[49]['1'], 'changed pre-upgrade attempt archived, not reattached');
  assert.equal(Object.keys(S.att[49]).length, 1);
  assert.ok(Object.keys(S.att[49])[0].startsWith('qv1-049-'));
  assert.ok(S.archive.rev['q:49:1']);
  assert.ok(S.archive.wr['49:w0']);
  assert.ok(report.attArchived >= 1);
  const again = History.migrateState(S, { 49: parsed49 });
  assert.equal(again.report.attArchived, 0);
  assert.ok(S.archive.att[49]['1'], 'archive survives second run');
});

test('topic mapping: day 20/21 tests assigned once, none lost or duplicated', () => {
  const md = loadDays();
  const window = { __EK: { md } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/topics-manifest.js'), 'utf8'), { window });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/topics.js'), 'utf8'), { window });
  const TL = window.TopicLayer;
  const parsedByDay = {};
  for (let d = 1; d <= 178; d++) parsedByDay[d] = Parser.parseDay(md[String(d).padStart(3, '0')], d);
  const owners = {};
  TL.manifest.topics.filter(t => t.kind === 'topic').forEach(t => {
    (t.sources || []).forEach(s => { (owners[s.day] = owners[s.day] || []).push(t); });
  });
  for (const day of [20, 21]) {
    const seen = [];
    owners[day].forEach(t => {
      TL.collectQuestions(t, parsedByDay, TL.manifest).filter(q => q.day === day)
        .forEach(q => seen.push(q.id));
    });
    assert.equal(new Set(seen).size, seen.length, 'duplicate on day ' + day);
    assert.equal(seen.length, parsedByDay[day].tests.filter(q => q.ans).length, 'lost on day ' + day);
  }
});

test('planner fresh restart archives ticks and starts not-done; preserve keeps them', () => {
  const state = { start: '2026-12-16', exam: '2027-05-10', done: { 'c1-u1': 1, 'c1-u82': 2 }, reviewDone: {}, mockDone: {}, archives: [] };
  const fresh = Plan.freshRestart(state, '2026-12-18', '2027-05-10', 123);
  assert.deepEqual(fresh.done, {});
  assert.equal(fresh.start, '2026-12-18');
  assert.equal(fresh.archives.length, 1);
  assert.deepEqual(fresh.archives[0].done, state.done);
  const shifted = Plan.changeDates(state, '2026-12-18', '2027-05-10');
  assert.deepEqual(shifted.done, state.done);
  assert.equal(Plan.DEFAULTS.exam, '2027-05-10');
});

test('backup restore validation: legacy keeps current plan/topics, bad shapes rejected', () => {
  const legacy = Exam.restoreBackupData({ app: 'ekhtebar', state: { att: {} } });
  assert.equal(legacy.topicState, null);
  assert.equal(legacy.studyPlan, null);
  assert.throws(() => Exam.restoreBackupData({ app: 'ekhtebar', state: { ann: {} } }));
  const withExtra = Exam.restoreBackupData({ app: 'ekhtebar', state: {}, extra: {
    'x:5': { md: '# روز ۵' }, 'x:-5': { md: 'bad' }, 'x:abc': { md: 'bad' }, 'state': { md: 'bad' },
  } });
  assert.deepEqual(Object.keys(withExtra.extra), ['x:5']);
});

test('day 1 has no ماده ۲۵۸ test/case; day 36 labels reported adjustment unverified', () => {
  const md = loadDays();
  const d1 = Parser.parseDay(md['001'], 1);
  assert.ok(!d1.tests.some(t => t.q.includes('۲۵۸')));
  assert.ok(d1.tests.some(t => t.q.includes('سفیه'))); // v63: تست‌های روز ۱ بازنویسی مؤلف شدند
  assert.equal(d1.tests[15].ans, 2);
  assert.ok(md['036'].includes('سه‌ونیم میلیارد ریال از ۱ دی ۱۴۰۵'));
  assert.ok(md['036'].includes('[تأییدنشده]'));
  const d36 = Parser.parseDay(md['036'], 36);
  assert.equal(d36.tests[7].ans, 4);
});

test('parser gives stable ids to cards, golds and written items', () => {
  const md = loadDays();
  const p = Parser.parseDay(md['001'], 1);
  assert.ok(p.cards.every(c => /^cv1-001-/.test(c.stableId)));
  assert.ok(p.goldItems.every(g => /^nv1-001-/.test(g.stableId)));
  assert.ok(p.written.every(w => /^wv1-001-/.test(w.stableId)));
  assert.equal(p.golds.length, p.goldItems.length);
});
