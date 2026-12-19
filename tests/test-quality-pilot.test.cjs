'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Parser = require('../src/parser.js');
const Learning = require('../src/learning.js');
const History = require('../src/history.js');
const Exam = require('../src/exam.js');

const root = path.join(__dirname, '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'docs/research/test-quality-pilot-3-lessons-registry-2026-12-19.json'), 'utf8'));

function metric(items) {
  let longest = 0, tie = 0, above = 0; const ratios = [];
  for (const t of items) {
    const ls = t.opts.map(x => [...x].length), ci = t.ans - 1, max = Math.max(...ls);
    if (ls[ci] === max) { tie++; if (ls.filter(x => x === max).length === 1) longest++; }
    const r = ls[ci] / ((ls.reduce((a, b) => a + b, 0) - ls[ci]) / 3);
    ratios.push(r); if (r > 1.5) above++;
  }
  ratios.sort((a, b) => a - b);
  const median = ratios.length % 2 ? ratios[(ratios.length - 1) / 2] : (ratios[ratios.length / 2 - 1] + ratios[ratios.length / 2]) / 2;
  return { longest, tie, median, above };
}

test('three-lesson pilot core meets length, explanation and key criteria', () => {
  for (const day of [3, 62, 84]) {
    const md = fs.readFileSync(path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
    const parsed = Parser.parseDay(md, day);
    const split = Learning.splitCoreReserve(parsed.tests, day, 'tests');
    const m = metric(split.core);
    assert.ok(m.longest / split.core.length <= 0.35, 'unique longest day ' + day);
    assert.ok(m.tie / split.core.length <= 0.45, 'among longest day ' + day);
    assert.ok(m.median >= 0.90 && m.median <= 1.10, 'median ratio day ' + day + ': ' + m.median);
    assert.ok(m.above / split.core.length <= 0.10, 'above 1.50 day ' + day);
    assert.ok(split.core.every(t => (t.expl || '').trim().split(/\s+/).filter(Boolean).length >= 4), 'explanations day ' + day);
    assert.deepEqual(split.core.map(t => t.ans), registry.days[day].keysBefore, 'keys preserved day ' + day);
    assert.equal(split.core.length + split.reserve.length, parsed.tests.length);
  }
  assert.equal(registry.items.length, 32);
  assert.ok(registry.items.every(x => x.before.stableId !== x.after.stableId));
});

test('superseded pilot history is archived recoverably and idempotently', () => {
  const first = registry.items[0];
  const S = {
    historyV: 2,
    att: { 3: { [first.before.stableId]: { f: { c: 1, ts: 1 }, n: 1 }, keep: { f: { c: 0, ts: 2 } } } },
    rev: { ['q:' + first.before.stableId]: { t: 'q', day: 3, ref: first.before.stableId, due: 9 } },
    archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [], learning: [] },
  };
  const report = History.archiveSupersededQuestions(S, 123);
  assert.deepEqual(report, { attArchived: 1, revArchived: 1, wrArchived: 0 });
  assert.equal(S.att[3][first.before.stableId], undefined);
  assert.ok(S.att[3].keep);
  assert.equal(S.archive.att[3][first.before.stableId].supersededBy, first.after.stableId);
  assert.equal(S.archive.att[3][first.before.stableId].record.n, 1);
  assert.equal(S.rev['q:' + first.before.stableId], undefined);
  assert.equal(S.archive.rev['q:' + first.before.stableId].item.due, 9);
  assert.deepEqual(History.archiveSupersededQuestions(S, 456), { attArchived: 0, revArchived: 0, wrArchived: 0 });
  assert.equal(S.archive.att[3][first.before.stableId].archivedAt, 123);
  const payload = Exam.backupPayload({ state: S, topicState: null, studyPlan: null, extra: {}, contentVersion: 'ek-v28-real-questions' }, 789);
  const restored = Exam.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.deepEqual(restored.state.archive, S.archive);
});

test('pilot cache version is bumped and bundles remain in offline core', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8') + fs.readFileSync(path.join(root, 'src/precache-manifest.js'), 'utf8');
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/); assert.match(sw, /const VER = self\.AppVersion\.cache/);
  for (const bundle of ['days-001-010.js', 'days-061-070.js', 'days-081-090.js']) assert.ok(sw.includes(bundle), bundle);
});
