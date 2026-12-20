'use strict';
/* ساخت فایل‌های متن آرای وحدت رویه و نظریات مشورتی از data/precedents/*.json
   اجرا: node tools/build-precedents.js [--check]
   هر مجموعه فایل و کش مستقل خودش را دارد تا به‌روزرسانی افزایشی فقط
   همان مجموعه تغییریافته را دانلود کند. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'data', 'precedents');
const outDir = path.join(root, 'src', 'precedents');

function files() {
  return fs.readdirSync(srcDir).filter(f => f.endsWith('.json')).sort();
}
function validate(data, file) {
  const bad = msg => { throw new Error(file + ': ' + msg); };
  if (!data.collection || !data.label || !data.kind) bad('collection/label/kind لازم است');
  if (!['unification', 'advisory'].includes(data.kind)) bad('kind نامعلوم است');
  if (data.schemaVersion !== 1) bad('schemaVersion باید ۱ باشد');
  if (!data.dataVersion || !data.cacheName) bad('نسخه و کش مستقل مجموعه لازم است');
  if (!data.audit || data.audit.status !== 'audited-local' || !data.audit.releaseApproval) {
    bad('ممیزی مستقل و وضعیت تأیید انتشار ثبت نشده است');
  }
  if (!data.versionLabel || !data.checkedOn) bad('برچسب نسخه و تاریخ مقابله لازم است');
  const recs = data.records || {};
  if (!Object.keys(recs).length) bad('رکوردی نیست');
  for (const [key, r] of Object.entries(recs)) {
    /* کلید رخداد در متن روز ممکن است تاریخ صدور یا شمارهٔ وارونه باشد؛
       در آن صورت occurrenceKey صریح لازم است و شمارهٔ واقعی جداگانه ثبت می‌شود. */
    if (r.occurrenceKey != null) {
      if (String(r.occurrenceKey) !== key) bad('کلید رخداد رکورد با کلید داده نمی‌خواند: ' + key);
      if (String(r.number) === key) bad('کلید رخداد رکورد ' + key + ' با شماره یکی است و نباید جدا ثبت شود');
      if (!r.auditNote || r.auditNote.indexOf(String(r.number)) < 0) {
        bad('نگاشت کلید رخداد ' + key + ' به شمارهٔ واقعی در یادداشت ممیزی صریح نیست');
      }
    } else if (String(r.number) !== key) bad('کلید رکورد با شماره نمی‌خواند: ' + key);
    if (r.kind !== data.kind) bad('نوع رکورد ' + key + ' با مجموعه نمی‌خواند');
    if (!r.date || !r.subject || !r.issuer) bad('تاریخ/موضوع/مرجع رکورد ' + key + ' نیست');
    const v = r.validity || {};
    if (!['current', 'repealed', 'unknown'].includes(v.status)) bad('وضعیت اعتبار رکورد ' + key + ' نامعلوم است');
    if (!v.note) bad('یادداشت اعتبار رکورد ' + key + ' نیست؛ سکوت مجاز نیست');
    if (!Array.isArray(r.sources) || r.sources.length < 2) bad('رکورد ' + key + ' دست‌کم دو منبع می‌خواهد');
    for (const s of r.sources) if (!s.name || !/^https:\/\//.test(s.url || '')) bad('منبع رکورد ' + key + ' بدون نام/نشانی معتبر');
    if (!r.checkedOn) bad('تاریخ مقابله رکورد ' + key + ' نیست');
    if (data.kind === 'unification') {
      const sec = r.sections || {};
      if (!sec.ruling || sec.ruling.trim().length < 50) bad('متن رأی هیأت عمومی رکورد ' + key + ' نیست/کوتاه است');
      for (const k of ['caseReport', 'prosecutorOpinion']) {
        if (!(k in sec)) bad('بخش ' + k + ' رکورد ' + key + ' جدا ثبت نشده است');
      }
    } else {
      if (!r.question || !r.answer || r.answer.trim().length < 50) bad('پرسش/پاسخ نظریه ' + key + ' نیست/کوتاه است');
    }
  }
  return data;
}
function normalizeSearch(s) {
  return String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
    .replace(/[\u200c\s]+/g, ' ').trim();
}
function enrich(data) {
  const out = JSON.parse(JSON.stringify(data));
  for (const r of Object.values(out.records)) {
    const body = data.kind === 'unification'
      ? [r.sections.caseReport, r.sections.prosecutorOpinion, r.sections.ruling].filter(Boolean).join('\n')
      : r.question + '\n' + r.answer;
    r.searchText = normalizeSearch(out.label + ' رأی وحدت رویه ' + r.number + ' نظریه مشورتی ' + r.number +
      (r.occurrenceKey ? ' ' + r.occurrenceKey : '') + ' ' + r.subject + ' ' + body);
  }
  out.contentHash = crypto.createHash('sha256')
    .update(JSON.stringify(data)).digest('hex').slice(0, 16);
  out.cacheKey = out.cacheName + '-' + out.contentHash;
  return out;
}
function sourceFor(data) {
  data = enrich(data);
  return '/* precedents/' + data.collection + '.js — تولیدشده با tools/build-precedents.js از data/precedents/' + data.collection + '.json؛ دستی ویرایش نکنید. */\n' +
    '(function (root) {\n  \'use strict\';\n' +
    '  const store = root.__EK_PRECEDENTS = root.__EK_PRECEDENTS || {};\n' +
    '  store[' + JSON.stringify(data.collection) + '] = ' + JSON.stringify(data) + ';\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = store[' + JSON.stringify(data.collection) + '];\n' +
    '})(typeof self !== \'undefined\' ? self : globalThis);\n';
}
function expectedFiles() {
  return files().map(file => {
    const data = validate(JSON.parse(fs.readFileSync(path.join(srcDir, file), 'utf8')), file);
    if (data.collection + '.json' !== file) throw new Error(file + ': نام فایل با شناسه مجموعه نمی‌خواند');
    return { path: 'src/precedents/' + data.collection + '.js', content: sourceFor(data), data };
  });
}
if (require.main === module) {
  const check = process.argv.includes('--check');
  const list = expectedFiles();
  let stale = false;
  for (const f of list) {
    const full = path.join(root, f.path);
    const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    if (current !== f.content) {
      stale = true;
      if (!check) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(full, f.content); }
      console.log((check ? 'STALE ' : 'WROTE ') + f.path);
    }
  }
  const extra = fs.existsSync(outDir)
    ? fs.readdirSync(outDir).filter(f => f.endsWith('.js') && !list.some(x => x.path.endsWith('/' + f))) : [];
  if (extra.length) { stale = true; console.log('EXTRA src/precedents/' + extra.join(', src/precedents/')); }
  console.log(list.length + ' precedent files, ' +
    list.reduce((n, f) => n + Object.keys(f.data.records).length, 0) + ' records' +
    (check && !stale ? ', precedents in sync' : ''));
  if (check && stale) process.exitCode = 1;
}
module.exports = { expectedFiles, validate, sourceFor, enrich, normalizeSearch };
