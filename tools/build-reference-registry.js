'use strict';
/* رجیستری مرکزی مستندات + ممیزی خواندنی هر ۱۷۸ روز.
   اجرا: node tools/build-reference-registry.js [--check] [--counts]
   خروجی: src/reference-registry.js (فشرده، برای نمایش «کجاها آمده» در برگه)
   هر رکورد: شناسهٔ قانون‌محور، وضعیت‌های رخداد، مقصدها، روزهای ارجاع‌دهنده،
   روزهای تست مرتبط و منبع تشخیص. متن هیچ روزی تغییر نمی‌کند و لینک نمایشی
   همچنان فقط در روزهای نمونه است. */
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');

const root = path.join(__dirname, '..');

function scanAll() {
  const docs = new Map();
  const totals = { candidates: 0, resolved: 0, ambiguous: 0, unresolved: 0 };
  const reasons = {};
  const lawCounts = {};
  const perDay = {}; const occurrences = []; const pilotOrdinal = {};
  const get = id => {
    if (!docs.has(id)) docs.set(id, {
      id, occurrences: 0, statuses: { resolved: 0, ambiguous: 0, unresolved: 0 },
      referringDays: new Set(), testDays: new Set(), destinations: new Map(),
      sources: new Set(), reasons: new Set(), sampleText: null, law: null,
    });
    return docs.get(id);
  };
  for (let day = 1; day <= 178; day++) {
    const md = fs.readFileSync(path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
    const { refs } = P.analyzeMarkdown(md, day, index);
    perDay[day] = { candidates: refs.length, resolved: 0, ambiguous: 0, unresolved: 0 };
    for (const r of refs) {
      totals.candidates++; totals[r.registryStatus]++; perDay[day][r.registryStatus]++;
      if (r.reason) reasons[r.reason] = (reasons[r.reason] || 0) + 1;
      const law = r.law || (r.target && r.target.law) || null;
      if (law) lawCounts[law] = (lawCounts[law] || 0) + 1;
      const d = get(r.documentId);
      d.occurrences++; d.statuses[r.registryStatus]++;
      d.referringDays.add(day);
      if (r.lawSource) d.sources.add(r.lawSource);
      if (r.reason) d.reasons.add(r.reason);
      if (!d.sampleText) d.sampleText = r.text;
      if (!d.law && law) d.law = law;
      pilotOrdinal[day] = (pilotOrdinal[day] || 0) + 1;
      occurrences.push({
        pilotOrdinal: pilotOrdinal[day],
        documentId: r.documentId, day, heading: (r.headingTrail || []).filter(Boolean).pop() || '',
        phrase: r.text, status: r.registryStatus, law: law, lawSource: r.lawSource || null,
        reason: r.reason || null,
        destination: r.status === 'linked' ? { day: r.target.day, heading: r.target.heading || '' }
          : (r.choices || []).map(c => ({ day: c.day, heading: c.heading || '' })),
        secondReview: 'not-in-second-review-sample',
        temporal: 'unknown/[حل‌نشده]',
      });
      const dests = r.status === 'linked' ? [r.target] : (r.choices || []);
      for (const t of dests) {
        const k = t.day + '|' + (t.heading || '');
        if (!d.destinations.has(k)) d.destinations.set(k, { day: t.day, heading: t.heading || '', law: t.law || null });
      }
    }
    // ارجاع معکوس به تست‌ها: فقط استخراج داده، داخل تست لینک ساخته نمی‌شود.
    let trail = []; let inFence = false;
    for (const line of md.split(/\n/)) {
      if (/^```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) { trail = trail.slice(0, hm[1].length - 1); trail[hm[1].length - 1] = hm[2].trim(); continue; }
      if (!line.trim() || !P.isExcludedSection(trail)) continue;
      if (/پاسخ پرونده/.test(trail.join(' / '))) continue;
      for (const r of P.findReferences(line, { sourceDay: day, paragraph: line, paragraphStart: 0, headingTrail: trail.slice() }, index)) {
        get(r.documentId).testDays.add(day);
      }
    }
  }
  return { docs, totals, reasons, lawCounts, perDay, occurrences };
}

let _temporal = null;
function temporalMap() {
  if (_temporal) return _temporal;
  // فقط تاریخِ صریحِ سرتیتر/عنوان متن فعلی؛ بقیه unknown می‌ماند و حدس زده نمی‌شود.
  const out = {};
  for (let day = 1; day <= 178; day++) {
    const md = fs.readFileSync(path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
    for (const line of md.split(/\n/)) {
      if (!/^#{1,4}\s+/.test(line) || !/مصوب/.test(line)) continue;
      const law = P.detectLawIn(line);
      const m = line.match(/مصوب\s+([^—\-\n]{2,40})/);
      if (!law || !m) continue;
      const slug = P.lawSlug(law);
      if (!out[slug]) out[slug] = { enacted: m[1].split('ـ')[0].trim(), amended: 'unknown/[حل‌نشده]', effective: 'unknown/[حل‌نشده]',
        validity: 'unknown/[حل‌نشده]', officialSource: 'unknown/[حل‌نشده]', consolidation: 'unknown/[حل‌نشده]',
        source: 'سرتیتر متن فعلی روز ' + day };
    }
  }
  _temporal = out; return out;
}
function registryObject(scan) {
  // نسخهٔ همراه برنامه فشرده است: فقط روزهای ارجاع‌دهنده و روزهای تست.
  // رکورد کامل (وضعیت/مقصد/منبع تشخیص/دلیل) در ممیزی --counts و گزارش است.
  const out = {};
  for (const d of Array.from(scan.docs.values()).sort((a, b) => a.id.localeCompare(b.id))) {
    if (!d.statuses.resolved && !d.statuses.ambiguous && !d.testDays.size) continue;
    out[d.id] = { d: Array.from(d.referringDays).sort((a, b) => a - b),
      ...(d.testDays.size ? { t: Array.from(d.testDays).sort((a, b) => a - b) } : {}) };
  }
  return { docs: out, temporal: temporalMap() };
}

function render(scan) {
  return '/* تولیدشده با tools/build-reference-registry.js — دستی ویرایش نشود.\n' +
    '   رجیستری مرکزی مستندات: شناسهٔ قانون‌محور ← وضعیت رخدادها، روزهای ارجاع‌دهنده، مقصدها. */\n' +
    '(function (root) {\n  root.__EK_REF_REGISTRY = ' + JSON.stringify(registryObject(scan)) + ';\n' +
    '  if (typeof module !== "undefined" && module.exports) module.exports = root.__EK_REF_REGISTRY;\n' +
    '})(typeof window !== "undefined" ? window : globalThis);\n';
}

function secondReviewMap() {
  const file = path.join(root, 'docs/research/reference-second-review-2026-12-19.json');
  if (!fs.existsSync(file)) return { meta: null, byOccurrence: {} };
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const byOccurrence = {};
  for (const item of data.sample || []) byOccurrence[item.day + ':' + item.pilotOrdinal] = item.verdict;
  return { meta: data.meta || null, byOccurrence };
}
function auditObject(scan) {
  const secondReview = secondReviewMap();
  return {
    generatedBy: 'tools/build-reference-registry.js',
    note: 'ممیزی خواندنی هر ۱۷۸ روز؛ لینک نمایشی فقط در روزهای نمونه است. نسخهٔ زمانی نامعلوم unknown/[حل‌نشده] است.',
    totals: scan.totals, perDay: scan.perDay, uniqueDocuments: scan.docs.size, reasons: scan.reasons, secondReview: secondReview.meta,
    temporal: temporalMap(),
    documents: Array.from(scan.docs.values()).sort((a, b) => a.id.localeCompare(b.id)).map(d => ({
      documentId: d.id, law: d.law, occurrences: d.occurrences, statuses: d.statuses,
      referringDays: Array.from(d.referringDays).sort((a, b) => a - b),
      testDays: Array.from(d.testDays).sort((a, b) => a - b),
      destinations: Array.from(d.destinations.values()).map(x => x.day),
      detectionSources: Array.from(d.sources), reasons: Array.from(d.reasons),
      temporal: temporalMap()[d.id.split(':')[0]] || 'unknown/[حل‌نشده]',
    })),
    occurrences: scan.occurrences.filter(o => P.PILOT_DAYS.includes(o.day))
      .map(o => Object.assign({}, o, { secondReview: secondReview.byOccurrence[o.day + ':' + o.pilotOrdinal] || 'not-in-second-review-sample' })),
    occurrencesNote: 'رخدادهای کامل در شمارش هر ۱۷۸ روز آمده؛ فهرست رخداد این فایل روزهای نمونه است تا حجم PR بی‌جهت بزرگ نشود و با ابزار بازتولید می‌شود.',
  };
}
if (require.main === module) {
  const scan = scanAll();
  const out = render(scan);
  const audit = JSON.stringify(auditObject(scan)) + '\n';
  const file = path.join(root, 'src/reference-registry.js');
  const auditFile = path.join(root, 'docs/research/reference-audit-2026-12-19.json');
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const currentAudit = fs.existsSync(auditFile) ? fs.readFileSync(auditFile, 'utf8') : '';
    if (current !== out || currentAudit !== audit) { console.error('رجیستری/ممیزی ناهمگام است؛ node tools/build-reference-registry.js اجرا شود'); process.exit(1); }
    console.log('reference registry+audit in sync:', scan.docs.size, 'documents,', scan.occurrences.length, 'occurrences');
  } else if (process.argv.includes('--counts')) {
    const docs = Array.from(scan.docs.values());
    const repeated = docs.filter(d => d.occurrences > 1).length;
    const topDocs = docs.slice().sort((a, b) => b.occurrences - a.occurrences).slice(0, 15)
      .map(d => ({ id: d.id, occurrences: d.occurrences, days: d.referringDays.size, statuses: d.statuses }));
    const topLaws = Object.entries(scan.lawCounts).sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([law, n]) => ({ law, label: P.lawLabel(law), occurrences: n }));
    const pilot = {};
    for (const d of P.PILOT_DAYS) pilot[d] = scan.perDay[d];
    console.log(JSON.stringify({
      totals: scan.totals, uniqueDocuments: scan.docs.size, repeatedDocuments: repeated,
      reasons: scan.reasons, topLaws, topDocs, pilot,
      withTestDays: docs.filter(d => d.testDays.size).length,
      registryBytes: Buffer.byteLength(out),
    }, null, 1));
  } else {
    fs.writeFileSync(file, out);
    fs.writeFileSync(auditFile, audit);
    console.log('wrote src/reference-registry.js', scan.docs.size, 'documents,', Buffer.byteLength(out), 'bytes; audit', Buffer.byteLength(audit), 'bytes');
  }
}
module.exports = { scanAll, registryObject, render, auditObject, temporalMap };
