'use strict';
/* ساخت/بررسی نمایهٔ ارجاع از content-src/days/day-*.md
   اجرا: node tools/build-reference-index.js [--check] [--counts]
   نمایه هر ۱۷۸ روز را پوشش می‌دهد؛ نمایش لینک در نمونه فقط در روزهای نمونه است. */
const fs = require('node:fs');
const path = require('node:path');
const P = require('../src/references.js');

const root = path.join(__dirname, '..');
const COURSE_LAW = { civil: 'civil', acp: 'acp', comm: 'comm', pen: 'pen', cpp: 'cpp' };
const DAY_PRIMARY = { 66:'eslahi-tejarat',67:'eslahi-tejarat',68:'eslahi-tejarat',69:'eslahi-tejarat',72:'sodoor-chek',73:'sodoor-chek',74:'sodoor-chek',80:null,152:null,153:null };

function dayPrimaryLaw(day, title, md) {
  return P.defaultLawForDay(day);
}

const N = '[0-9۰-۹٠-٩]+';
const HEAD_ART_RE = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?(?:\\s*و\\s*(' + N + ')(?:\\s*و\\s*(' + N + '))?)?', 'g');
const EXPLICIT_RE = new RegExp('(?:بند\\s*' + N + '\\s+)?(?:تبصرهٔ?\\s*(?:' + N + ')?\\s*)?(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
const PREC_RE = new RegExp('رأی\\s+وحدت\\s+رویه(?:ٔ|ی)?\\s*(?:شمارهٔ?\\s*)?(' + N + ')', 'g');
const ADV_RE = new RegExp('نظریهٔ?\\s+(?:مشورتی\\s+)?(?:شمارهٔ?\\s*)?(' + N + '\\s*/\\s*' + N + '\\s*/\\s*' + N + ')', 'g');


/* همهٔ عضوهای «مواد ۱، ۲ و ۵ تا ۷»؛ عضو دوم فهرست مقصد جدا دارد. */
function articleMentions(text) {
  const out = [];
  const re = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?((?:\\s*[،,]\\s*' + N + '(?:\\s*(?:تا|-|–)\\s*' + N + ')?|\\s+و\\s*' + N + '(?:\\s*(?:تا|-|–)\\s*' + N + ')?)*)', 'g');
  let m;
  while ((m = re.exec(text))) {
    const from = P.num(m[1]), to = m[2] ? P.num(m[2]) : from;
    out.push({ from, to, index: m.index, length: m[0].length, text: m[0] });
    const tail = m[3] || '';
    const tre = new RegExp('(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
    let tm;
    while ((tm = tre.exec(tail))) {
      const f = P.num(tm[1]), t = tm[2] ? P.num(tm[2]) : f;
      if (f && t && t >= f && t - f <= 160) out.push({ from: f, to: t, index: m.index, length: m[0].length, text: m[0] });
    }
  }
  return out;
}
function lawForMention(text, mention, day, fallback) {
  let law = P.detectExplicitLaw(text, mention.index, mention.index + mention.length);
  const tail = text.slice(mention.index + mention.length, mention.index + mention.length + 70);
  if (!law && P.courseOfDay(day) === 'bar' && /^\s*آیین‌نامه/.test(tail)) law = 'bar-ayinname';
  if (!law && P.courseOfDay(day) === 'bar' && /^\s*لایحه/.test(tail)) law = 'bar-esteghlal';
  if (!law) {
    const segStart = Math.max(text.lastIndexOf('|', mention.index - 1), text.lastIndexOf('؛', mention.index - 1), text.lastIndexOf('.', mention.index - 1)) + 1;
    const segment = text.slice(segStart, mention.index);
    if (segment.length <= 190 && /(?:قانون|لایحه|آیین‌نامه)/.test(segment)) law = P.lastLawBefore(segment, segment.length);
  }
  if (!law) law = fallback;
  if (law === 'pen' && mention.from >= 498 && day >= 99 && day <= 110) law = 'tazirat';
  if (law && !P.lawPlausible(law, mention.from)) {
    const primary = P.defaultLawForDay(day);
    law = fallback && P.lawPlausible(fallback, mention.from) ? fallback
      : primary && P.lawPlausible(primary, mention.from) ? primary
      : (mention.from >= 498 && day >= 99 && day <= 110 ? 'tazirat' : null);
  }
  return law;
}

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
        if (lvl === 2 && /جدول پوشش|مبنا|دام|پرونده|تست|رویه|مقایسه|جمع‌بندی|تقابل|نکته طلایی|آزمون/.test(heading) && !P.detectLawIn(heading)) currentLaw = null;
        if (lvl > 1) {
          const hl = P.detectLawIn(heading);
          if (hl) currentLaw = hl;
          else if (P.courseOfDay(day) === 'bar' && /آیین‌نامه/.test(heading) && !/لایحه/.test(heading)) currentLaw = 'bar-ayinname';
          else if (P.courseOfDay(day) === 'bar' && /لایحه/.test(heading) && !/آیین‌نامه/.test(heading)) currentLaw = 'bar-esteghlal';
          else if (/آیین‌نامهٔ مادهٔ ۳/.test(heading)) currentLaw = 'elzam-ayinname-3';
          else if (/آیین‌نامهٔ مادهٔ ۱۰/.test(heading)) currentLaw = 'elzam-ayinname-10';
          else if (/آیین‌نامهٔ تبصرهٔ ۳/.test(heading)) currentLaw = 'elzam-ayinname-tab3';
          else if (/آیین‌نامهٔ تبصرهٔ ۱۰/.test(heading)) currentLaw = 'elzam-ayinname-tab10';
          else if (/آیین‌نامهٔ تبصرهٔ ۸/.test(heading)) currentLaw = 'elzam-ayinname-tab8';
        }
        if (lvl >= 2 && /(?:مواد|ماده)/.test(heading) && !P.detectLawIn(heading) && !/آیین‌نامه|لایحه/.test(heading) && primary && currentLaw && currentLaw !== primary) currentLaw = null;
        // بازه‌های سرتیتر: مقصد اصلی ماده‌ها؛ هر عضو فهرست جدا نمایه می‌شود.
        for (const mention of articleMentions(heading)) {
          const from = mention.from, to = mention.to;
          if (/سابق/.test(heading.slice(mention.index, mention.index + mention.length + 24))) continue;
          let parentLaw = null; for (let i = lvl - 2; i >= 1 && !parentLaw; i--) parentLaw = P.detectLawIn(trail[i] || '');
          let law = lawForMention(heading, mention, day, parentLaw || currentLaw || primary);
          if (law === 'pen' && from >= 498 && day >= 99 && day <= 110) law = 'tazirat';
          if (/آیین‌نامه/.test(heading) && !/آیین‌نامهٔ اجرایی لایحه|آیین‌نامه اجرایی لایحه|آیین‌نامهٔ اجرا|آیین‌نامه اجرا|آیین‌نامهٔ ماده|آیین‌نامهٔ تبصره|آیین‌نامهٔ ثبت|آیین‌نامهٔ قانون ثبت|آیین‌نامهٔ بند/.test(heading) && !['bar-ayinname','elzam-ayinname-3','elzam-ayinname-10','elzam-ayinname-tab3','elzam-ayinname-tab10','elzam-ayinname-tab8','sabt-ayinname','ejra-ayinname','sabt-ahval-ayinname','ejra-vahad-tolidi'].includes(law)) law = null;
          else if (/آیین‌نامهٔ اجرا|آیین‌نامه اجرا/.test(heading) && heading.indexOf('آیین‌نامه') < mention.index) law = 'ejra-ayinname';
          const hn = P.norm(heading).replace(/^(?:\d+[-.]\s*){0,2}/, '').replace(/^بخش\s*\d+\s*[:：]\s*/, '');
          const exact = !titleHeading && !reviewDay && (hn.startsWith('ماده ' + from) || hn.startsWith('مواد ' + from) ||
            /^بند \d+ ماده \d+/.test(hn)) && !/در برابر/.test(heading);
          let priority = titleHeading ? 30 : lvl === 2 ? 85 : 95;
          if (reviewDay || /جدول مرور|مرور سریع|مرور نیمه|مرور جامع/.test(heading)) priority = Math.min(priority, 40);
          if (/^(?:[0-9۰-۹]+[-.]\s*)?(?:رأی|نظریه)/.test(heading)) priority = Math.min(priority, 40);
          addInterval(law, from, to, day, heading, priority, heading, exact);
        }
        // سرتیتر منبع با شمار ماده: «قانون وکالت … ـ ۵۸ ماده»
        const countM = heading.match(new RegExp('(' + N + ')\\s*ماده(?![0-9۰-۹])'));
        const headingLaw = P.detectLawIn(heading);
        if (countM && headingLaw && lvl >= 3) {
          addInterval(headingLaw, 1, P.num(countM[1]), day, heading, 70, heading, false);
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
      // مقصدهای خوشه‌ای بولد و پوشش: در روزهای مدنی/آ.د.م سرتیتر ماده‌ای نیست،
      // اما برچسب بولد یا ردیف پوشش، محل تدریس بازه را صریح می‌گوید.
      {
        const bold = /شرح|ماده‌به‌ماده|قیدمحور|مواد کلیدی/.test(heading) ? line.match(/^(?:[-*]\s*)?\*\*([^*]{2,120})\*\*/) : null;
        const isCoverage = /جدول پوشش|پوشش روز|پوشش برنامه/.test(heading) && line.trim().startsWith('|');
        const isIntro = /^\*\*(?:محدوده|قانون مبنا|پایه|درس)|^محدوده/.test(line) && trail.length <= 2;
        if (bold || isCoverage || isIntro) {
          const label = bold ? bold[1].trim() : (line.split('|')[1] || heading).trim();
          const scan = bold ? bold[1] : line;
          if (!/مرز|فقط مرز|آموزش داده نمی‌شود|خارج از این روز|نیامده/.test(scan)) {
            for (const mention of articleMentions(scan)) {
              const namedLaw = /قانون|آیین‌نامه|لایحه/.test(scan);
              const law = lawForMention(scan, mention, day, namedLaw && bold ? null : currentLaw || primary);
              if (law && mention.to - mention.from <= 160) {
                addInterval(law === 'pen' && mention.from >= 498 && day >= 99 && day <= 110 ? 'tazirat' : law, mention.from, mention.to, day, heading, bold ? 82 : 65, label, !!bold && mention.from === mention.to && /^(?:ماده|مواد)/.test(label));
              }
            }
            if (isCoverage) {
              const cells = line.split('|').map(x => x.trim());
              const rangeCell = cells.find(c => new RegExp('^' + N + '\\s*(?:تا|-|–)\\s*' + N).test(c) || new RegExp('^[0-9۰-۹،,\\s]+$').test(c));
              if (rangeCell && !/مرز/.test(line)) {
                const law = P.detectLawIn(line) || primary;
                let bm; const bre = new RegExp('(' + N + ')\\s*(?:تا|-|–)\\s*(' + N + ')', 'g');
                while ((bm = bre.exec(rangeCell))) addInterval(law, P.num(bm[1]), P.num(bm[2]), day, heading, 65, label);
                if (!bre.lastIndex && /^[0-9۰-۹،,\s]+$/.test(rangeCell)) {
                  rangeCell.split(/[،,]/).map(x => P.num(x)).filter(Boolean).forEach(a => addInterval(law, a, a, day, heading, 65, label));
                }
              }
            }
          }
        }
      }
      // لنگر بدنه: «ماده ۱:» زیر بخش قانون شناخته‌شده
      {
        const anchor = line.match(/^(?:[-*]\s*)?(?:\*\*)?(?:مواد|مادهٔ?|ماده)\s*([0-9۰-۹]+)(?:\s*(?:تا|-|–)\s*([0-9۰-۹]+))?\s*[:：]/);
        if (anchor && /شرح|ماده‌به‌ماده|قیدمحور|مواد کلیدی|بخش/.test(heading)) {
          const from = P.num(anchor[1]), to = anchor[2] ? P.num(anchor[2]) : from;
          const law = currentLaw || primary;
          if (law && P.lawPlausible(law, from)) addInterval(law, from, to, day, heading, 82, line.trim().slice(0, 120), from === to);
        }
      }
      const inProcedure = /رویه|نظریه|وحدت/.test(heading) && !/آرایی که به روزهای بعد|تضادها|دام‌ها|پاسخ پرونده|مبنا از صفر/.test(heading.trim());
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
  addInterval('malekiyat-sanati', 1, 150, 63, 'بخش ۸ — مالکیت صنعتی: قانون حمایت از مالکیت صنعتی ۱۴۰۳', 88, 'بخش ۸ — مالکیت صنعتی', true);
  addInterval('sabt', 1, 8, 138, '۳. شرح ماده‌به‌ماده', 90, '۳. شرح ماده‌به‌ماده', true);
  addInterval('kahesh', 1, 15, 90, '۳. مواد قانون کاهش مجازات حبس تعزیری، یک به یک [تأییدشده از متن استخراج‌شده]', 95, '۳. مواد قانون کاهش', true);
  addInterval('civil', 1309, 1309, 34, 'شرح قیدمحور مواد', 90, 'شهادت و مواد برداشته‌شده از قانون مدنی', true);
  addInterval('civil', 1312, 1320, 34, 'شرح قیدمحور مواد', 90, 'شهادت و مواد برداشته‌شده از قانون مدنی', true);
  addInterval('pen', 146, 148, 85, 'فصل دوم، موانع مسؤولیت کیفری', 90, 'فصل دوم، موانع مسؤولیت کیفری', true);
  addInterval('pen', 128, 130, 86, 'فصل سوم، معاونت', 90, 'فصل سوم، معاونت', true);
  addInterval('pen', 262, 266, 91, '۸. جنایات علیه تمامیت جسمانی', 85, 'جنایات علیه تمامیت جسمانی', false);
  addInterval('atfal', 4, 27, 85, 'فصل دوم و سوم، تشکیلات و جرایم', 92, 'فصل دوم و سوم، تشکیلات و جرایم', true);
  addInterval('malekiyat-sanati', 1, 73, 63, 'الف — اختراع', 90, 'الف — اختراع', true);
  addInterval('malekiyat-sanati', 82, 94, 63, 'ب — طرح صنعتی', 90, 'ب — طرح صنعتی', true);
  addInterval('malekiyat-sanati', 95, 121, 63, 'ج — علائم تجاری', 90, 'ج — علائم تجاری', true);
  addInterval('malekiyat-sanati', 122, 128, 63, 'بخش ۸ — مالکیت صنعتی: قانون حمایت از مالکیت صنعتی ۱۴۰۳', 85, 'اسرار تجاری', false);
  addInterval('malekiyat-sanati', 131, 150, 63, 'بخش ۸ — مالکیت صنعتی: قانون حمایت از مالکیت صنعتی ۱۴۰۳', 85, 'جرایم و مقررات عمومی', false);
  addInterval('sabt-ahval-ayinname', 12, 17, 160, 'گواهی انحصار وراثت: رژیم جاری ثبت احوال، پیش از خواندن مواد ۳۶۰ تا ۳۷۴', 92, 'گواهی انحصار وراثت: رژیم جاری ثبت احوال', true);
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
