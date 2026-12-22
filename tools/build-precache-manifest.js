'use strict';
/* ساخت/بررسی مانیفست precache با هش SHA-256 هر فایل CORE.
   اجرا: node tools/build-precache-manifest.js [--check]
   در هر انتشار، بعد از تغییر نسخه و فایل‌ها این ابزار را اجرا کنید؛
   نشانگر داخل sw.js هم عوض می‌شود تا مرورگر service worker تازه را ببیند. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'src/app.css', 'src/version.js', 'src/sw-update.js',
  'src/vendor/marked.min.js', 'src/vendor/jszip.min.js', 'src/parser.js',
  'src/topics-manifest.js', 'src/topics.js', 'src/content/index.js',
  'src/content/days-001-010.js', 'src/content/days-011-020.js', 'src/content/days-021-030.js',
  'src/content/days-031-040.js', 'src/content/days-041-050.js', 'src/content/days-051-060.js',
  'src/content/days-061-070.js', 'src/content/days-071-080.js', 'src/content/days-081-090.js',
  'src/content/days-091-100.js', 'src/content/days-101-110.js', 'src/content/days-111-120.js',
  'src/content/days-121-130.js', 'src/content/days-131-140.js', 'src/content/days-141-150.js',
  'src/content/days-151-160.js', 'src/content/days-161-170.js', 'src/content/days-171-178.js',
  'src/history.js', 'src/learning.js', 'src/core.js', 'src/reference-index.js', 'src/reference-registry.js', 'src/statutes/acp.js', 'src/statutes/bar-ayinname.js', 'src/statutes/civil.js', 'src/statutes/comm.js', 'src/statutes/cpp.js', 'src/statutes/eslahi-tejarat.js', 'src/statutes/family.js', 'src/statutes/hesbi.js', 'src/statutes/pen.js', 'src/statutes/sabt.js', 'src/statutes/tazirat.js', 'src/statutes/shora.js', 'src/statutes/bar-vokala.js', 'src/statutes/sodoor-chek.js', 'src/statutes/elzam-sabt.js', 'src/statutes/bar-keyfiyat.js', 'src/statutes/isar.js', 'src/statutes/civil-liability.js', 'src/statutes/elzam-ayinname-3.js', 'src/statutes/barname-sheshom.js', 'src/statutes/afraz.js', 'src/statutes/ejra.js', 'src/statutes/elzam-ayinname-10.js', 'src/statutes/bazar.js', 'src/statutes/former-family.js', 'src/statutes/malekiyat-sanati.js', 'src/statutes/mahkumiyat.js', 'src/statutes/bar-esteghlal.js', 'src/statutes/tasfiye.js', 'src/statutes/kahesh.js', 'src/statutes/tashdid.js', 'src/statutes/ghachagh.js', 'src/statutes/dafatir.js', 'src/statutes/ejra-ayinname.js', 'src/statutes/barname-haftom.js', 'src/statutes/tejarat-electronic.js', 'src/statutes/afraz-ayinname.js', 'src/statutes/bar-sandoogh.js', 'src/statutes/barname-panjom.js', 'src/statutes/dalalan.js', 'src/statutes/davari.js', 'src/statutes/elzam-ayinname-tab10.js', 'src/statutes/elzam-ayinname-tab3.js', 'src/statutes/elzam-ayinname-tab8.js', 'src/statutes/enteghal-mal-gheyr.js', 'src/statutes/eshtebahat-sabti.js', 'src/statutes/hadnegar.js', 'src/statutes/javani-jamiat.js', 'src/statutes/maliat.js', 'src/statutes/masraf.js', 'src/statutes/mokhadder.js', 'src/statutes/owghaf.js', 'src/statutes/pishforosh.js', 'src/statutes/poolshooyi.js', 'src/statutes/rafe-mavane.js', 'src/statutes/rayane.js', 'src/statutes/rent-1356.js', 'src/statutes/rent-1376.js', 'src/statutes/sabt-sherkat.js', 'src/statutes/samandehi-maskan.js', 'src/statutes/taavoni.js', 'src/statutes/taeen-taklif.js', 'src/statutes/tashil.js', 'src/statutes/tosee-abzar.js', 'src/statutes/zabitan-ayinname.js', 'src/statutes/zamin-shahri.js', 'src/statute-text.js', 'src/precedents/unification.js', 'src/precedents/advisory.js', 'src/precedent-text.js', 'src/references.js', 'src/reader.js', 'src/quiz-session.js', 'src/quiz.js',
  'src/topic-ui.js', 'src/study.js', 'src/study-plan.js', 'src/exam.js', 'src/main.js'];

function buildManifest() {
  delete require.cache[require.resolve('../src/version.js')];
  const version = require('../src/version.js');
  const files = CORE.map(url => {
    const file = url === './' ? 'index.html' : url;
    const bytes = fs.readFileSync(path.join(root, file));
    return {
      url,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
      size: bytes.length
    };
  });
  return { app: version.app, cache: version.cache, backupFormat: version.backupFormat, files };
}

function manifestSource(manifest) {
  return '/* precache-manifest.js — تولیدشده با tools/build-precache-manifest.js؛ دستی ویرایش نکنید.\n' +
    '   هش هر فایل CORE اینجاست تا نصب نسخهٔ بعد فایل ثابت را از کش قبلی کپی کند. */\n' +
    '(function (root) {\n  \'use strict\';\n  const manifest = ' +
    JSON.stringify(manifest, null, 2).replace(/\n/g, '\n  ') + ';\n' +
    '  root.PrecacheManifest = manifest;\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = manifest;\n' +
    '})(typeof self !== \'undefined\' ? self : globalThis);\n';
}

function markerFor(manifest) {
  const hash = crypto.createHash('sha256').update(JSON.stringify(manifest)).digest('hex');
  return '/* precache-manifest: ' + manifest.app + ' ' + hash + ' */';
}

function expectedFiles() {
  const manifest = buildManifest();
  const swPath = path.join(root, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8');
  const marker = markerFor(manifest);
  const nextSw = /^\/\* precache-manifest: .* \*\/$/m.test(sw)
    ? sw.replace(/^\/\* precache-manifest: .* \*\/$/m, marker)
    : marker + '\n' + sw;
  return {
    manifest,
    files: [
      { path: 'src/precache-manifest.js', content: manifestSource(manifest) },
      { path: 'sw.js', content: nextSw }
    ]
  };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const { manifest, files } = expectedFiles();
  let stale = false;
  for (const file of files) {
    const full = path.join(root, file.path);
    const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    if (current !== file.content) {
      stale = true;
      if (!check) fs.writeFileSync(full, file.content);
      console.log((check ? 'STALE ' : 'WROTE ') + file.path);
    }
  }
  const total = manifest.files.reduce((sum, f) => sum + f.size, 0);
  console.log(manifest.app + ' ' + manifest.cache + ': ' + manifest.files.length +
    ' files, ' + total + ' bytes' + (check && !stale ? ', manifest in sync' : ''));
  if (check && stale) process.exitCode = 1;
}

module.exports = { CORE, buildManifest, manifestSource, markerFor };
