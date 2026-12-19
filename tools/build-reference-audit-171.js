'use strict';
/* ممیزی ۱۷۱ روز غیرنمونه؛ لینک مستقیم محافظه‌کارانه در هر ۱۷۸ روز مرئی است.
   اجرا: node tools/build-reference-audit-171.js [--check] */
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');
const index = require('../src/reference-index.js');
const root = path.join(__dirname, '..');
const COURSES = {
  civil: [1, 34, 'مدنی'], acp: [35, 61, 'آیین دادرسی مدنی'], comm: [62, 81, 'تجارت'],
  pen: [82, 110, 'جزا'], cpp: [111, 137, 'آیین دادرسی کیفری'],
  reg: [138, 162, 'ثبت/حسبی'], bar: [163, 178, 'مقررات وکالت'],
};
function audit() {
  const pilot = new Set(P.PILOT_DAYS);
  const perDay = {}; const perCourse = {}; const reasons = {}; const lawSources = {};
  const totals = { candidates: 0, linked: 0, choices: 0, unresolved: 0 };
  const conservative = { directLinked: 0, demoted: 0, trustedBy: {} };
  for (const [course, [from, to, label]] of Object.entries(COURSES)) {
    perCourse[course] = { label, days: [], candidates: 0, linked: 0, choices: 0, unresolved: 0, demoted: 0, reasons: {} };
    for (let day = from; day <= to; day++) {
      if (pilot.has(day)) continue;
      const md = fs.readFileSync(path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
      const { refs, counts } = P.analyzeMarkdown(md, day, index);
      const dayReasons = {};
      for (const r of refs) {
        if (r.reason) { dayReasons[r.reason] = (dayReasons[r.reason] || 0) + 1; reasons[r.reason] = (reasons[r.reason] || 0) + 1; }
        const src = r.lawSource || r.kind; lawSources[src] = (lawSources[src] || 0) + 1;
        if (r.status === 'linked') {
          conservative.directLinked++;
          const t = r.trustedBy || (r.kind !== 'article' ? r.kind : src);
          conservative.trustedBy[t] = (conservative.trustedBy[t] || 0) + 1;
        }
        if (r.reason === 'conservative-unverified-law') { conservative.demoted++; perCourse[course].demoted++; }
      }
      const unresolvedRate = counts.candidate ? counts.unresolved / counts.candidate : 0;
      const screeningPass = unresolvedRate <= 0.05 && counts.unresolved <= 5 &&
        !(dayReasons['unknown-law'] > 2) && !(dayReasons['ambiguous-law'] > 2);
      perDay[day] = {
        course, candidates: counts.candidate, linked: counts.linked, choices: counts.choices,
        unresolved: counts.unresolved, reasons: dayReasons,
        screening: screeningPass ? 'pass' : 'fail',
        readiness: 'conservative-direct-active',
        readinessReason: 'فقط لینک‌های مستقیم طبقهٔ محافظه‌کارانه (fresh20 قبول) مرئی‌اند؛ انتخاب‌های تنزل‌یافته احتمالی و بدون مقصدها بی‌لینک‌اند',
      };
      const c = perCourse[course]; c.days.push(day);
      c.candidates += counts.candidate; c.linked += counts.linked; c.choices += counts.choices; c.unresolved += counts.unresolved;
      for (const [k, v] of Object.entries(dayReasons)) c.reasons[k] = (c.reasons[k] || 0) + v;
      totals.candidates += counts.candidate; totals.linked += counts.linked;
      totals.choices += counts.choices; totals.unresolved += counts.unresolved;
    }
  }
  return {
    generatedBy: 'tools/build-reference-audit-171.js',
    scope: '۱۷۱ روز غیرنمونه؛ لینک مستقیم محافظه‌کارانه و انتخاب احتمالی هشدار‌دار در هر ۱۷۸ روز مرئی است',
    conservativeRule: 'لینک مستقیم فقط قانون صریح کنار ارجاع (explicit-* یا نام قانون منطبق)، بخش آموزشی همان روز با تطابق دقیق سرتیتر (same-day-heading-exact) و ارجاع صریح رأی/نظریه/روز؛ بقیهٔ حدس‌های بافتی به انتخاب شفاف conservative-unverified-law تنزل می‌کنند',
    acceptance: 'نمونهٔ مستقل تازه فقط روی لینک‌های مستقیم باقی‌مانده: ۴۲۰تایی طبقه‌ای هر درس ۶۰؛ خطای قطعی منفرد ≤۱٪ بدون خانوادهٔ قانون اشتباه؛ borderline جدا؛ نمونه تأیید تک‌تک همهٔ ارجاع‌ها نیست',
    screeningRule: 'pass فقط یعنی unresolved ≤۵٪ و ≤۵ و unknown/ambiguous ≤۲؛ این غربال کمی، تأیید مقصد یا صحت حقوقی نیست',
    readinessRule: 'فعال‌سازی مرحله‌ای فقط طبقهٔ مستقیم محافظه‌کارانه پس از قبولی fresh20؛ انتخاب‌های تنزل‌یافته قطعی نیستند و لینک مستقیم نمی‌شوند',
    temporal: 'unknown/[حل‌نشده] بدون منبع رسمی؛ درستی مقصد آموزشی از تنقیح رسمی جداست',
    totals, conservative, reasons, lawSources, perCourse, perDay,
  };
}
if (require.main === module) {
  const out = JSON.stringify(audit(), null, 1) + '\n';
  const file = path.join(root, 'docs/research/reference-audit-171-2026-12-19.json');
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out) { console.error('STALE reference-audit-171'); process.exit(1); }
    console.log('reference audit 171 in sync');
  } else { fs.writeFileSync(file, out); console.log('wrote docs/research/reference-audit-171-2026-12-19.json'); }
}
module.exports = { audit };
