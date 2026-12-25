const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
const topicUi = fs.readFileSync(path.join(__dirname, '../src/topic-ui.js'), 'utf8');
const exam = fs.readFileSync(path.join(__dirname, '../src/exam.js'), 'utf8');

test('topic progress is flushed and included in exported backups', () => {
  assert.match(main, /Promise\.all\(\[App\.flush\(\), App\.saveTopicState\(\)\]\)/);
  assert.match(main, /topicState:\s*App\.topicState/);
});

test('backup restore restores topic progress and safely handles older backups', () => {
  assert.match(main, /window\.ExamPure\.restoreBackupData/);
  assert.match(exam, /j\.topicState\s*&&\s*j\.topicState\.schemaVersion\s*===\s*1/);
  assert.match(exam, /topicState: j\.topicState[\s\S]*?: null/);
  assert.match(main, /if \(data\.topicState\) await must\(await App\.idb\.set\('topicState', data\.topicState\)/);
});

test('clear progress resets topic progress but retains imported days', () => {
  assert.match(main, /const ex = App\.S\.extra;[\s\S]*?App\.S\.extra = ex;[\s\S]*?App\.topicState = \{ schemaVersion: 1, topics: \{\} \}/);
  assert.match(main, /App\.saveTopicState\(\)/);
});

test('newly imported days without a manifest topic get a generated standalone topic', () => {
  assert.match(topicUi, /async function allTopics\(\)/);
  assert.match(topicUi, /for \(const day of App\.days\(\)\)/);
  assert.match(topicUi, /window\.Parser\.getHeadings\(md\.split\('\\n'\)\)/);
  assert.match(topicUi, /generated:\s*true/);
  assert.match(topicUi, /sources:\s*\[\{ day, heading: headings\[0\]\.text \}\]/);
});
