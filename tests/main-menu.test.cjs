const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('categorized menu exposes existing destinations without changing the primary navigation', () => {
  const index = read('index.html');
  const main = read('src/main.js');
  assert.match(index, /id="menubtn"[^>]*aria-controls="app-menu"/);
  assert.match(main, /menuGroup\('فضای اصلی'/);
  assert.match(main, /menuGroup\('مطالعه و تمرین'/);
  assert.match(main, /menuGroup\('مرور و ارزیابی'/);
  assert.match(main, /menuGroup\('مدیریت'/);
  for (const route of ['#/', '#/lib', '#/review', '#/tests', '#/topics', '#/write', '#/stats', '#/final', '#/notes', '#/search', '#/settings']) {
    assert.ok(main.includes("'" + route + "'"), 'missing menu route ' + route);
  }
  assert.match(main, /navItem\('tests'/);
  assert.doesNotMatch(main, /navItem\('more'/);
  assert.match(main, /if \(name === 'settings'\) r = await settings\(el, params\)/);
});

test('menu closes on Escape and traps keyboard focus while open', () => {
  const main = read('src/main.js');
  assert.match(main, /ev\.key === 'Escape'/);
  assert.match(main, /ev\.key === 'Tab'/);
  assert.match(main, /aria-expanded/);
  assert.match(main, /aria-hidden/);
});

test('offline shell cache is versioned for the new menu', () => {
  assert.match(read('sw.js'), /importScripts\('src\/version\.js', 'src\/precache-manifest\.js', 'src\/sw-update\.js'\)/); assert.match(read('sw.js'), /const VER = self\.AppVersion\.cache/);
});
