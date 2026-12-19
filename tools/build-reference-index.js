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
  if (course === 'reg') {
    if (day >= 154 && day <= 160) return 'hesbi';
    if (day === 143 || day === 144) return 'dafatir';
    if (day >= 145 && day <= 147) return 'ejra-ayinname';
    if (day === 148) return 'afraz';
    if (day === 149) return 'taeen-taklif';
    if (day === 150 || day === 151) return 'elzam-sabt';
    if (day === 152 || day === 153 || day === 161 || day === 162) return null;
    return 'sabt';
  }
  if (course === 'bar' && day >= 166 && day <= 173) return 'bar-ayinname';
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
  const seenInterval = new Map();
  const seenSecondary = new Set();
  const addInterval = (law, from, to, day, heading, priority, anchor, exact) => {
    if (!law || !from || !to || to < from || to - from > 400) return;
    const key = [law, from, to, day, P.norm(heading)].join('|');
    const generic = /جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|جدول مرور|مرور سریع|نقشه راه/.test(heading);
    const prio = generic ? Math.min(priority, 30) : priority;
    if (seenInterval.has(key)) {
      const prev = seenInterval.get(key);
      if (prio > prev.priority) { prev.priority = prio; if (exact && !generic) prev.exact = true; }
      return;
    }
    const rec = { law, from, to, day, heading, priority: prio, anchor: anchor || heading, ...(exact && !generic ? { exact: true } : {}) };
    seenInterval.set(key, rec);
    intervals.push(rec);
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
    let trail = []; let currentLaw = null; let seenH2 = false; const reviewDay = /مرور\s+(?:نیمه|جامع|مواد)|مرور جامع/.test(h1);
    let inFence = false;

    for (const line of lines) {
      if (/^```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        const lvl = hm[1].length;
        const heading = hm[2].trim();
        const titleHeading = lvl === 1 || (lvl >= 3 && !seenH2);
        if (lvl === 2) seenH2 = true;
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
          if (law === 'pen' && from >= 498) law = 'tazirat';
          // سرتیتر آیین‌نامه‌ای بدون نام قانون، قانون اصلی روز نیست.
          if (!lawNear && /آیین‌نامه/.test(heading) && !/قانون ثبت|لایحهٔ استقلال|لایحه استقلال/.test(heading)) law = null;
          if (/آیین‌نامه/.test(heading) && !/آیین‌نامهٔ اجرایی لایحه|آیین‌نامه اجرایی لایحه|آیین‌نامهٔ اجرا|آیین‌نامه اجرا/.test(heading)) law = null;
          else if (/آیین‌نامهٔ اجرا|آیین‌نامه اجرا/.test(heading) && heading.indexOf('آیین‌نامه') < m.index) law = 'ejra-ayinname';
          const hn = P.norm(heading).replace(/^(?:\d+[-.]\s*){0,2}/, '').replace(/^بخش\s*\d+\s*[:：]\s*/, '');
          const exact = !titleHeading && !reviewDay && !m[3] && (hn.startsWith('ماده ' + from) || hn.startsWith('مواد ' + from) ||
            /^بند \d+ ماده \d+/.test(hn)) && !/در برابر/.test(heading);
          let priority = titleHeading ? 30 : lvl === 2 ? 85 : 95;
          if (reviewDay || /جدول مرور|مرور سریع|مرور نیمه|مرور جامع/.test(heading)) priority = Math.min(priority, 40);
          if (/^(?:[0-9۰-۹]+[-.]\s*)?(?:رأی|نظریه)/.test(heading)) priority = Math.min(priority, 40);
          addInterval(law, from, to, day, heading, priority, heading, exact);
          // فهرست «مواد ۴۸، ۸۳، ۸۵ و ۸۶» در سرتیتر/عنوان: هر شماره جدا هم مقصد دارد.
          if (!m[2] && (m[3] || m[4])) {
            [m[3], m[4]].filter(Boolean).forEach(x => addInterval(law, P.num(x), P.num(x), day, heading, titleHeading ? 30 : reviewDay ? 40 : 90, heading));
          }
        }
        // بازهٔ دوم سرتیتر بدون تکرار «مواد»: «مواد ۲۱۱ تا ۲۱۳ و ۱۲۰۷ تا ۱۲۱۰»
        const bareRe = new RegExp('و\\s*(' + N + ')\\s*(?:تا|-|–)\\s*(' + N + ')', 'g');
        let bm; while ((bm = bareRe.exec(heading))) {
          const law = P.detectExplicitLaw(heading, bm.index, bm.index + bm[0].length) || currentLaw || primary;
          addInterval(law, P.num(bm[1]), P.num(bm[2]), day, heading, titleHeading ? 30 : reviewDay ? 40 : lvl === 2 ? 85 : 95, heading, !titleHeading && !reviewDay);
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
      const inProcedure = /رویه|نظریه|وحدت/.test(heading) && !/آرای وحدت رویه$|آرایی که به روزهای بعد|تضادها|دام‌ها|پاسخ پرونده|مبنا از صفر/.test(heading.trim());
      let pm; PREC_RE.lastIndex = 0;
      while ((pm = PREC_RE.exec(line))) {
        addNamed(precedents, P.num(pm[1]), day, heading, inProcedure ? 90 : 40, line.trim().slice(0, 160));
      }
      if (inProcedure) {
        const gre = new RegExp('رأی\\s+(?:شمارهٔ?\\s*)?(' + N + ')', 'g');
        let gm; while ((gm = gre.exec(line))) {
          addNamed(precedents, P.num(gm[1]), day, heading, /آرایی که به روزهای بعد|آرای وحدت رویه$/.test(heading.trim()) ? 30 : 85, line.trim().slice(0, 160));
        }
      }
      let am; ADV_RE.lastIndex = 0;
      while ((am = ADV_RE.exec(line))) {
        addNamed(advisories, P.toEn(am[1]).replace(/\s+/g, ''), day, heading, inProcedure ? 90 : 40, line.trim().slice(0, 160));
      }
      if (/نظریه/.test(heading)) {
        const bareAdv = new RegExp('شمارهٔ?\\s*(' + N + '\\s*/\\s*' + N + '\\s*/\\s*' + N + ')', 'g');
        let bam; while ((bam = bareAdv.exec(line))) addNamed(advisories, P.toEn(bam[1]).replace(/\s+/g, ''), day, heading, 95, line.trim().slice(0, 160));
      }
      // ارجاع صریح به قانون دیگر: مقصد فرعی، تا مثلاً مادهٔ ۱۲ شوراها و مادهٔ ۴ حمایت خانواده
      // در روز صلاحیت پیدا شوند، حتی اگر سرتیتر مستقلی ندارند.
      let em; EXPLICIT_RE.lastIndex = 0;
      while ((em = EXPLICIT_RE.exec(line))) {
        const law = P.detectExplicitLaw(line, em.index, em.index + em[0].length);
        if (!law || law === primary || ['barname-sheshom','tashil','taeen-taklif','afraz','bazresi'].includes(law) || /شرح ماده‌به‌ماده|جدول پوشش|پاسخ پرونده|دام‌های|شرح قیدمحور|رویه و نظریات|مبنا از صفر|جدول مرور/.test(heading)) continue;
        const from = P.num(em[1]);
        const to = em[2] ? P.num(em[2]) : from;
        const skey = law + '|' + from + '|' + to + '|' + day;
        if (seenSecondary.has(skey)) continue;
        seenSecondary.add(skey);
        addInterval(law, from, to, day, heading, 40, line.trim().slice(0, 160));
      }
      // مادهٔ ۲ قانون جامع حدنگار در بخش اختصاصی ۳-۸ روز ۱۳۸ تدریس شده است.
      if (day === 138 && /قانون جامع حدنگار/.test(line) && /سازمان ثبت.*مادهٔ?\s*۲/.test(line)) {
        addInterval('hadnegar', 2, 2, day, '۳-۸. حدنگار (کاداستر)', 95, '۳-۸. حدنگار (کاداستر)', true);
      }
    }
  }
  // مقصدهای صریحی که سرتیترشان بازه را نام نمی‌برد یا قانونشان با قانون اصلی روز یکی نیست.
  addInterval('kahesh', 1, 14, 82, 'قانون کاهش مجازات حبس تعزیری ۱۳۹۹، مصوب ۱۳۹۹/۲/۲۳ [تأییدشده از متن فایل]', 90, 'قانون کاهش مجازات حبس تعزیری ۱۳۹۹', true);
  addInterval('pen', 88, 94, 85, 'فصل دهم، مجازات‌ها و اقدامات تأمینی و تربیتی اطفال و نوجوانان', 95, 'فصل دهم، مجازات‌ها و اقدامات تأمینی و تربیتی اطفال و نوجوانان', true);
  addInterval('pen', 122, 124, 86, 'فصل اول: شروع به جرم', 95, 'فصل اول: شروع به جرم', true);
  addInterval('tazirat', 608, 611, 105, '۳. فصل ۱۵ و ۱۶؛ مواد ۶۰۸ تا ۶۱۱ [تأییدشده از متن استخراج‌شده]', 95, '۳. فصل ۱۵ و ۱۶؛ مواد ۶۰۸ تا ۶۱۱', true);
  addInterval('tazirat', 612, 624, 106, '۴. فصل ۱۷، بخش اول؛ مواد ۶۱۲ تا ۶۲۴ [تأییدشده از متن استخراج‌شده]', 95, '۴. فصل ۱۷، بخش اول؛ مواد ۶۱۲ تا ۶۲۴', true);
  addInterval('tazirat', 659, 667, 102, '۴. فصل ۲۱؛ مواد ۶۵۹ تا ۶۶۷ [تأییدشده از متن استخراج‌شده]', 95, '۴. فصل ۲۱؛ مواد ۶۵۹ تا ۶۶۷', true);
  addInterval('tazirat', 675, 689, 102, '۶. فصل ۲۵؛ آتش زدن، تخریب، اتلاف؛ مواد ۶۷۵ تا ۶۸۹ [تأییدشده از متن استخراج‌شده]', 95, '۶. فصل ۲۵؛ آتش زدن، تخریب، اتلاف؛ مواد ۶۷۵ تا ۶۸۹', true);
  addInterval('tazirat', 697, 700, 105, '۷. فصل ۲۷؛ افترا، نشر اکاذیب، لاپوشانی اتهام، هجو؛ مواد ۶۹۷ تا ۷۰۰ [تأییدشده از متن استخراج‌شده]', 95, '۷. فصل ۲۷؛ افترا، نشر اکاذیب، لاپوشانی اتهام، هجو؛ مواد ۶۹۷ تا ۷۰۰', true);
  addInterval('tashdid', 1, 1, 101, '۳. قانون ۱۳۶۷ ماده ۱؛ کلاهبرداری [تأییدشده از متن استخراج‌شده]', 95, '۳. قانون ۱۳۶۷ ماده ۱؛ کلاهبرداری', true);
  addInterval('tashdid', 2, 2, 101, '۴. قانون ۱۳۶۷ ماده ۲؛ خرید و فروش امتیاز و تحصیل نامشروع', 95, '۴. قانون ۱۳۶۷ ماده ۲؛ خرید و فروش امتیاز و تحصیل نامشروع', true);
  addInterval('tashdid', 4, 4, 101, '۵. قانون ۱۳۶۷ مواد ۴، ۷ و ۸ [تأییدشده از متن استخراج‌شده]', 95, '۵. قانون ۱۳۶۷ مواد ۴، ۷ و ۸', true);
  addInterval('tashdid', 7, 8, 101, '۵. قانون ۱۳۶۷ مواد ۴، ۷ و ۸ [تأییدشده از متن استخراج‌شده]', 95, '۵. قانون ۱۳۶۷ مواد ۴، ۷ و ۸', true);
  addInterval('shora', 12, 12, 36, 'دادگاه صلح — نصاب و قیدها', 95, 'دادگاه صلح — نصاب و قیدها', true);
  addInterval('malekiyat-sanati', 117, 117, 62, 'بخش ۸: اسم تجارتی — ماده ۵۷۶ تا ۵۸۲', 95, 'بخش ۸: اسم تجارتی', true);
  addInterval('hadnegar', 1, 2, 138, '۳-۸. حدنگار (کاداستر)', 95, '۳-۸. حدنگار (کاداستر)', true);
  addInterval('elzam-sabt', 1, 1, 150, '۳-۵. تبصرهٔ ۴ مادهٔ ۱ ـ سند حدنگار پس از لازم‌الاجرا شدن قانون', 100, '۳-۵. تبصرهٔ ۴ مادهٔ ۱', true);
  addInterval('elzam-sabt', 1, 10, 161, '۲-۷. قانون الزام به ثبت رسمی معاملات', 90, '۲-۷. قانون الزام به ثبت رسمی معاملات', true);
  addInterval('cpp', 22, 44, 113, '۳. جدول ماده‌ها و نکات کلیدی', 90, '۳. جدول ماده‌ها و نکات کلیدی', true);
  addInterval('civil', 257, 263, 21, 'شرح قیدمحور مواد', 90, 'شرح قیدمحور مواد', true);
  addInterval('tazirat', 570, 587, 107, '۴. فصل ۱۰؛ تقصیرات مقامات و مأموران دولتی؛ مواد ۵۷۰ تا ۵۸۷ [تأییدشده از متن استخراج‌شده]', 95, '۴. فصل ۱۰؛ تقصیرات مقامات و مأموران دولتی؛ مواد ۵۷۰ تا ۵۸۷', true);
  addInterval('sabt', 25, 25, 142, '۳. شرح ماده‌به‌ماده', 105, '۳. شرح ماده‌به‌ماده', true);
  addInterval('civil', 1281, 1281, 62, 'سندیت دفاتر — مقایسه با مدنی', 95, 'سندیت دفاتر — مقایسه با مدنی', true);
  addInterval('civil', 1297, 1298, 62, 'سندیت دفاتر — مقایسه با مدنی', 95, 'سندیت دفاتر — مقایسه با مدنی', true);
  addInterval('family', 1, 1, 36, 'مادهٔ ۱۰ — اصل صلاحیت نخستین', 90, 'مادهٔ ۱۰ — اصل صلاحیت نخستین', true);
  addInterval('family', 4, 4, 36, 'مادهٔ ۱۰ — اصل صلاحیت نخستین', 95, 'مادهٔ ۱۰ — اصل صلاحیت نخستین', true);
  addInterval('family', 29, 29, 7, 'مادهٔ ۲۹ حمایت خانواده و بند ب تبصرهٔ ۶؛ ترتیب بررسی و نحله', 95, 'مادهٔ ۲۹ حمایت خانواده', true);
  [4, 14, 36, 41].forEach(a => addInterval('shora', a, a, 36, 'دادگاه صلح — نصاب و قیدها', 90, 'دادگاه صلح — نصاب و قیدها', true));
  [13, 52, 59].forEach(a => addInterval('isar', a, a, 163, '۳-۳. قانون کیفیت اخذ پروانهٔ وکالت دادگستری مصوب ۱۷ فروردین ۱۳۷۶ ـ ۷ ماده', 95, '۳-۳. قانون کیفیت', true));
  addInterval('cpp', 15, 15, 111, '۳. جدول ماده‌ها و نکات کلیدی', 95, '۳. جدول ماده‌ها و نکات کلیدی', true);
  addInterval('cpp', 21, 21, 111, '۳. جدول ماده‌ها و نکات کلیدی', 95, '۳. جدول ماده‌ها و نکات کلیدی', true);
  addInterval('pen', 19, 19, 87, '۳.۱ ماده ۱۹ – درجه‌بندی تعزیرات [تأییدشده از متن استخراج‌شده]', 100, '۳.۱ ماده ۱۹', true);
  addInterval('cpp', 1, 22, 111, '۳. جدول ماده‌ها و نکات کلیدی', 90, '۳. جدول ماده‌ها و نکات کلیدی', true);
  addInterval('hesbi', 48, 48, 1, 'مواد ۱۲۱۸ تا ۱۲۳۵؛ نصب قیم و حدود سمت', 90, 'مواد ۱۲۱۸ تا ۱۲۳۵', true);
  addInterval('acp', 10, 25, 36, 'شرح قیدمحور مواد', 90, 'شرح قیدمحور مواد', true);
  addInterval('sabt', 1, 8, 138, '۳. شرح ماده‌به‌ماده', 90, '۳. شرح ماده‌به‌ماده', true);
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
