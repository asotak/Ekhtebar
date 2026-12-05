const test = require('node:test');
const assert = require('node:assert/strict');
global.Parser = require('../src/parser.js');
require('../src/topics.js');

test('stable question identifiers are deterministic and versioned', () => {
  const q = { q: 'متن سؤال', opts: ['گزینه الف', 'گزینه ب', 'گزینه ج', 'گزینه د'] };
  const a = Parser.stableQuestionId(1, q, 1);
  assert.equal(a, Parser.stableQuestionId(1, q, 1));
  assert.match(a, /^qv1-001-/);
  assert.notEqual(a, Parser.stableQuestionId(2, q, 1));
  assert.notEqual(a, Parser.stableQuestionId(1, { ...q, q: 'متن تغییر یافته' }, 1));
  assert.notEqual(a, Parser.stableQuestionId(1, q, 2));
});

test('parseDay keeps legacy IDs and adds stable IDs without replacing them', () => {
  const md = [
    '# روز ۱ — آزمون',
    '**سؤال 1** متن اول؟',
    'الف) یک', 'ب) دو', 'ج) سه', 'د) چهار',
    '**سؤال 2** متن دوم؟',
    'الف) یک', 'ب) دو', 'ج) سه', 'د) چهار',
    '**سؤال 3** متن سوم؟',
    'الف) یک', 'ب) دو', 'ج) سه', 'د) چهار',
    '**سؤال 4** متن چهارم؟',
    'الف) یک', 'ب) دو', 'ج) سه', 'د) چهار'
  ].join('\n');
  const parsed = Parser.parseDay(md, 1);
  assert.deepEqual(parsed.tests.map(q => q.id), ['1', '2', '3', '4']);
  assert.ok(parsed.tests.every(q => q.legacyId === q.id && /^qv1-001-/.test(q.stableId)));
  assert.equal(new Set(parsed.tests.map(q => q.stableId)).size, parsed.tests.length);
});

test('topic manifest validator and heading resolver reject broken references', () => {
  const manifest = { schemaVersion: 1, topics: [{
    id: 'civil.persons.capacity', courseId: 'civil', title: 'اهلیت',
    sources: [{ day: 1, heading: 'اهلیت' }]
  }] };
  const checked = TopicLayer.validate(manifest, { courses: [{ id: 'civil' }], days: [1] });
  assert.equal(checked.valid, true);
  const resolved = TopicLayer.resolve(manifest, () => '# روز ۱\n## اهلیت\nمتن');
  assert.equal(resolved.errors.length, 0);
  assert.equal(resolved.topics[0].sources[0].text.trim(), 'متن');
  const broken = TopicLayer.validate({ schemaVersion: 1, topics: [{ ...manifest.topics[0], parentId: 'missing' }] }, { courses: [{ id: 'civil' }], days: [1] });
  assert.equal(broken.valid, false);
});


test('topic question collection filters strictly by resolved source line range', () => {
  const topic = { id: 'civil.persons', sources: [{ day: 1, lineStart: 5, lineEnd: 20 }] };
  const parsedByDay = { 1: { tests: [
    { id: '1', line: 4, ans: 1, q: 'outside before' },
    { id: '2', line: 5, ans: 2, q: 'inside start' },
    { id: '3', line: 19, ans: 3, q: 'inside end' },
    { id: '4', line: 20, ans: 4, q: 'outside end' },
    { id: '5', line: 10, ans: null, q: 'without key' }
  ] } };
  const questions = TopicLayer.collectQuestions(topic, parsedByDay);
  assert.deepEqual(questions.map(q => q.id), ['2', '3']);
  assert.ok(questions.every(q => q.day === 1));
});


test('topic questions include all keyed questions when a day belongs to one topic', () => {
  const data = { schemaVersion: 1, topics: [{
    id: 'civil.persons', kind: 'topic', sources: [{ day: 1, heading: 'اشخاص' }]
  }] };
  const topic = { id: 'civil.persons', sources: [{ day: 1, lineStart: 5, lineEnd: 10 }] };
  const parsed = { 1: { tests: [
    { id: '1', line: 30, ans: 1, q: 'test at end of day' },
    { id: '2', line: 6, ans: 2, q: 'test in source range' },
    { id: '3', line: 40, ans: null, q: 'without answer key' }
  ] } };
  const questions = TopicLayer.collectQuestions(topic, parsed, data);
  assert.deepEqual(questions.map(q => q.id), ['1', '2']);
});

test('shared-day topics include only their explicitly assigned questions outside source ranges', () => {
  const data = { schemaVersion: 1, topics: [
    { id: 'civil.contracts', kind: 'topic', sources: [{ day: 20, heading: 'جعاله' }] },
    { id: 'civil.obligations', kind: 'topic', sources: [{ day: 20, heading: 'سقوط تعهدات' }] }
  ] };
  const topic = { id: 'civil.obligations', questionRefs: [{ day: 20, id: '3' }], sources: [
    { day: 20, lineStart: 20, lineEnd: 40 }
  ] };
  const parsed = { 20: { tests: [
    { id: '1', line: 80, ans: 1, q: 'other topic' },
    { id: '3', line: 90, ans: 3, q: 'assigned question' },
    { id: '4', line: 100, ans: 4, q: 'unassigned question' }
  ] } };
  const questions = TopicLayer.collectQuestions(topic, parsed, data);
  assert.deepEqual(questions.map(q => q.id), ['3']);
});
