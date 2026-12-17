const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('replacing an imported day reports impact and persists its backup before writing', () => {
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  assert.match(main, /const oldMd = await App\.getMd\(item\.d\)/);
  assert.match(main, /const oldParsed = await App\.getParsed\(item\.d\)/);
  assert.match(main, /preimport:' \+ item\.d \+ ':' \+ Date\.now\(\)/);
  assert.match(main, /if \(!confirm\('گزارش جایگزینی روزهای موجود:/);
  assert.ok(main.indexOf("await App.idb.set('preimport:") < main.indexOf("await App.idb.set('x:' + d"));
});

test('legacy backup restore remains compatible without topicState', () => {
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  const exam = fs.readFileSync(path.join(__dirname, '../src/exam.js'), 'utf8');
  assert.match(main, /window\.ExamPure\.restoreBackupData/);
  assert.match(exam, /j\.topicState && j\.topicState\.schemaVersion === 1/);
  assert.match(exam, /topicState: j\.topicState[\s\S]*?: null/); // کهنه = نگه‌داشتن فعلی
});
