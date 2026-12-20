'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Parser = require('../src/parser.js');
const History = require('../src/history.js');

const root = path.resolve(__dirname, '..');
function parsed(day) {
  const md = fs.readFileSync(path.join(root, 'content-src', 'days',
    'day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
  return Parser.parseDay(md, day);
}
function keyMetrics(day) {
  const p = parsed(day);
  const s = p.tests.map(t => 'ابجد'[t.ans - 1]).join('');
  const cyc = 'ابجد'.repeat(10);
  let best = 0;
  for (let ph = 0; ph < 4; ph++) {
    best = Math.max(best, [...s].filter((c, i) => c === cyc[i + ph]).length);
  }
  const idx = { 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3 };
  const trans = [...s].filter((c, i) => i && idx[c] === (idx[s[i - 1]] + 1) % 4).length;
  const dist = [1, 2, 3, 4].map(k => p.tests.filter(t => t.ans === k).length);
  return { p, s, best, trans, dist };
}

test('هیچ روزی کلید چرخه‌ای قابل حدس ندارد', () => {
  for (let day = 1; day <= 178; day++) {
    const m = keyMetrics(day);
    assert.ok(m.best <= 14, `day ${day} cycle ${m.best}/${m.s.length} ${m.s}`);
    assert.ok(m.trans <= 11, `day ${day} transitions ${m.trans} ${m.s}`);
    if (m.p.tests.length === 24) assert.ok(m.dist.every(x => x >= 5 && x <= 7), `day ${day} dist ${m.dist}`);
  }
});

test('روزهای تجارت ۶۲ تا ۸۱ هرکدام هفت نکتهٔ طلایی دارند', () => {
  for (let day = 62; day <= 81; day++) {
    assert.equal(parsed(day).counts.golds, 7, `day ${day} golds`);
  }
});

test('سابقهٔ تست‌های جابه‌جاشده منتقل می‌شود، نه بایگانی', () => {
  const day = Object.keys(History.REORDERED_QUESTIONS)[0];
  const oldId = Object.keys(History.REORDERED_QUESTIONS[day])[0];
  const newId = History.REORDERED_QUESTIONS[day][oldId];
  const S = {
    att: { [day]: { [oldId]: { n: 2, w: 1, s: 1, legacyId: '1' } } },
    rev: { ['q:' + oldId]: { t: 'q', day: +day, ref: oldId, step: 1 } },
    archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] },
  };
  const report = History.transferReorderedQuestions(S);
  assert.deepEqual(report, { attTransferred: 1, revTransferred: 1 });
  assert.equal(S.att[day][oldId], undefined);
  assert.equal(S.att[day][newId].n, 2);
  assert.equal(S.att[day][newId].reorderedFrom, oldId);
  assert.equal(S.rev['q:' + oldId], undefined);
  assert.equal(S.rev['q:' + newId].ref, newId);
  // idempotent
  assert.deepEqual(History.transferReorderedQuestions(S),
    { attTransferred: 0, revTransferred: 0 });
});

test('هویت تازهٔ تست‌های جابه‌جاشده در محتوای فعلی هست و هویت قدیم نیست', () => {
  for (const day of Object.keys(History.REORDERED_QUESTIONS)) {
    const ids = new Set(parsed(+day).tests.map(t => t.stableId));
    for (const [oldId, newId] of Object.entries(History.REORDERED_QUESTIONS[day])) {
      assert.ok(ids.has(newId), `day ${day} missing ${newId}`);
      assert.ok(!ids.has(oldId), `day ${day} still has ${oldId}`);
    }
  }
});
