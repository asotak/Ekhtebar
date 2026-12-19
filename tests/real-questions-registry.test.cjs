'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { validateRegistry, registryPath } = require('../tools/validate-real-questions.js');

test('real-question registry has provenance, attribution and no official-answer claim', () => {
  const data = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  assert.deepEqual(validateRegistry(data), []);
  assert.equal(data.records.length, 85);
  assert.ok(data.records.every(r => r.answerStatus === 'official-answer-not-found'));
  assert.ok(data.records.some(r => r.lesson === 'civil'));
  assert.ok(data.records.some(r => r.lesson === 'civil-procedure'));
  assert.ok(data.records.some(r => r.lesson === 'bar-regulations'));
});
