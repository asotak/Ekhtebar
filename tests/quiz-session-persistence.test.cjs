'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const QS = require('../src/quiz-session.js');
const History = require('../src/history.js');
const Exam = require('../src/exam.js');
const root = path.join(__dirname, '..');
const qs = [
  { day: 1, stableId: 'qv1-001-a', id: 1 },
  { day: 82, stableId: 'qv1-082-b', id: 2 },
  { day: 35, stableId: 'qv1-035-c', id: 3 },
];

test('resume: same order, current question, answers, confidence, produced text and timer survive serialize/reload', () => {
  const s = QS.createSession(qs, { mode: 'exam', minutes: 10, title: 'هسته', kind: 'day', scope: 'core', day: 1, produceFirst: true }, 1000, 's1');
  s.i = 1; s.ans[0] = 2; s.conf[0] = 'guess'; s.produced[0] = 'پاسخ خودم'; s.revealed[0] = true; s.leftSec = 431;
  const back = QS.normalizeSession(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.items.map(x => x.stableId), qs.map(x => x.stableId));
  assert.equal(back.i, 1); assert.equal(back.ans[0], 2); assert.equal(back.conf[0], 'guess');
  assert.equal(back.produced[0], 'پاسخ خودم'); assert.equal(back.leftSec, 431);
  assert.equal(back.cfg.scope, 'core'); assert.equal(back.cfg.day, 1);
});

test('idempotent submit: exam answers record once; finished session re-finish records nothing', () => {
  const s = QS.createSession(qs, { mode: 'exam', minutes: 10 }, 1000, 's2');
  s.ans = [1, 0, 4];
  const recorded = [];
  const first = QS.finishSession(s, (item, k) => recorded.push([item.stableId, s.ans[k]]), 2000);
  assert.equal(first.recordedNow, 2); assert.deepEqual(recorded, [['qv1-001-a', 1], ['qv1-035-c', 4]]);
  const second = QS.finishSession(first.session, () => recorded.push(['again', 0]), 3000);
  assert.equal(second.alreadyFinished, true); assert.equal(second.recordedNow, 0); assert.equal(recorded.length, 2);
});

test('practice recorded flags are not recorded again at finish', () => {
  const s = QS.createSession(qs, { mode: 'practice' }, 1000, 's3');
  s.ans[0] = 3; s.locked[0] = true; s.recorded[0] = true;
  let n = 0;
  const r = QS.finishSession(s, () => n++, 2000);
  assert.equal(r.recordedNow, 0); assert.equal(n, 0);
});

test('abandon clears only the session; corrupt session normalizes to none', () => {
  const S = { quizSession: QS.createSession(qs, { mode: 'practice' }, 1000, 's4'), att: { 1: { x: 1 } } };
  QS.clearSession(S);
  assert.equal(S.quizSession, null); assert.deepEqual(S.att, { 1: { x: 1 } });
  assert.equal(QS.normalizeSession({ v: 1, items: [{ day: 999, stableId: 'x' }] }), null);
  assert.equal(QS.normalizeSession(null), null);
});

test('fresh restart clears in-progress quiz session and preserves recorded history', () => {
  const S = {
    rev: {}, learning: { v: 1, sessions: {}, reviewLog: [], wellbeing: {}, minimumDays: {}, reserveOverrides: {}, mixed: [] },
    quizSession: QS.createSession(qs, { mode: 'exam', minutes: 5 }, 1000, 's5'),
    att: { 1: { 'qv1-001-a': { n: 1 } } }, act: {},
  };
  History.archiveReviewQueue(S, { reason: 'fresh-restart', today: '2026-12-22', archivedAt: 2000 });
  assert.equal(S.quizSession, null);
  assert.equal(S.att[1]['qv1-001-a'].n, 1);
});

test('backup: in-progress session travels in state; old backup without it restores with no session', () => {
  const session = QS.createSession(qs, { mode: 'practice', title: 'ترکیبی', kind: 'combined' }, 1000, 's6');
  session.ans[0] = 2; session.i = 1;
  const payload = Exam.backupPayload({ state: { att: {}, quizSession: session }, topicState: null, studyPlan: null, extra: {}, contentVersion: 'ek-v60-quiz-session' }, 2000);
  const restored = Exam.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.equal(QS.normalizeSession(restored.state.quizSession).i, 1);
  assert.equal(QS.normalizeSession(restored.state.quizSession).ans[0], 2);
  const legacy = Exam.restoreBackupData({ app: 'ekhtebar', v: 1, state: { att: { 1: {} } } });
  assert.equal(QS.ensureSession(legacy.state), null);
  assert.deepEqual(legacy.state.att, { 1: {} });
});

test('all quiz entry points go through persistent runQuiz and resume route/card exist', () => {
  const quiz = fs.readFileSync(path.join(root, 'src/quiz.js'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const kind of ["kind: 'day'", "kind: 'mixed'", "kind: 'combined'", "kind: 'errors'", "kind: 'retry'"]) assert.ok(quiz.includes(kind), kind);
  assert.ok(fs.readFileSync(path.join(root, 'src/topic-ui.js'), 'utf8').includes("kind: 'topic'"));
  assert.ok(quiz.includes("href: '#/quiz/session'"));
  assert.ok(main.includes("params[0] === 'session'"));
  assert.ok(main.includes('App.quizResumeCard'));
  assert.ok(index.indexOf('src/quiz-session.js') < index.indexOf('src/quiz.js'));
  const manifest = require('../src/precache-manifest.js');
  assert.ok(manifest.files.some(f => f.url === 'src/quiz-session.js'));
});
