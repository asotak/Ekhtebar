#!/usr/bin/env node
'use strict';
/* Historical equivalence manifest for the Markdown-source migration.
   It proved, at that time and against baselineCommit, that content, keys,
   content identities, topic assignment and core/reserve splits did not move.
   It is an archived proof, not a current zero-change claim: content has
   since changed in separately approved batches, so --check is expected to
   differ today. Do not regenerate the baseline to make it pass; current
   build synchrony is checked by the build tools in CI. */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Parser = require('../src/parser.js');
const Learning = require('../src/learning.js');
const { FIRST_DAY, LAST_DAY, pad, readMarkdownDays, generatedBundles } = require('./build-content.js');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'content-src', 'baseline-manifest.json');

function sha(value) {
  return crypto.createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
}
function loadTopics() {
  const window = { Parser };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'topics-manifest.js'), 'utf8'), { window }, { filename: 'topics-manifest.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'topics.js'), 'utf8'), { window }, { filename: 'topics.js' });
  return window;
}
function loadIndex() {
  const window = { __EK: { md: {}, index: [] } };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'content', 'index.js'), 'utf8'), { window }, { filename: 'index.js' });
  return window.__EK.index;
}

function buildManifest() {
  const md = readMarkdownDays();
  const parsedByDay = {};
  const days = [];
  const totals = { days: 0, chars: 0, tests: 0, keyed: 0, cards: 0, golds: 0, written: 0, realWritten: 0, keys: {} };
  for (let day = FIRST_DAY; day <= LAST_DAY; day++) {
    const text = md[pad(day)];
    const parsed = Parser.parseDay(text, day);
    parsedByDay[day] = parsed;
    const testSplit = Learning.splitCoreReserve(parsed.tests, day, 'tests');
    const writtenSplit = Learning.splitCoreReserve(parsed.written, day, 'written');
    const keyCounts = {};
    for (const t of parsed.tests) {
      if (t.ans) { keyCounts[t.ans] = (keyCounts[t.ans] || 0) + 1; totals.keys[t.ans] = (totals.keys[t.ans] || 0) + 1; }
    }
    totals.days++; totals.chars += text.length; totals.tests += parsed.tests.length;
    totals.keyed += parsed.counts.keyed; totals.cards += parsed.cards.length;
    totals.golds += parsed.goldItems.length; totals.written += parsed.written.length;
    totals.realWritten += parsed.written.filter(w => w.kind === 'real').length;
    days.push({
      day,
      sha256: sha(text),
      chars: text.length,
      counts: parsed.counts,
      warn: parsed.warn,
      issues: parsed.issues,
      keyCounts,
      testIdentitySha256: sha(parsed.tests.map(t => [t.id, t.stableId, t.ans, t.q, t.opts, t.expl || ''])),
      cardIdentitySha256: sha(parsed.cards.map(c => [c.stableId, c.front, c.back])),
      goldIdentitySha256: sha(parsed.goldItems.map(g => [g.stableId, g.text])),
      writtenIdentitySha256: sha(parsed.written.map(w => [w.id, w.stableId, w.kind, w.title, w.prompt, w.answer || ''])),
      coreTestIds: testSplit.core.map(t => t.stableId),
      reserveTestCount: testSplit.reserve.length,
      coreWrittenIds: writtenSplit.core.map(w => w.stableId),
      reserveWrittenCount: writtenSplit.reserve.length,
    });
  }

  const topicWindow = loadTopics();
  const manifest = topicWindow.__EK_TOPICS;
  const resolved = topicWindow.TopicLayer.resolve(manifest, day => md[pad(day)]);
  const topicAssignments = [];
  const assigned = new Map();
  for (const topic of manifest.topics.filter(t => t.kind === 'topic')) {
    const resolvedTopic = resolved.topics.find(t => t.id === topic.id);
    const questions = topicWindow.TopicLayer.collectQuestions(
      Object.assign({}, topic, { sources: resolvedTopic ? resolvedTopic.sources : [] }),
      parsedByDay, manifest);
    const ids = questions.map(q => q.day + ':' + q.stableId);
    for (const id of ids) assigned.set(id, (assigned.get(id) || 0) + 1);
    topicAssignments.push({ id: topic.id, count: ids.length, identitySha256: sha(ids) });
  }
  const allTestIds = [];
  for (let day = FIRST_DAY; day <= LAST_DAY; day++) {
    for (const t of parsedByDay[day].tests) if (t.ans) allTestIds.push(day + ':' + t.stableId);
  }
  const missingFromTopics = allTestIds.filter(id => !assigned.has(id));
  const duplicatedAcrossTopics = [...assigned.entries()].filter(([, n]) => n > 1).map(([id, n]) => ({ id, count: n }));

  const bundles = generatedBundles(md);
  const bundleHashes = {};
  for (const [name, source] of Object.entries(bundles)) bundleHashes[name] = sha(source);
  const index = loadIndex();

  return {
    schemaVersion: 1,
    purpose: 'zero-change proof for Markdown source migration; not a legal-correctness claim',
    baselineCommit: '7cd300c488518d86ceef6a8e3a9f70bd7e616bed',
    totals,
    bundleSha256: bundleHashes,
    indexSha256: sha(index),
    indexDays: index.length,
    topicResolveErrors: resolved.errors,
    topicAssignments,
    topicCoverage: {
      keyedTests: allTestIds.length,
      assignedUnique: assigned.size,
      missingCount: missingFromTopics.length,
      missingSha256: sha(missingFromTopics),
      duplicatedCount: duplicatedAcrossTopics.length,
      duplicatedSha256: sha(duplicatedAcrossTopics),
    },
    days,
  };
}

if (require.main === module) {
  const checkOnly = process.argv.includes('--check');
  const current = buildManifest();
  if (checkOnly) {
    const expected = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (JSON.stringify(current) !== JSON.stringify(expected)) {
      console.error('Content equivalence manifest differs from the archived historical baseline (expected after later approved content changes; see content-src/BASELINE-ARCHIVE.md).');
      process.exitCode = 1;
    } else {
      console.log('Content equivalence manifest matches baseline (' + current.totals.days + ' days, ' +
        current.totals.tests + ' tests, ' + current.totals.keyed + ' keyed).');
    }
  } else {
    fs.writeFileSync(manifestPath, JSON.stringify(current, null, 2) + '\n');
    console.log('Wrote baseline manifest: ' + current.totals.days + ' days, ' + current.totals.tests +
      ' tests, ' + current.totals.keyed + ' keyed, topic missing ' + current.topicCoverage.missingCount +
      ', duplicated ' + current.topicCoverage.duplicatedCount + '.');
  }
}

module.exports = { buildManifest, manifestPath };
