#!/usr/bin/env node
'use strict';
/* One-time/recovery extraction from legacy bundles. Refuses to overwrite an
   existing Markdown source unless --force is explicit. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { FIRST_DAY, LAST_DAY, pad, sourcePath } = require('./build-content.js');

const root = path.resolve(__dirname, '..');
const contentDir = path.join(root, 'src', 'content');
const force = process.argv.includes('--force');
const window = { __EK: { md: {}, index: [] } };
for (const file of fs.readdirSync(contentDir).filter(f => /^days-\d{3}-\d{3}\.js$/.test(f)).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(contentDir, file), 'utf8'), { window }, { filename: file });
}
let written = 0;
for (let day = FIRST_DAY; day <= LAST_DAY; day++) {
  const key = pad(day);
  if (typeof window.__EK.md[key] !== 'string') throw new Error('Bundle is missing day ' + day);
  const file = sourcePath(day);
  if (fs.existsSync(file) && !force) throw new Error('Refusing to overwrite existing source: ' + file + ' (use --force only for deliberate recovery)');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, window.__EK.md[key]);
  written++;
}
console.log('Extracted ' + written + ' Markdown days from legacy bundles.');
