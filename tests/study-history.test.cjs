const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('study history is persisted per day without replacing existing reading state', () => {
  const core = read('src/core.js');
  const reader = read('src/reader.js');
  assert.match(core, /study: \{\},\s*\/\/ day/);
  assert.match(reader, /App\.S\.study\[day\]/);
  assert.match(reader, /studySession\.durationMs \+=/);
  assert.match(reader, /studySession\.lastHeading =/);
  assert.match(reader, /studyDay\.lastPosition = pos/);
  assert.match(reader, /savedPosition = App\.S\.last[\s\S]*studyDay\.lastPosition/);
  assert.match(reader, /App\.S\.last = \{ day, y: Math\.round\(scrollY\), heading:/);
});

test('study history is reachable from the categorized menu and resumes the saved day', () => {
  const main = read('src/main.js');
  assert.match(main, /name === 'study-history'/);
  assert.match(main, /'\#\/study-history', 'سابقه و ادامهٔ مطالعه'/);
  assert.match(main, /'ادامهٔ مطالعه از محل ذخیره‌شده'/);
  assert.match(main, /نمایش تاریخچهٔ نوبت‌ها/);
});
