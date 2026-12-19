#!/usr/bin/env node
'use strict';
/* Build src/content/days-*.js bundles from content-src/days/day-NNN.md.
   The Markdown files are the source of truth. Generated bundle bytes use the
   exact legacy serialization so a no-content-change migration is provable. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'content-src', 'days');
const contentDir = path.join(root, 'src', 'content');
const FIRST_DAY = 1;
const LAST_DAY = 178;
const BUNDLE_SIZE = 10;

function pad(day) { return String(day).padStart(3, '0'); }
function sourcePath(day) { return path.join(sourceDir, 'day-' + pad(day) + '.md'); }
function bundleRanges() {
  const ranges = [];
  for (let start = FIRST_DAY; start <= LAST_DAY; start += BUNDLE_SIZE) {
    ranges.push([start, Math.min(start + BUNDLE_SIZE - 1, LAST_DAY)]);
  }
  return ranges;
}
function bundleName(start, end) { return 'days-' + pad(start) + '-' + pad(end) + '.js'; }

function readMarkdownDays() {
  if (!fs.existsSync(sourceDir)) throw new Error('Missing content source directory: ' + sourceDir);
  const files = fs.readdirSync(sourceDir).sort();
  const expected = [];
  for (let day = FIRST_DAY; day <= LAST_DAY; day++) expected.push('day-' + pad(day) + '.md');
  const unexpected = files.filter(f => !expected.includes(f));
  const missing = expected.filter(f => !files.includes(f));
  if (missing.length || unexpected.length) {
    throw new Error('Markdown source set mismatch. Missing: ' + (missing.join(', ') || '-') +
      '; unexpected: ' + (unexpected.join(', ') || '-'));
  }
  const md = {};
  for (let day = FIRST_DAY; day <= LAST_DAY; day++) {
    md[pad(day)] = fs.readFileSync(sourcePath(day), 'utf8');
  }
  return md;
}

function serializeBundle(md, start, end) {
  const entries = [];
  for (let day = start; day <= end; day++) {
    const key = pad(day);
    if (typeof md[key] !== 'string') throw new Error('Missing markdown for day ' + day);
    entries.push(JSON.stringify(key) + ': ' + JSON.stringify(md[key]));
  }
  return 'Object.assign(window.__EK.md, {' + entries.join(', ') + '});\n';
}

function generatedBundles(md) {
  const out = {};
  for (const [start, end] of bundleRanges()) out[bundleName(start, end)] = serializeBundle(md, start, end);
  return out;
}

function checkBundles(md) {
  const generated = generatedBundles(md || readMarkdownDays());
  const drift = [];
  for (const [name, source] of Object.entries(generated)) {
    const file = path.join(contentDir, name);
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    if (current !== source) drift.push(name);
  }
  const expectedNames = Object.keys(generated).sort();
  const currentNames = fs.readdirSync(contentDir).filter(f => /^days-\d{3}-\d{3}\.js$/.test(f)).sort();
  for (const name of currentNames) if (!expectedNames.includes(name)) drift.push(name + ' (unexpected)');
  return { generated, drift };
}

function writeBundles(md) {
  const generated = generatedBundles(md || readMarkdownDays());
  for (const [name, source] of Object.entries(generated)) {
    fs.writeFileSync(path.join(contentDir, name), source);
  }
  return Object.keys(generated);
}

if (require.main === module) {
  const checkOnly = process.argv.includes('--check');
  const unknown = process.argv.slice(2).filter(a => a !== '--check');
  if (unknown.length) {
    console.error('Unknown argument(s): ' + unknown.join(', '));
    process.exitCode = 2;
  } else if (checkOnly) {
    const { drift } = checkBundles();
    if (drift.length) {
      console.error('Content bundles differ from Markdown source: ' + drift.join(', '));
      process.exitCode = 1;
    } else {
      console.log('Content bundles exactly match Markdown source (178 days, 18 bundles).');
    }
  } else {
    const names = writeBundles();
    console.log('Generated ' + names.length + ' content bundles from 178 Markdown days.');
  }
}

module.exports = { FIRST_DAY, LAST_DAY, pad, sourcePath, bundleRanges, bundleName, readMarkdownDays, serializeBundle, generatedBundles, checkBundles, writeBundles };
