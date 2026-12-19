'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readMarkdownDays, checkBundles, pad } = require('../tools/build-content.js');
const { buildManifest, manifestPath } = require('../tools/content-equivalence.js');

test('Markdown source contains exactly days 1-178', () => {
  const md = readMarkdownDays();
  assert.equal(Object.keys(md).length, 178);
  for (let day = 1; day <= 178; day++) assert.equal(typeof md[pad(day)], 'string');
});

test('generated bundles are byte-identical to committed bundles', () => {
  const { generated, drift } = checkBundles();
  assert.equal(Object.keys(generated).length, 18);
  assert.deepEqual(drift, []);
});

test('baseline preserved outside pilot; counts, keys, topics, core/reserve intact', () => {
  const current = buildManifest();
  const baseline = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const pilotDays = new Set([3, 62, 84]);
  for (const day of current.days) {
    if (!pilotDays.has(day.day)) assert.deepEqual(day, baseline.days[day.day - 1], 'non-pilot day changed: ' + day.day);
  }
  assert.deepEqual(current.topicAssignments.map(t => t.count), baseline.topicAssignments.map(t => t.count));
  assert.equal(current.totals.days, 178);
  assert.equal(current.totals.tests, 3796);
  assert.equal(current.totals.keyed, 3796);
  assert.deepEqual(current.totals.keys, { '1': 949, '2': 949, '3': 949, '4': 949 });
  assert.equal(current.topicCoverage.duplicatedCount, 0);
  // Baseline defect recorded, not introduced or hidden by this migration:
  // days 10 and 16 (16 tests each) have no topic assignment.
  assert.equal(current.topicCoverage.missingCount, 32);
  assert.equal(current.days.reduce((n, d) => n + d.coreTestIds.length, 0), 1902);
  assert.equal(current.days.reduce((n, d) => n + d.reserveTestCount, 0), 1894);
});
