'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const Parser = require('../src/parser.js');
const Learning = require('../src/learning.js');
global.AppVersion = require('../src/version.js');
const Exam = require('../src/exam.js');

function loadMarkdown() {
  const window = { __EK: { md: {}, index: [] } };
  const dir = path.join(root, 'src', 'content');
  for (const file of fs.readdirSync(dir).filter(x => /^days-.*\.js$/.test(x)).sort()) {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window }, { filename: file });
  }
  return window.__EK.md;
}

test('entered real questions are indexed once, attributed, and outside core/reserve', () => {
  const registry = JSON.parse(read('data/real-questions/registry.json'));
  const entered = registry.records.filter(r => r.entryStatus === 'entered');
  assert.equal(entered.length, 51);
  assert.equal(registry.records.filter(r => r.entryStatus === 'held-needs-image-comparison').length, 6);
  assert.equal(registry.records.filter(r => r.entryStatus === 'held-needs-topic-review').length, 1);
  assert.equal(registry.records.filter(r => r.entryStatus === 'blocked-needs-transcription').length, 27);
  assert.ok(entered.every(r => r.textStatus === 'full' && r.answerStatus === 'official-answer-not-found'));
  assert.ok(entered.every(r => r.analyticalAnswerStatus === 'added-analytical-not-official'));

  const md = loadMarkdown();
  const seen = [];
  let written = 0, real = 0;
  for (let day = 1; day <= 178; day++) {
    const parsed = Parser.parseDay(md[String(day).padStart(3, '0')], day);
    written += parsed.written.length;
    real += parsed.written.filter(w => w.kind === 'real').length;
    const split = Learning.splitCoreReserve(parsed.written, day, 'written');
    assert.ok(split.core.every(w => w.kind !== 'real'), 'real in core day ' + day);
    assert.ok(split.reserve.every(w => w.kind !== 'real'), 'real in reserve day ' + day);
    assert.equal(split.real.length, parsed.written.filter(w => w.kind === 'real').length);
    for (const w of split.real) {
      const m = /`(rq-[a-z0-9-]+)`/.exec(w.prompt || '');
      if (m) seen.push([m[1], day, w]);
    }
  }
  assert.equal(written, 1083); // v65: روز ۸۹ بخش ۱۱.۴ و روز ۹۰ سؤال ۳ از حواله/ادغام به آیتم واقعی جدا بدل شدند
  assert.equal(real, 265); // 184 previously indexed + 51 entered + 2 v65 separated real items (days 89/90)
  assert.equal(seen.length, 51);
  assert.equal(new Set(seen.map(x => x[0])).size, 51);
  for (const r of entered) {
    const hit = seen.find(x => x[0] === r.id);
    assert.ok(hit, 'missing entered record ' + r.id);
    assert.equal(hit[1], r.enteredDay, 'wrong day for ' + r.id);
    assert.match(hit[2].prompt, /انتساب:/);
    assert.match(hit[2].prompt, /منبع:/);
    assert.match(hit[2].prompt, /پاسخ رسمی مصحح پیدا نشده است/);
    assert.ok(hit[2].answer && hit[2].answer.length > 100, 'analytical answer missing for ' + r.id);
  }
});

test('app version is single-source and synced with cache and backup display', () => {
  const version = require('../src/version.js');
  assert.deepEqual(version, { app: 'v65', cache: 'ek-v65-real-question-answers', backupFormat: 1 });
  assert.match(version.cache, new RegExp('^ek-' + version.app + '-'));
  const sw = read('sw.js');
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/);
  assert.match(sw, /const VER = self\.AppVersion\.cache/);
  assert.match(require('../src/precache-manifest.js').files.map(f=>f.url).join(','), /src\/version\.js/);
  assert.doesNotMatch(sw, /ek-v2[0-9]-/);
  const index = read('index.html');
  assert.ok(index.indexOf('src/version.js') < index.indexOf('src/main.js'));
  const main = read('src/main.js');
  assert.match(main, /نسخه برنامه/); assert.match(main, /AppVersion/); assert.match(main, /قالب پشتیبان/);
  assert.match(main, /contentVersion: \(window\.AppVersion \|\| \{\}\)\.cache/);
  assert.doesNotMatch(main, /ek-v2[0-9]-/);
});

test('backup format 1 is explicit and old backups still restore', () => {
  const payload = Exam.backupPayload({
    state: { read: { 1: 1 }, wr: { 'wv1-014-x': { draft: 'پاسخ' } } },
    topicState: { schemaVersion: 1, topics: {} },
    studyPlan: { v: 2, done: {} },
    extra: {},
    contentVersion: global.AppVersion.cache,
  }, 456);
  assert.equal(payload.backupFormat, 1);
  assert.equal(payload.appVersion, 'v65');
  assert.equal(payload.v, 2); // legacy field retained for older readers
  const restored = Exam.restoreBackupData(JSON.parse(JSON.stringify(payload)));
  assert.equal(restored.backupFormat, 1);
  assert.equal(restored.state.wr['wv1-014-x'].draft, 'پاسخ');

  assert.throws(() => Exam.restoreBackupData({ app: 'ekhtebar', backupFormat: 99, state: {} }), /تازه‌تر/);
  for (const old of [
    { app: 'ekhtebar', v: 1, state: { read: { 2: 5 } } },
    { app: 'ekhtebar', v: 2, contentVersion: 'ek-v27-core-test-quality', state: { read: { 3: 6 } } },
  ]) {
    const r = Exam.restoreBackupData(old);
    assert.equal(r.backupFormat, null);
    assert.ok(Object.keys(r.state.read).length);
    assert.equal(r.topicState, null);
    assert.equal(r.studyPlan, null);
  }
});
