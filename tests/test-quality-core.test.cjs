'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Parser = require('../src/parser.js');
const Learning = require('../src/learning.js');
const History = require('../src/history.js');
const Exam = require('../src/exam.js');
const root = path.join(__dirname, '..');
const registry = JSON.parse(fs.readFileSync(path.join(root,
  'docs/research/test-quality-core-all-days-registry-2026-12-19.json'), 'utf8'));
const md = {}, parsed = {};
for (let day = 1; day <= 178; day++) {
  md[day] = fs.readFileSync(path.join(root,
    'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
  parsed[day] = Parser.parseDay(md[day], day);
}
function coreTests() {
  const out = [];
  for (let day = 1; day <= 178; day++) {
    out.push(...Learning.splitCoreReserve(parsed[day].tests, day, 'tests').core
      .map(t => ({ ...t, day })));
  }
  return out;
}
function metrics(items) {
  let unique = 0, among = 0, above = 0, expl = 0;
  const ratios = [];
  for (const t of items) {
    const lens = t.opts.map(x => [...x].length), correct = lens[t.ans - 1];
    const wrong = lens.filter((_, i) => i !== t.ans - 1);
    if (correct > Math.max(...wrong)) unique++;
    if (correct === Math.max(...lens)) among++;
    const ratio = correct / (wrong.reduce((a, b) => a + b, 0) / 3);
    ratios.push(ratio);
    if (ratio > 1.5) above++;
    if (t.expl.trim().split(/\s+/).filter(Boolean).length >= 4) expl++;
  }
  ratios.sort((a, b) => a - b);
  const mid = ratios.length >> 1;
  return { n: items.length, uniquePct: unique / items.length * 100,
    amongPct: among / items.length * 100,
    median: ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2,
    abovePct: above / items.length * 100, expl };
}
function assertCriteria(m, label) {
  assert.ok(m.uniquePct <= 35, label + ' unique ' + m.uniquePct);
  assert.ok(m.amongPct <= 45, label + ' among ' + m.amongPct);
  assert.ok(m.median >= 0.9 && m.median <= 1.1, label + ' median ' + m.median);
  assert.ok(m.abovePct <= 10, label + ' above ' + m.abovePct);
  assert.equal(m.expl, m.n, label + ' explanations');
}

test('all 1902 core tests are covered once and meet batch, lesson and total criteria', () => {
  assert.equal(registry.coverage.patchItems, 1902);
  assert.equal(registry.coverage.reviewedItems, 1902);
  assert.equal(registry.coverage.duplicates, 0);
  assert.equal(registry.coverage.missing, 0);
  assert.equal(new Set(registry.items.map(x => x.id)).size, 1902);
  const core = coreTests(), byId = new Map(core.map(t => [t.day + ':' + t.n, t]));
  assert.equal(core.length, 1902);
  for (const item of registry.items) {
    const t = byId.get(item.id);
    assert.ok(t, item.id);
    assert.equal(Parser.digits(t.q), Parser.digits(item.after.q), item.id);
    // ترتیب گزینه‌ها در روزهای کلید چرخه‌ای (اصلاح ۲۰۲۶-۱۲-۲۰) جابه‌جا شده؛
    // ناوردا مجموعهٔ گزینه‌ها و متن گزینهٔ درست است، نه جای آن‌ها.
    assert.deepEqual(t.opts.map(x => Parser.digits(x)).sort(),
      item.after.opts.map(x => Parser.digits(x)).sort(), item.id);
    assert.equal(Parser.digits(t.opts[t.ans - 1]),
      Parser.digits(item.after.opts[item.after.ans - 1]), item.id);
    assert.ok(t.expl.includes(item.after.expl) ||
      t.expl.includes(Parser.digits(item.after.expl)), item.id);
    assert.equal(item.unresolved, false, item.id);
  }
  assertCriteria(metrics(core), 'all core');
  const ranges = [[1,34],[35,61],[62,81],[82,110],[111,137],[138,162],[163,178]];
  for (const [a,b] of ranges) assertCriteria(metrics(core.filter(t => t.day >= a && t.day <= b)), a + '-' + b);
  for (const batch of registry.metrics.batches) {
    const ids = registry.items.filter(x => x.batch === batch.id).map(x => x.id);
    assert.equal(ids.length, batch.after.n, batch.id);
    assertCriteria(metrics(ids.map(id => byId.get(id))), batch.id);
  }
  assert.deepEqual(registry.keyChanges.map(x => x.id), ['102:8', '131:5']);
  assert.deepEqual(registry.identity.reserveChanges.map(x => x.day + ':' + x.n), ['155:20', '160:18']);
});

test('topic mapping assigns all 3796 tests exactly once, including days 10 and 16', () => {
  global.window = global;
  global.Parser = Parser;
  vm.runInThisContext(fs.readFileSync(path.join(root, 'src/topics-manifest.js'), 'utf8'));
  vm.runInThisContext(fs.readFileSync(path.join(root, 'src/topics.js'), 'utf8'));
  const manifest = global.__EK_TOPICS;
  const resolved = global.TopicLayer.resolve(manifest, day => md[day]);
  assert.deepEqual(resolved.errors, []);
  const assigned = new Map();
  for (const topic of manifest.topics.filter(t => t.kind === 'topic')) {
    const rt = resolved.topics.find(x => x.id === topic.id);
    for (const q of global.TopicLayer.collectQuestions(
      { ...topic, sources: rt.sources }, parsed, manifest)) {
      const key = q.day + ':' + q.stableId;
      assigned.set(key, (assigned.get(key) || 0) + 1);
    }
  }
  assert.equal(assigned.size, 3796);
  assert.equal([...assigned.values()].filter(x => x > 1).length, 0);
});

test('changed core, reserve and teaching-fix history archives recoverably and idempotently', () => {
  const changed = registry.items.find(x => x.identityChanged);
  const reserve = registry.identity.reserveChanges[0];
  const written = registry.identity.nonQuestionChanges.find(x => x.kind === 'w');
  const card = registry.identity.nonQuestionChanges.find(x => x.kind === 'c');
  const S = {
    att: { [changed.day]: { [changed.before.stableId]: { seen: 2, ok: 1 } } },
    rev: {
      ['q:' + changed.before.stableId]: { due: 1 },
      ['q:' + reserve.before.stableId]: { due: 2 },
      ['w:' + written.beforeStableId]: { due: 3 },
      ['c:' + card.beforeStableId]: { due: 4 }
    },
    wr: { [written.beforeStableId]: { text: 'پاسخ پیشین' } },
    archive: { att: {}, rev: {}, wr: {}, reviewQueues: [], learning: [] }
  };
  const report = History.archiveSupersededQuestions(S, 123);
  assert.deepEqual(report, { attArchived: 1, revArchived: 4, wrArchived: 1 });
  assert.deepEqual(S.att[changed.day], {});
  assert.deepEqual(S.rev, {});
  assert.deepEqual(S.wr, {});
  assert.equal(S.archive.att[changed.day][changed.before.stableId].supersededBy,
    changed.after.stableId);
  assert.equal(S.archive.rev['q:' + reserve.before.stableId].supersededBy,
    reserve.after.stableId);
  assert.equal(S.archive.wr[written.beforeStableId].record.text, 'پاسخ پیشین');
  assert.deepEqual(History.archiveSupersededQuestions(S, 456),
    { attArchived: 0, revArchived: 0, wrArchived: 0 });
  const payload = Exam.backupPayload({ state: S, topicState: null, studyPlan: null,
    extra: {}, contentVersion: 'ek-v28-real-questions' }, 789);
  assert.equal(payload.contentVersion, 'ek-v28-real-questions');
  assert.equal(payload.state.archive.wr[written.beforeStableId].record.text, 'پاسخ پیشین');
});

test('core cache is bumped and all 18 bundles remain in offline core', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8') + fs.readFileSync(path.join(root, 'src/precache-manifest.js'), 'utf8');
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/); assert.match(sw, /const VER = self\.AppVersion\.cache/);
  for (const file of fs.readdirSync(path.join(root, 'src/content'))
      .filter(x => /^days-.*\.js$/.test(x))) {
    assert.ok(sw.includes('"src/content/' + file + '"'), file);
  }
  assert.match(fs.readFileSync(path.join(root, 'src/main.js'), 'utf8'),
    /contentVersion: \(window\.AppVersion \|\| \{\}\)\.cache/);
});
