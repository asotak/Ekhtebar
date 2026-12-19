'use strict';
/* ساخت/بررسی نمایهٔ ارجاع از content-src/days/day-*.md
   اجرا: node tools/build-reference-index.js [--check] [--counts]
   نمایه هر ۱۷۸ روز را پوشش می‌دهد؛ نمایش لینک در نمونه فقط در روزهای نمونه است. */
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');

const root = path.join(__dirname, '..');
const COURSE_LAW = { civil: 'civil', acp: 'acp', comm: 'comm', pen: 'pen', cpp: 'cpp' };

function dayPrimaryLaw(day, title, md) {
  const head = String(md || '').split(/\n/).slice(0, 8).join('\n');
  if (/لایحه‌ی قانونی اصلاح قسمتی|لایحهٔ قانونی اصلاح قسمتی|قانون مبنا:.*لایحه/.test(head)) return 'eslahi-tejarat';
  const course = P.courseOfDay(day);
  if (COURSE_LAW[course]) return COURSE_LAW[course];
  if (course === 'reg') return day >= 154 ? 'hesbi' : 'sabt';
  return null; // مقررات وکالت چند قانون دارد؛ قانون از سرتیتر/متن گرفته می‌شود.
}

const N = '[0-9۰-۹٠-٩]+';
const HEAD_ART_RE = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?(?:\\s*و\\s*(' + N + ')(?:\\s*و\\s*(' + N + '))?)?', 'g');
const EXPLICIT_RE = new RegExp('(?:بند\\s*' + N + '\\s+)?(?:تبصرهٔ?\\s*(?:' + N + ')?\\s*)?(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
const PREC_RE = new RegExp('رأی\\s+وحدت\\s+رویه(?:ٔ|ی)?\\s*(?:شمارهٔ?\\s*)?(' + N + ')', 'g');
const ADV_RE = new RegExp('نظریهٔ?\\s+(?:مشورتی\\s+)?(?:شمارهٔ?\\s*)?(' + N + '\\s*/\\s*' + N + '\\s*/\\s*' + N + ')', 'g');

function buildIndex() {
  const intervals = [];
  const precedents = {};
  const advisories = {};
  const days = {};
  const seenInterval = new Set();
  const seenSecondary = new Set();
  const addInterval = (law, from, to, day, heading, priority, anchor, exact) => {
    if (!law || !from || !to || to < from || to - from > 400) return;
    const key = [law, from, to, day, P.norm(heading)].join('|');
    if (seenInterval.has(key)) return;
    seenInterval.add(key);
    intervals.push({ law, from, to, day, heading, priority, anchor: anchor || heading, ...(exact ? { exact: true } : {}) });
  };
  const addNamed = (table, key, day, heading, priority, anchor) => {
    const list = table[key] || (table[key] = []);
    if (list.some(t => t.day === day && P.norm(t.heading) === P.norm(heading))) return;
    list.push({ day, heading, priority, anchor: anchor || heading });
  };

  for (let day = 1; day <= 178; day++) {
    const file = path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md');
    const md = fs.readFileSync(file, 'utf8');
    const lines = md.split(/\n/);
    const h1 = (lines.find(l => /^#\s+/.test(l)) || '').replace(/^#\s+/, '').trim();
    days[day] = { title: h1, heading: h1, course: P.courseOfDay(day) };
    const primary = dayPrimaryLaw(day, h1, md);
    let trail = []; let currentLaw = null;
    let inFence = false;

    for (const line of lines) {
      if (/^```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        const lvl = hm[1].length;
        const heading = hm[2].trim();
        trail = trail.slice(0, lvl - 1); trail[lvl - 1] = heading;
        if (lvl === 1) currentLaw = null;
        else if (/^(?:[0-9۰-۹]+[-.]\s*){0,2}(?:قانون|لایحه|آیین‌نامه)/.test(heading) && (heading.match(/مواد|ماده/g) || []).length <= 1) {
          const hl = P.detectLawIn(heading); if (hl) currentLaw = hl;
        }
        // بازه‌های سرتیتر: مقصد اصلی ماده‌ها
        let m; HEAD_ART_RE.lastIndex = 0;
        while ((m = HEAD_ART_RE.exec(heading))) {
          const from = P.num(m[1]);
          const to = m[2] ? P.num(m[2]) : from;
          if (/سابق/.test(heading.slice(m.index, m.index + m[0].length + 24))) continue;
          const lawNear = P.detectExplicitLaw(heading, m.index, m.index + m[0].length);
          let parentLaw = null; for (let i = lvl - 2; i >= 1 && !parentLaw; i--) parentLaw = P.detectLawIn(trail[i] || '');
          let law = lawNear || parentLaw || currentLaw || primary;
          // سرتیتر آیین‌نامه‌ای بدون نام قانون، قانون اصلی روز نیست.
          if (!lawNear && /آیین‌نامه/.test(heading) && !/قانون ثبت|لایحهٔ استقلال|لایحه استقلال/.test(heading)) law = null;
          const hn = P.norm(heading).replace(/^(?:\d+[-.]\s*){0,2}/, '').replace(/^بخش\s*\d+\s*[:：]\s*/, '');
          const exact = (hn.startsWith('ماده ' + from) || hn.startsWith('مواد ' + from) ||
            /^بند \d+ ماده \d+/.test(hn)) && !/در برابر/.test(heading);
          addInterval(law, from, to, day, heading, lvl === 1 || (lvl === 3 && !trail[1]) ? 55 : lvl === 2 ? 85 : 95, heading, exact);
          // فهرست «مواد ۴۸، ۸۳، ۸۵ و ۸۶» در سرتیتر/عنوان: هر شماره جدا هم مقصد دارد.
          if (!m[2] && (m[3] || m[4])) {
            [m[3], m[4]].filter(Boolean).forEach(x => addInterval(law, P.num(x), P.num(x), day, heading, lvl === 1 ? 55 : 90, heading));
          }
        }
        // بازهٔ دوم سرتیتر بدون تکرار «مواد»: «مواد ۲۱۱ تا ۲۱۳ و ۱۲۰۷ تا ۱۲۱۰»
        const bareRe = new RegExp('و\\s*(' + N + ')\\s*(?:تا|-|–)\\s*(' + N + ')', 'g');
        let bm; while ((bm = bareRe.exec(heading))) {
          const law = P.detectExplicitLaw(heading, bm.index, bm.index + bm[0].length) || currentLaw || primary;
          addInterval(law, P.num(bm[1]), P.num(bm[2]), day, heading, lvl === 1 ? 55 : lvl === 2 ? 85 : 95, heading, true);
        }
        // سرتیتر منبع با شمار ماده: «قانون وکالت … ـ ۵۸ ماده»
        const countM = heading.match(new RegExp('(' + N + ')\\s*ماده(?![0-9۰-۹])'));
        const headingLaw = P.detectLawIn(heading);
        if (countM && headingLaw && lvl >= 3) {
          addInterval(headingLaw, 1, P.num(countM[1]), day, heading, 92, heading, true);
        }
        let pm; PREC_RE.lastIndex = 0;
        while ((pm = PREC_RE.exec(heading))) addNamed(precedents, P.num(pm[1]), day, heading, 100, heading);
        const gm = heading.match(new RegExp('^رأی\\s+(?:شمارهٔ?\\s*)?(' + N + ')'));
        if (gm) addNamed(precedents, P.num(gm[1]), day, heading, 100, heading);
        let am; ADV_RE.lastIndex = 0;
        while ((am = ADV_RE.exec(heading))) addNamed(advisories, P.toEn(am[1]).replace(/\s+/g, ''), day, heading, 100, heading);
        continue;
      }
      if (!line.trim() || P.isExcludedSection(trail)) continue;
      const heading = trail.filter(Boolean).pop() || h1;
      const inProcedure = /رویه|نظریه|وحدت/.test(trail.join(' / '));
      let pm; PREC_RE.lastIndex = 0;
      while ((pm = PREC_RE.exec(line))) {
        addNamed(precedents, P.num(pm[1]), day, heading, inProcedure ? 85 : 45, line.trim().slice(0, 160));
      }
      if (inProcedure) {
        const gre = new RegExp('رأی\\s+(?:شمارهٔ?\\s*)?(' + N + ')', 'g');
        let gm; while ((gm = gre.exec(line))) {
          addNamed(precedents, P.num(gm[1]), day, heading, 80, line.trim().slice(0, 160));
        }
      }
      let am; ADV_RE.lastIndex = 0;
      while ((am = ADV_RE.exec(line))) {
        addNamed(advisories, P.toEn(am[1]).replace(/\s+/g, ''), day, heading, inProcedure ? 85 : 45, line.trim().slice(0, 160));
      }
      // ارجاع صریح به قانون دیگر: مقصد فرعی، تا مثلاً مادهٔ ۱۲ شوراها و مادهٔ ۴ حمایت خانواده
      // در روز صلاحیت پیدا شوند، حتی اگر سرتیتر مستقلی ندارند.
      let em; EXPLICIT_RE.lastIndex = 0;
      while ((em = EXPLICIT_RE.exec(line))) {
        const law = P.detectExplicitLaw(line, em.index, em.index + em[0].length);
        if (!law || law === primary || /شرح ماده‌به‌ماده/.test(heading)) continue;
        const from = P.num(em[1]);
        const to = em[2] ? P.num(em[2]) : from;
        const skey = law + '|' + from + '|' + to + '|' + day;
        if (seenSecondary.has(skey)) continue;
        seenSecondary.add(skey);
        addInterval(law, from, to, day, heading, 40, line.trim().slice(0, 160));
      }
      // فهرست مواد ۱ و ۲ قانون جامع حدنگار در جدول پوشش روز ۱۳۸
      // با EXPLICIT_RE عمومی استخراج نمی‌شود؛ مادهٔ دوم را صریحاً ثبت کن.
      if (day === 138) {
        const cadastreList = line.match(new RegExp('مواد\\\\s*(' + N + ')\\\\s*و\\\\s*(' + N + ')\\\\s*قانون جامع حدنگار'));
        if (cadastreList) addInterval('hadnegar', P.num(cadastreList[2]), P.num(cadastreList[2]),
          day, heading, 40, line.trim().slice(0, 160), true);
      }
    }
  }
  intervals.sort((a, b) => a.law.localeCompare(b.law) || a.from - b.from || a.day - b.day);
  return { schemaVersion: 1, pilotDays: P.PILOT_DAYS, intervals, precedents, advisories, days };
}

function indexSource(index) {
  return '/* reference-index.js — تولیدشده با tools/build-reference-index.js؛ دستی ویرایش نکنید.\n' +
    '   نمایهٔ مقصد ارجاع هر ۱۷۸ روز: بازه‌های ماده، آرای وحدت رویه و نظریه‌های مشورتی. */\n' +
    '(function (root) {\n  \'use strict\';\n  const index = ' +
    JSON.stringify(index).replace(/</g, '\\u003c') + ';\n' +
    '  root.__EK_REF_INDEX = index;\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = index;\n' +
    '})(typeof self !== \'undefined\' ? self : globalThis);\n';
}

function pilotCounts(index) {
  const out = {};
  for (const day of P.PILOT_DAYS) {
    const md = fs.readFileSync(path.join(root, 'content-src/days/day-' + String(day).padStart(3, '0') + '.md'), 'utf8');
    const { refs, counts } = P.analyzeMarkdown(md, day, index);
    out[day] = {
      counts,
      linkedExamples: refs.filter(r => r.status === 'linked').slice(0, 8)
        .map(r => ({ text: r.text, law: r.law || (r.target && r.target.law) || null, day: r.target.day, heading: r.target.heading })),
      choicesExamples: refs.filter(r => r.status === 'choices').slice(0, 5)
        .map(r => ({ text: r.text, reason: r.reason, choices: r.choices.map(c => ({ day: c.day, heading: c.heading, law: c.law || null })) })),
      unresolvedExamples: refs.filter(r => r.status === 'unresolved').slice(0, 8)
        .map(r => ({ text: r.text, law: r.law || null, reason: r.reason })),
    };
  }
  return out;
}

if (require.main === module) {
  const index = buildIndex();
  const content = indexSource(index);
  const file = path.join(root, 'src/reference-index.js');
  const check = process.argv.includes('--check');
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (current !== content) {
    if (check) { console.log('STALE src/reference-index.js'); process.exitCode = 1; }
    else { fs.writeFileSync(file, content); console.log('WROTE src/reference-index.js'); }
  } else if (check) console.log('reference index in sync');
  console.log('intervals=' + index.intervals.length +
    ' precedents=' + Object.keys(index.precedents).length +
    ' advisories=' + Object.keys(index.advisories).length +
    ' days=' + Object.keys(index.days).length +
    ' bytes=' + Buffer.byteLength(content));
  if (process.argv.includes('--counts')) console.log(JSON.stringify(pilotCounts(index), null, 2));
}

module.exports = { buildIndex, indexSource, pilotCounts };
