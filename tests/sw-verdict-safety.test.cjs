const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('service worker updates activate automatically and preserve other apps caches', () => {
  const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  assert.match(sw, /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/); assert.match(sw, /const VER = self\.AppVersion\.cache/);
  assert.match(sw, /if \(e\.data && e\.data\.type === 'SKIP_WAITING'\) self\.skipWaiting\(\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '../src/sw-update.js'), 'utf8'), /name\.startsWith\('ek-'\) && name !== cacheName/);
  assert.match(fs.readFileSync(path.join(__dirname, '../src/sw-update.js'), 'utf8'), /deps\.clients\.claim/);
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('message'"));
  assert.match(install, /updater\.install\(MANIFEST\)/); assert.doesNotMatch(sw, /addAll/);
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  assert.match(main, /register\('sw\.js', \{ updateViaCache: 'none' \}\)/);
  assert.match(main, /return reg\.update\(\)/);
  assert.match(main, /const hadController = !!navigator\.serviceWorker\.controller/);
  assert.match(main, /if \(!hadController \|\| reloadingForUpdate\) return;/);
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
