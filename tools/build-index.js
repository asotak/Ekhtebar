#!/usr/bin/env node
'use strict';

/* Rebuild derived day index and append daily topic nodes without rewriting curated topic taxonomy. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Parser = require('../src/parser.js');

const root = path.resolve(__dirname, '..');
const contentDir = path.join(root, 'src', 'content');
const indexPath = path.join(contentDir, 'index.js');
const topicsPath = path.join(root, 'src', 'topics-manifest.js');
const checkOnly = process.argv.includes('--check');

function loadDayFiles() {
  const window = { __EK: { md: {}, index: [] } };
  const files = fs.readdirSync(contentDir).filter(x => /^days-.*\.js$/.test(x)).sort();
  for (const file of files) {
    const source = fs.readFileSync(path.join(contentDir, file), 'utf8');
    vm.runInNewContext(source, { window }, { filename: file });
  }
  return window.__EK.md;
}
function readIndex() {
  const window = { __EK: { md: {}, index: [] } };
  vm.runInNewContext(fs.readFileSync(indexPath, 'utf8'), { window }, { filename: 'index.js' });
  return window.__EK.index || [];
}
function readTopics() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(topicsPath, 'utf8'), { window }, { filename: 'topics-manifest.js' });
  if (!window.__EK_TOPICS || !Array.isArray(window.__EK_TOPICS.topics)) throw new Error('Invalid topics manifest');
  return window.__EK_TOPICS;
}
function courseFor(day) {
  if (day >= 1 && day <= 34) return 'civil';
  if (day >= 35 && day <= 61) return 'acp';
  if (day >= 62 && day <= 81) return 'comm';
  if (day >= 82 && day <= 110) return 'pen';
  if (day >= 111 && day <= 136) return 'cpp';
  return 'other';
}
const courseNames = {
  civil: 'حقوق مدنی', acp: 'آیین دادرسی مدنی', comm: 'حقوق تجارت',
  pen: 'حقوق جزا', cpp: 'آیین دادرسی کیفری', other: 'سایر'
};

const mdByDay = loadDayFiles();
const previousIndex = readIndex();
const oldByDay = new Map(previousIndex.map(x => [x.day, x]));
const days = Object.keys(mdByDay).map(Number).sort((a, b) => a - b);
const nextIndex = days.map(day => {
  const md = mdByDay[String(day).padStart(3, '0')];
  const parsed = Parser.parseDay(md, day);
  const old = oldByDay.get(day) || {};
  return Object.assign({}, old, {
    day,
    title: old.title || Parser.shortTitle(parsed.title, 'day-' + day),
    subtitle: old.subtitle || parsed.subtitle,
    size: md.length,
    counts: parsed.counts,
    warn: parsed.warn,
    issues: parsed.issues,
    written: parsed.written.map(w => ({ id: w.id, kind: w.kind, title: w.title, a: !!w.answer }))
  });
});
const nextIndexSource = 'window.__EK = window.__EK || { md: {}, index: [] };\nwindow.__EK.index = ' +
  JSON.stringify(nextIndex) + ';\n';

const topics = readTopics();
let topicsChanged = false;
for (const day of days) {
  const parsed = Parser.parseDay(mdByDay[String(day).padStart(3, '0')], day);
  const id = 'day.' + String(day).padStart(3, '0');
  const existing = topics.topics.find(t => t.id === id || (t.sources || []).some(s => s.day === day));
  if (existing) continue;
  const courseId = courseFor(day);
  const courseNodeId = 'course.' + courseId;
  if (!topics.topics.some(t => t.id === courseNodeId)) {
    topics.topics.push({ id: courseNodeId, title: courseNames[courseId], courseId, sources: [], kind: 'course' });
  }
  topics.topics.push({
    id, title: Parser.shortTitle(parsed.title, 'day-' + day), courseId,
    parentId: courseNodeId, kind: 'daily',
    sources: [{ day, heading: parsed.title || ('روز ' + day) }]
  });
  topicsChanged = true;
}
const currentIndexSource = fs.readFileSync(indexPath, 'utf8');
const currentTopicsSource = fs.readFileSync(topicsPath, 'utf8');
  nextTopicsSource = "/* topics-manifest.js — generated daily topic nodes; curated topic relationships are preserved. */\n" +
    "(function (root) {\n  'use strict';\n  root.__EK_TOPICS = " + json + ";\n})(typeof window !== 'undefined' ? window : globalThis);\n";
  const json = JSON.stringify(topics, null, 2).split('\n').map(line => '  ' + line).join('\n');
  nextTopicsSource = "/* topics-manifest.js — generated daily topic nodes; curated topic relationships are preserved. */\n" +
    "(function (root) {\n  'use strict';\n  root.__EK_TOPICS = " + json + ";\n})(typeof window !== 'undefined' ? window : globalThis);\n";
}
const drift = [];
if (currentIndexSource !== nextIndexSource) drift.push('src/content/index.js');
if (currentTopicsSource !== nextTopicsSource) drift.push('src/topics-manifest.js');
if (checkOnly) {
  if (drift.length) {
    console.error('Derived files are stale: ' + drift.join(', '));
    process.exitCode = 1;
  } else console.log('Derived files are current (' + days.length + ' days).');
} else {
  fs.writeFileSync(indexPath, nextIndexSource);
  if (topicsChanged) fs.writeFileSync(topicsPath, nextTopicsSource);
  console.log('Generated index for ' + days.length + ' days' + (topicsChanged ? ' and updated daily topic nodes.' : '.'));
}
