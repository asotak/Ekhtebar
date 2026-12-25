'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'src/app.css'), 'utf8');
const reader = fs.readFileSync(path.join(root, 'src/reader.js'), 'utf8');

test('صفحه سرریز افقی ندارد و جدول در پوشش خودش اسکرول می‌شود', () => {
  assert.match(css, /html\{[^}]*overflow-x:clip/);
  assert.match(css, /body\{[^}]*overflow-x:clip/);
  assert.match(css, /\.tw\{[^}]*overflow-x:auto[^}]*max-width:100%[^}]*overscroll-behavior-x:contain/);
  assert.match(css, /\.md\{[^}]*overflow-wrap:anywhere/);
  assert.doesNotMatch(css, /\.md th,\.tbl th\{[^}]*white-space:nowrap/);
});

test('برگه ارجاع و فهرست مطالب اسکرول پس‌زمینه را قفل می‌کنند', () => {
  assert.match(css, /body\.sheet-open,body\.toc-open,body\.menu-open\{overflow:hidden/);
  assert.match(css, /\.sheet\{[^}]*overscroll-behavior:contain/);
  assert.match(css, /\.toc-list\{[^}]*overscroll-behavior:contain/);
  assert.match(reader, /classList\.add\('sheet-open'\)/);
  assert.match(reader, /classList\.remove\('sheet-open'\)/);
  assert.match(reader, /sheetScrollY = window\.scrollY/);
  assert.match(reader, /window\.scrollTo\(0, sheetScrollY\)/);
  assert.match(reader, /classList\.add\('toc-open'\)/);
  assert.match(reader, /classList\.remove\('toc-open'\)/);
  assert.match(reader, /return \(\) => \{ App\._overlayRouteClear = true; closeToc\(\);/);
});
