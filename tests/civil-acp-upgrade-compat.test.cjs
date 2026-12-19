const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const Parser = require('../src/parser.js');
const ExamPure = require('../src/exam.js');

function loadMarkdown() {
  const window = { __EK: { md: {}, index: [] } };
  const dir = path.join(root, 'src', 'content');
  for (const file of fs.readdirSync(dir).filter(x => /^days-.*\.js$/.test(x)).sort()) {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window }, { filename: file });
  }
  return window.__EK.md;
}

test('upgraded civil and civil-procedure days keep positional test and written IDs', () => {
  const md = loadMarkdown();
  for (let day = 1; day <= 61; day++) {
    const parsed = Parser.parseDay(md[String(day).padStart(3, '0')], day);
    const expectedTests = day >= 52 && day <= 56 ? 20 : 16;
    assert.equal(parsed.counts.tests, expectedTests, 'day ' + day + ' test count');
    assert.equal(parsed.counts.keyed, expectedTests, 'day ' + day + ' keyed count');
    assert.deepEqual(parsed.tests.map(q => q.id),
      Array.from({ length: expectedTests }, (_, i) => String(i + 1)), 'day ' + day + ' legacy test IDs');
    assert.ok(parsed.tests.every(q => q.legacyId === q.id && /^qv1-\d{3}-/.test(q.stableId)),
      'day ' + day + ' stable IDs are additive');
    const dist = [1, 2, 3, 4].map(a => parsed.tests.filter(q => q.ans === a).length);
    assert.deepEqual(dist, Array(4).fill(expectedTests / 4), 'day ' + day + ' balanced key');
    const cases = parsed.written.filter(w => w.kind !== 'real');
    assert.equal(cases.length, 3, 'day ' + day + ' hypothetical case count');
    assert.deepEqual(cases.map(w => w.id), [day + ':w0', day + ':w1', day + ':w2'],
      'day ' + day + ' written IDs preserved before appended real questions');
    assert.ok(cases.every(w => w.answer), 'day ' + day + ' written answers attached');
    assert.ok(parsed.counts.cards >= 7, 'day ' + day + ' flashcards');
    assert.equal(parsed.counts.golds, 7, 'day ' + day + ' golden points');
    assert.deepEqual(parsed.issues, [], 'day ' + day + ' parser issues');
  }
});

test('topic manifest IDs survive and every source heading resolves', () => {
  const md = loadMarkdown();
  const window = { __EK: { md, index: [] }, Parser };
  global.window = window;
  global.Parser = Parser;
  delete require.cache[require.resolve('../src/topics-manifest.js')];
  delete require.cache[require.resolve('../src/topics.js')];
  require('../src/topics-manifest.js');
  require('../src/topics.js');
  const manifest = window.__EK_TOPICS;
  assert.equal(manifest.topics.length, 258);
  for (let day = 1; day <= 61; day++) {
    assert.ok(manifest.topics.some(t => t.id === 'day.' + String(day).padStart(3, '0')),
      'daily topic day.' + String(day).padStart(3, '0'));
  }
  const resolved = window.TopicLayer.resolve(manifest, d => md[String(d).padStart(3, '0')]);
  assert.deepEqual(resolved.errors, []);
});

test('representative old-format backup round-trips without losing progress records', () => {
  const state = {
    v: 1,
    read: { 1: 111, 35: 222 },
    study: { 1: { sessions: [{ id: 's', durationMs: 10 }] } },
    att: {
      1: {
        1: { f: { c: true, ts: 1 }, n: 1, w: 0, s: 1 },
        5: { f: { c: false, ts: 2 }, n: 1, w: 1, s: 0, refs: ['ماده ۹۵۶'] }
      },
      35: { 1: { f: { c: true, ts: 3 }, n: 1, w: 0, s: 1 } }
    },
    rev: {
      'q:1:5': { t: 'q', day: 1, ref: '5', due: '2026-12-18', step: -1, lapses: 1 },
      'w:1:w0': { t: 'w', day: 1, ref: '1:w0', due: '2026-12-19', step: 0, lapses: 0 }
    },
    ann: [{ id: 'a1', day: 1, quote: 'اهلیت', note: 'یادداشت', hl: true, ts: 1 }],
    wr: { '1:w0': { draft: 'پیش‌نویس', hist: [{ ts: 1, g: 'weak' }] } },
    marks: { 1: ['جدول پوشش و مرز روز'] },
    act: {}, last: { day: 35, y: 100 }, extra: {}, courses: {}, final: {},
    exam: ExamPure.emptyExam()
  };
  const payload = ExamPure.backupPayload({
    state,
    topicState: { schemaVersion: 1, topics: { 'day.001': { attempts: 2 } } },
    studyPlan: { v: 2, start: '2026-12-16', exam: '2027-05-10', done: { 'c1-u1': 1 } },
    extra: { 'x:999': { md: '# واردشده' } }
  }, 123);
  const restored = ExamPure.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.deepEqual(restored.state, state);
  assert.equal(restored.topicState.topics['day.001'].attempts, 2);
  assert.equal(restored.studyPlan.done['c1-u1'], 1);
  assert.equal(restored.extra['x:999'].md, '# واردشده');

  const legacy = ExamPure.restoreBackupData({
    app: 'ekhtebar', v: 1,
    state: { v: 1, read: { 2: 5 }, att: { 2: { 1: { f: { c: true } } } } }
  });
  assert.equal(legacy.state.read[2], 5);
  assert.equal(legacy.topicState, null); // نبودن در پشتیبان کهنه یعنی نگه‌داشتن فعلی
  assert.equal(legacy.studyPlan, null);
});
