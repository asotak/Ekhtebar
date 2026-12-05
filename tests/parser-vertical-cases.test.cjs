const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Parser = require('../src/parser.js');

test('day 111 fixture parses vertical answer key and separately numbered case answers', () => {
  const md = fs.readFileSync(path.join(__dirname, 'fixtures/day-111-fixture.md'), 'utf8');
  const p = Parser.parseDay(md, 111);
  assert.equal(p.counts.tests, 24);
  assert.equal(p.counts.keyed, 24);
  assert.equal(p.counts.golds, 7);
  assert.equal(p.counts.written, 8);
  assert.deepEqual(p.issues, []);
  assert.deepEqual(p.tests.map(q => q.ans), [3,3,1,4,4,4,3,1,2,1,1,4,4,2,4,2,3,3,2,2,1,1,3,2]);
  const cases = p.written.filter(w => /پرونده/.test(w.title));
  assert.equal(cases.length, 5);
  assert.ok(cases.every(w => w.answer));
  assert.match(cases[0].answer, /خارج از مهلت/);
  assert.match(cases[1].answer, /مریم بعد از طرح/);
  assert.match(cases[2].answer, /فوت متهم/);
  assert.match(cases[3].answer, /ملک غیرمنقول/);
  assert.match(cases[4].answer, /دادخواست با رعایت/);
  assert.equal(p.written.filter(w => w.kind === 'real').length, 3);
});

test('vertical key parser ignores numbered option-like lines outside answer key heading', () => {
  const md = [
    '# روز ۱۱۲ — آزمون',
    '## متن درس',
    '۱) ج',
    '۲) الف',
    '۳) ب',
    '۴) د',
    '## تست‌ها',
    '**سؤال 1** متن سؤال اول؟',
    'الف) اول',
    'ب) دوم',
    'ج) سوم',
    'د) چهارم',
    '**سؤال 2** متن سؤال دوم؟',
    'الف) اول',
    'ب) دوم',
    'ج) سوم',
    'د) چهارم',
    '**سؤال 3** متن سؤال سوم؟',
    'الف) اول',
    'ب) دوم',
    'ج) سوم',
    'د) چهارم',
    '**سؤال 4** متن سؤال چهارم؟',
    'الف) اول',
    'ب) دوم',
    'ج) سوم',
    'د) چهارم'
  ].join('\n');
  const p = Parser.parseDay(md, 112);
  assert.equal(p.counts.keyed, 0);
});
