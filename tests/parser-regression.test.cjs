const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const Parser = require('../src/parser.js');

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

test('parseDay regression: days 1-110 retain every old field except day 63 written extraction', () => {
  const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/parser-regression-1-110.json'), 'utf8'));
  const window = { __EK: { md: {} } };
  const dir = path.join(__dirname, '../src/content');
  fs.readdirSync(dir).filter(x => /^days-.*\.js$/.test(x)).sort().forEach(file => {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window }, { filename: file });
  });
  assert.equal(Object.keys(window.__EK.md).length, 178);
  for (const old of baseline.days) {
    const md = window.__EK.md[String(old.day).padStart(3, '0')];
    const parsed = Parser.parseDay(md, old.day);
    assert.equal(hash(JSON.stringify(parsed.tests)), old.testHash, 'test IDs/data changed on day ' + old.day);
    if (old.day === 63) {
      assert.equal(old.counts.written, 1);
      assert.equal(parsed.counts.written, 6);
      assert.equal(parsed.counts.tests, old.counts.tests);
      assert.equal(parsed.counts.keyed, old.counts.keyed);
      assert.equal(parsed.counts.cards, old.counts.cards);
      assert.equal(parsed.counts.golds, old.counts.golds);
      assert.deepEqual(parsed.issues, []);
    } else {
      assert.equal(hash(JSON.stringify(parsed)), old.fullHash, 'parseDay output changed on day ' + old.day);
    }
  }
});

test('days 57 to 61 each have 16 verified keyed tests', () => {
  const window = { __EK: { md: {} } };
  const dir = path.join(__dirname, '../src/content');
  for (const file of fs.readdirSync(dir).filter(x => /^days-(051-060|061-070)\.js$/.test(x))) {
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window });
  }
  for (let day = 57; day <= 61; day++) {
    assert.ok(window.__EK.md[String(day).padStart(3, '0')], 'missing content for day ' + day);
    const p = Parser.parseDay(window.__EK.md[String(day).padStart(3, '0')], day);
    assert.equal(p.counts.tests, 16);
    assert.equal(p.counts.keyed, 16);
    assert.equal(p.tests.length, 16);
    assert.ok(p.tests.every(t => t.q && t.opts.length === 4 && t.ans >= 1 && t.ans <= 4));
  }
});

test('build-index check confirms generated day index and topic manifest are current', () => {
  const result = spawnSync(process.execPath, [path.join(__dirname, '../tools/build-index.js'), '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
