'use strict';
/* ساخت فایل‌های متن قانون از منبع data/statutes/*.json
   اجرا: node tools/build-statutes.js [--check]
   هر قانون فایل جدا در src/statutes/<law>.js می‌گیرد تا به‌روزرسانی
   افزایشی فقط همان قانون تغییریافته را دانلود کند. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'data', 'statutes');
const outDir = path.join(root, 'src', 'statutes');

function lawFiles() {
  return fs.readdirSync(srcDir).filter(f => f.endsWith('.json')).sort();
}
function validate(data, file) {
  const bad = msg => { throw new Error(file + ': ' + msg); };
  if (!data.law || !data.label || !data.enacted) bad('law/label/enacted لازم است');
  if (data.schemaVersion !== 2) bad('schemaVersion باید ۲ باشد');
  if (!data.dataVersion || !data.cacheName) bad('نسخه و کش مستقل قانون لازم است');
  const v = data.validity || {};
  for (const k of ['enactedOn', 'amendedOn', 'repealedOn', 'lastConsolidatedOn']) {
    if (!(k in v)) bad('فیلد اعتبار جدا نیست: ' + k);
  }
  if (!v.enactedOn || !v.lastConsolidatedOn) bad('تاریخ تصویب/آخرین تنقیح لازم است');
  if (!data.audit || data.audit.status !== 'audited-local' || !data.audit.releaseApproval) {
    bad('ممیزی مستقل قانون و وضعیت تأیید انتشار ثبت نشده است');
  }
  if (!data.versionLabel || !data.checkedOn) bad('برچسب نسخه و تاریخ مقابله لازم است');
  if (!Array.isArray(data.sources) || data.sources.length < 2) bad('دست‌کم دو منبع (رسمی + مقابله) لازم است');
  for (const s of data.sources) if (!s.name || !/^https:\/\//.test(s.url || '')) bad('منبع بدون نام/نشانی معتبر');
  const arts = data.articles || {};
  if (!Object.keys(arts).length) bad('ماده‌ای نیست');
  for (const [key, a] of Object.entries(arts)) {
    if (String(a.article) !== key) bad('کلید ماده با شماره ماده نمی‌خواند: ' + key);
    const av = a.validity || {};
    for (const k of ['status', 'enactedOn', 'amendedOn', 'repealedOn', 'lastConsolidatedOn']) {
      if (!(k in av)) bad('فیلد اعتبار مادهٔ ' + key + ' جدا نیست: ' + k);
    }
    if (!['current', 'repealed', 'amended'].includes(av.status)) bad('وضعیت اعتبار مادهٔ ' + key + ' نامعلوم است');
    if (!Array.isArray(a.versions) || !a.versions.length) bad('نسخه‌های مادهٔ ' + key + ' نیست');
    const currents = a.versions.filter(x => x.status === 'current');
    if (currents.length !== 1) bad('مادهٔ ' + key + ' باید دقیقاً یک متن جاری داشته باشد');
    for (const ver of a.versions) {
      if (!['current', 'former'].includes(ver.status)) bad('وضعیت نسخهٔ مادهٔ ' + key + ' نامعلوم است');
      if (!ver.text || ver.text.trim().length < 10) bad('متن نسخهٔ مادهٔ ' + key + ' خالی/کوتاه است');
      if (ver.status === 'former' && !ver.validTo) bad('متن قبلی مادهٔ ' + key + ' پایان اعتبار ندارد');
    }
  }
  return data;
}
function normalizeSearch(s) {
  return String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
    .replace(/[\u200c\s]+/g, ' ').trim();
}
function segmentsOf(text) {
  const out = []; let note = null;
  for (const line of String(text).split(/\n/)) {
    const t = line.trim(); if (!t) continue;
    let m = t.match(/^تبصره(?:\s+([۰-۹0-9]+))?\s*-\s*(.*)$/);
    if (m) { note = m[1] ? Number(normalizeSearch(m[1])) : 0; out.push({ kind: 'note', number: note, text: t }); continue; }
    m = t.match(/^([۰-۹0-9]+)\s*-\s*(.*)$/);
    if (m) { note = null; out.push({ kind: 'clause', number: Number(normalizeSearch(m[1])), text: t }); continue; }
    m = t.match(/^(الف|ب|پ|ت|ث|ج|چ|ح|خ|د|ذ|ر|ز|ژ|س|ش|ص|ض|ط|ظ|ع|غ|ف|ق|ک|گ|ل|م|ن|و|ه|ی)\s*-\s*(.*)$/);
    if (m && note !== null) { out.push({ kind: 'subclause', note, label: m[1], text: t }); continue; }
    if (m) { out.push({ kind: 'clause-label', label: m[1], text: t }); continue; }
    out.push({ kind: note === null ? 'body' : 'note-body', note, text: t });
  }
  return out;
}
function enrich(data) {
  const out = JSON.parse(JSON.stringify(data));
  for (const a of Object.values(out.articles)) {
    const current = a.versions.find(x => x.status === 'current');
    a.currentText = current.text;
    a.segments = segmentsOf(current.text);
    a.searchText = normalizeSearch(out.label + ' ماده ' + a.article + ' ' + current.text);
  }
  out.contentHash = crypto.createHash('sha256')
    .update(JSON.stringify(data)).digest('hex').slice(0, 16);
  out.cacheKey = out.cacheName + '-' + out.contentHash;
  return out;
}
function sourceFor(data) {
  data = enrich(data);
  return '/* statutes/' + data.law + '.js — تولیدشده با tools/build-statutes.js از data/statutes/' + data.law + '.json؛ دستی ویرایش نکنید. */\n' +
    '(function (root) {\n  \'use strict\';\n' +
    '  const store = root.__EK_STATUTES = root.__EK_STATUTES || {};\n' +
    '  store[' + JSON.stringify(data.law) + '] = ' + JSON.stringify(data) + ';\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = store[' + JSON.stringify(data.law) + '];\n' +
    '})(typeof self !== \'undefined\' ? self : globalThis);\n';
}
function expectedFiles() {
  return lawFiles().map(file => {
    const data = validate(JSON.parse(fs.readFileSync(path.join(srcDir, file), 'utf8')), file);
    if (data.law + '.json' !== file) throw new Error(file + ': نام فایل با شناسه قانون نمی‌خواند');
    return { path: 'src/statutes/' + data.law + '.js', content: sourceFor(data), data };
  });
}
if (require.main === module) {
  const check = process.argv.includes('--check');
  const files = expectedFiles();
  let stale = false;
  for (const f of files) {
    const full = path.join(root, f.path);
    const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    if (current !== f.content) {
      stale = true;
      if (!check) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(full, f.content); }
      console.log((check ? 'STALE ' : 'WROTE ') + f.path);
    }
  }
  const extra = fs.existsSync(outDir)
    ? fs.readdirSync(outDir).filter(f => f.endsWith('.js') && !files.some(x => x.path.endsWith('/' + f))) : [];
  if (extra.length) { stale = true; console.log('EXTRA src/statutes/' + extra.join(', src/statutes/')); }
  console.log(files.length + ' statute files, ' +
    files.reduce((n, f) => n + Object.keys(f.data.articles).length, 0) + ' articles' +
    (check && !stale ? ', statutes in sync' : ''));
  if (check && stale) process.exitCode = 1;
}
module.exports = { expectedFiles, validate, sourceFor, enrich, segmentsOf, normalizeSearch };
