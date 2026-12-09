const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('service worker updates wait for explicit user approval and preserve other apps caches', () => {
  const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  assert.match(sw, /const VER = 'ek-v14-study-plan-mixed'/);
  assert.match(sw, /if \(e\.data && e\.data\.type === 'SKIP_WAITING'\) self\.skipWaiting\(\)/);
  assert.match(sw, /k\.startsWith\('ek-'\) && k !== VER/);
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('message'"));
  assert.doesNotMatch(install, /skipWaiting/);
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.id, './index.html?app=ekhtebar');
});

test('Verdict prompts remain offline and provide clipboard fallback', () => {
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  assert.match(main, /navigator\.clipboard\.writeText/);
  assert.match(main, /document\.execCommand\('copy'\)/);
  assert.match(main, /متن مرتبط روز/);
  assert.match(main, /در متن روز صریحاً موجود نیست/);
  assert.match(main, /6000/);
  assert.match(main, /S\.wr\[item\.id\]/);
  assert.doesNotMatch(main.slice(main.indexOf('/* ---------- متن‌ساز آفلاین'), main.indexOf('/* ---------- مسیریاب')), /fetch\s*\(/);
});
