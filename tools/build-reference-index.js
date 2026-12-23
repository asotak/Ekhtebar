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
  const beforeMention = text.slice(Math.max(0, mention.index - 90), mention.index);
  const localMention = text.slice(Math.max(0, mention.index - 70), mention.index + mention.length + 70);
  if ([147, 148].includes(mention.from) && /اصلاحی قانون ثبت|مواد ۱۴۷ و ۱۴۸|پرونده‌های ماده.{0,12}سابق|ماده.{0,10}سابق/.test(localMention)) return 'sabt';
  // مادهٔ قانون مادر در عنوان آیین‌نامه، مادهٔ خود آیین‌نامه نیست.
  if (/آیین‌نامهٔ?\s*$/.test(beforeMention) && [3, 7, 10].includes(mention.from) && P.courseOfDay(day) === 'reg') return 'elzam-sabt';
  if (/آیین‌نامهٔ?\s+(?:مادهٔ?\s*۱۰|تبصرهٔ?\s*(?:۳|۸|۱۰))\s*$/.test(beforeMention) && mention.from === 10) return 'elzam-sabt';
  if (/تبصرهٔ?\s*۴\s*$/.test(beforeMention) && mention.from === 34 && /قانون ثبت/.test(text.slice(mention.index, mention.index + 80))) return 'sabt';
  if (/آیین‌نامهٔ?\s+بند\s*۲\s+تبصرهٔ?\s*۴\s+مادهٔ?\s*۳۴/.test(text) && mention.from >= 1 && mention.to <= 20 && !/مادهٔ?\s*۳۴/.test(mention.text)) return 'ejra-vahad-tolidi';
  if (/رژیم خاص واحد تولیدی|مزایدهٔ خاص واحد تولیدی/.test(text) && mention.from >= 1 && mention.to <= 20) return 'ejra-vahad-tolidi';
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
    if (/افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی/.test(heading || '')) return;
    if (!law || !from || !to || to < from || to - from > 400) return;
    if (law === 'hesbi' && (from > 378 || day < 138)) return;
    if (day === 134 && /مرحله/.test(heading)) return;
    if (day === 125 && law === 'cpp' && from === 305) return;
    if (day === 112 && law === 'cpp' && from === 15 && to === 20) return;
    if (day === 170 && law === 'bar-vokala' && from <= 39 && to >= 39) return;
    if (day === 63 && law === 'comm' && from === 143) return;
    if (law === 'comm' && /ماده ۵۸: ترتیب پرداخت/.test(heading)) return;
    const headingExact = P.norm(heading).replace(/^(?:\d+(?:-\d+)?[-.]\s*){0,2}/, '').match(/^ماده (\d+)(?:\s|—|-)/);
    if (headingExact && from === to && from !== +headingExact[1] && priority === 82 && /^(?:[-*]\s*)?(?:\*\*)?(?:ماده|مواد)/.test(anchor || '')) return;
    if (law === 'ejra-ayinname' && /آیین‌نامهٔ بند ۲ تبصرهٔ ۴ مادهٔ ۳۴/.test(heading) && from >= 1 && to <= 20) return;
    const key = [law, from, to, day, P.norm(heading)].join('|');
    const generic = /جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|جدول مرور|مرور سریع|نقشه راه/.test(heading);
    const prio = generic ? Math.min(priority, 30) : priority;
    if (seenInterval.has(key)) {
      const prev = seenInterval.get(key);
      if (prio > prev.priority) { prev.priority = prio; if (exact && !generic) prev.exact = true; }
      return;
    }
    const headingRange = P.norm(heading).match(/(?:مواد|ماده) (\d+) تا (\d+)/);
    if (headingRange && from === +headingRange[1] && to > +headingRange[2] && prio >= 85) to = +headingRange[2];
    if (law === 'comm' && headingRange && from < +headingRange[1] && to <= +headingRange[2] && prio >= 80 && /شرکت مختلط/.test(heading)) return;
    if (law === 'sodoor-chek' && from === 19 && /گذشت/.test(heading)) return;
    if (law === 'family' && from < 10 && to >= 10 && /ماده ۱۰/.test(P.norm(heading))) return;
    const rec = { law, from, to, day, heading, priority: prio, anchor: anchor || heading, ...(exact && !generic ? { exact: true } : {}) };
    seenInterval.set(key, rec);
    intervals.push(rec);
  };
  const addNamed = (table, key, day, heading, priority, anchor) => {
    if (/افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی/.test(heading || '')) return;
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
    let trail = []; let currentLaw = null; let seenH2 = false; let inAuthor = false; let authorLevel = 0; const reviewDay = /مرور\s+(?:نیمه|جامع|مواد)|مرور جامع/.test(h1);
    let inFence = false;

    for (const line of lines) {
      if (/^```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (line.includes('<!-- /author-path -->')) { inAuthor = false; authorLevel = 0; trail = [trail[0]]; currentLaw = null; seenH2 = false; continue; }
      if (hm && /افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی و نخ روایی/.test(hm[2])) { inAuthor = true; authorLevel = hm[1].length; }
      else if (inAuthor && hm && hm[1].length <= authorLevel) { inAuthor = false; authorLevel = 0; }
      if (inAuthor) continue;
      if (hm) {
        const lvl = hm[1].length;
        const heading = hm[2].trim();
        const titleHeading = lvl === 1 || (lvl >= 3 && !seenH2);
        if (lvl === 2) seenH2 = true;
        trail = trail.slice(0, lvl - 1); trail[lvl - 1] = heading;
        if (lvl === 1) currentLaw = null;
        // مادهٔ ۱۷ قانون تعیین تکلیف، پس از بخش تاریخی مادهٔ ۱۴۷، دوباره به قانون جاری روز برمی‌گردد.
        if (day === 149 && lvl === 3 && /مادهٔ ۱۷ ـ هزینه‌های صدور سند/.test(heading)) currentLaw = primary;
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
        if (lvl === 2 && /(?:مواد|ماده)/.test(heading) && !P.detectLawIn(heading) && !/آیین‌نامه|لایحه/.test(heading) && primary && currentLaw && currentLaw !== primary && !['mokhadder','poolshooyi','ghachagh','bazar','sodoor-chek','davari','tejarat-electronic','masraf','tasfiye','mahkumiyat'].includes(currentLaw)) currentLaw = null;
        // بازه‌های سرتیتر: مقصد اصلی ماده‌ها؛ هر عضو فهرست جدا نمایه می‌شود.
        for (const mention of articleMentions(heading)) {
          const from = mention.from, to = mention.to;
          if (/سبد کانون و انضباط اداری/.test(heading) && to > from) continue;
          if (/سابق/.test(heading.slice(mention.index, mention.index + mention.length + 24))) continue;
          let parentLaw = null; for (let i = lvl - 2; i >= 1 && !parentLaw; i--) parentLaw = P.detectLawIn(trail[i] || '');
          let law = lawForMention(heading, mention, day, parentLaw || currentLaw || primary);
          const sectionTrail = trail.slice(1).join(' ');
          // قانون مادر در روز ۶۹ از بخش بازار اوراق بهادار به بخش مستقل انحلال شرکت نشت نکند.
          if (day === 69 && /انحلال شرکت سهامی/.test(sectionTrail) && [5, 141].includes(from)) law = 'eslahi-tejarat';
          // در روز ۷۲، بخش ۳ قانون تجارت است؛ بخش‌های بعدی دربارهٔ قانون صدور چک‌اند.
          // ارجاع ۳۱۵ در بخش مقایسه همچنان قانون تجارت می‌ماند.
          if (day === 72 && /چک|صادرکننده|دارنده/.test(sectionTrail) && !/قانون تجارت/.test(sectionTrail) &&
              [2, 3, 5, 7, 11, 12].includes(from)) law = 'sodoor-chek';
          if (day === 148 && /آیین‌نامه/.test(heading)) law = 'afraz-ayinname';
          if (day === 149 && from === 16 && /مادهٔ ۱۶/.test(heading)) law = 'taeen-taklif';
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
        // سرتیتر بندمحور بدون نام ماده، مادهٔ سرتیتر والد را به ارث می‌برد.
        if (/^(?:[0-9۰-۹]+[-.]\s*)?بندهای?\s*[0-9۰-۹]/.test(heading) && !/(?:ماده|مواد)\s*[0-9۰-۹]/.test(heading)) {
          let parentArticle = null; let parentLaw2 = null;
          for (let i = lvl - 2; i >= 1 && !parentArticle; i--) {
            const pm2 = (trail[i] || '').match(/(?:مادهٔ?|ماده)\s*([0-9۰-۹]+)/);
            if (pm2) { parentArticle = P.num(pm2[1]); parentLaw2 = P.detectLawIn(trail[i] || ''); }
          }
          if (!parentArticle && primary) {
            // بخش شرح یک ماده با چند زیرسرتیتر بندمحور پیاپی: ماده از نزدیک‌ترین سرتیتر ماده‌دار همان سطح گرفته می‌شود.
            parentArticle = buildIndex._lastClauseArticle || null;
          }
          if (parentArticle) addInterval(parentLaw2 || currentLaw || primary, parentArticle, parentArticle, day, heading, lvl === 2 ? 85 : 95, heading, true);
        }
        const clauseParentM = heading.match(/(?:مادهٔ?|ماده)\s*([0-9۰-۹]+)[، ]+بندهای?/);
        if (clauseParentM) buildIndex._lastClauseArticle = P.num(clauseParentM[1]);
        // سرتیتر منبع با شمار ماده: «قانون وکالت … ـ ۵۸ ماده»
        const countM = heading.match(new RegExp('(' + N + ')\\s*ماده(?![0-9۰-۹])'));
        const headingLaw = P.detectLawIn(heading);
        if (countM && headingLaw && lvl >= 3) {
          addInterval(headingLaw, 1, P.num(countM[1]), day, heading, 70, heading, false);
        }
        let pm; PREC_RE.lastIndex = 0;
        while ((pm = PREC_RE.exec(heading))) addNamed(precedents, P.num(pm[1]), day, heading, 100, heading);
        const gm = heading.match(new RegExp('رأی\\s+(?:شمارهٔ?\\s*)?(' + N + ')'));
        if (gm) addNamed(precedents, P.num(gm[1]), day, heading, 100, heading);
        let am; ADV_RE.lastIndex = 0;
        while ((am = ADV_RE.exec(heading))) addNamed(advisories, P.toEn(am[1]).replace(/\s+/g, ''), day, heading, 100, heading);
        continue;
      }
      if (!line.trim() || P.isExcludedSection(trail)) continue;
      if (/\[(?:افزودهٔ آموزشی|پل آموزشی)\]|\[اصلاح حقوقی\]/.test(line)) continue;
      const heading = trail.filter(Boolean).pop() || h1;
      // مقصدهای خوشه‌ای بولد و پوشش: در روزهای مدنی/آ.د.م سرتیتر ماده‌ای نیست،
      // اما برچسب بولد یا ردیف پوشش، محل تدریس بازه را صریح می‌گوید.
      {
        const bold = !/جدول پوشش|دام|تست|پرونده|فلش|شفاهی/.test(heading) ? line.match(/^(?:[-*]\s*)?\*\*([^*]{2,120})\*\*/) : null;
        const isCoverage = /جدول پوشش|پوشش روز|پوشش برنامه/.test(heading) && line.trim().startsWith('|');
        const isIntro = /^\*\*(?:محدوده|قانون مبنا|پایه|درس)|^محدوده/.test(line) && trail.length <= 2;
        if (bold || isCoverage || isIntro) {
          const label = bold ? bold[1].trim() : (line.split('|')[1] || heading).trim();
          const scan = bold ? bold[1] : line;
          if (!/مرز|فقط مرز|آموزش داده نمی‌شود|خارج از این روز|نیامده/.test(scan)) {
            for (const mention of articleMentions(scan)) {
              if (bold && /^[0-9۰-۹]+\s+و\s+(?:ماده|مواد)/.test(label)) continue;
              const namedLaw = /قانون|آیین‌نامه|لایحه/.test(scan);
              let law = lawForMention(scan, mention, day, namedLaw && bold ? null : currentLaw || primary);
              const sectionTrail = trail.slice(1).join(' ');
              if (day === 69 && /انحلال شرکت سهامی/.test(sectionTrail) && [5, 141].includes(mention.from)) law = 'eslahi-tejarat';
              if (day === 72 && /چک|صادرکننده|دارنده/.test(sectionTrail) && !/قانون تجارت/.test(sectionTrail) &&
                  [2, 3, 5, 7, 11, 12].includes(mention.from)) law = 'sodoor-chek';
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
        const headingExactArticle = P.norm(heading).match(/(?:^|\s)ماده (\d+)(?:\s|—|-)/);
        if (anchor && /شرح|ماده‌به‌ماده|قیدمحور|مواد کلیدی|بخش/.test(heading) && !(headingExactArticle && P.num(anchor[1]) !== +headingExactArticle[1] && !/مواد/.test(heading))) {
          const from = P.num(anchor[1]), to = anchor[2] ? P.num(anchor[2]) : from;
          const law = currentLaw || primary;
          if (law && P.lawPlausible(law, from)) addInterval(law, from, to, day, heading, 82, line.trim().slice(0, 120), from === to);
        }
      }
      const inProcedure = /رویه|نظریه|وحدت/.test(heading) && !/آرایی که به روزهای بعد|تضادها|دام‌ها|پاسخ پرونده|مبنا از صفر/.test(heading.trim());
      let pm; PREC_RE.lastIndex = 0;
      while ((pm = PREC_RE.exec(line))) {
        addNamed(precedents, P.num(pm[1]), day, heading, inProcedure ? 90 : (/^\*\*/.test(line.trim()) ? 85 : 40), line.trim().slice(0, 160));
      }
      if (inProcedure) {
        const gre = new RegExp('رأی\\s+(?:شمارهٔ?\\s*)?(' + N + ')', 'g');
        let gm; while ((gm = gre.exec(line))) {
          addNamed(precedents, P.num(gm[1]), day, heading, /آرایی که به روزهای بعد|آرای وحدت رویه$/.test(heading.trim()) ? 30 : 85, line.trim().slice(0, 160));
        }
      }
      if (/^\*\*/.test(line.trim()) && /آرای|رأی/.test(line)) {
        const bre2 = new RegExp('(?:آرای|رأی)\\s+(?:وحدت رویهٔ?\\s*)?(' + N + ')(?:\\s*و\\s*(' + N + '))?', 'g');
        let bm2; while ((bm2 = bre2.exec(line))) {
          addNamed(precedents, P.num(bm2[1]), day, heading, 85, line.trim().slice(0, 160));
          if (bm2[2]) addNamed(precedents, P.num(bm2[2]), day, heading, 85, line.trim().slice(0, 160));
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
        let law = P.detectExplicitLaw(line, em.index, em.index + em[0].length);
        if (day === 149 && [147, 148].includes(P.num(em[1])) && /اصلاحی قانون ثبت|پرونده‌های ماده.{0,12}سابق/.test(line)) law = 'sabt';
        if (!law || law === primary || ['barname-sheshom','tashil','taeen-taklif','afraz','bazresi'].includes(law) || /شرح ماده‌به‌ماده|جدول پوشش|پاسخ پرونده|دام‌های|شرح قیدمحور|رویه و نظریات|مبنا از صفر|جدول مرور/.test(heading)) continue;
        const from = P.num(em[1]);
        const to = em[2] ? P.num(em[2]) : from;
        const skey = law + '|' + from + '|' + to + '|' + day;
        if (seenSecondary.has(skey)) continue;
        seenSecondary.add(skey);
        addInterval(law, from, to, day, heading, /شرح|بخش|ماده‌به‌ماده|قیدمحور|جدول ماده/.test(heading) ? 70 : 40, line.trim().slice(0, 160));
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
  [13, 52, 59].forEach(a => addInterval('isar', a, a, 163, '۳-۳. قانون کیفیت اخذ پروانهٔ وکالت دادگستری مصوب ۱۷ فروردین ۱۳۷۶ ـ ۷ ماده', 95, 'مواد ۵۹ و ۵۹ مکرر قانون جامع خدمات‌رسانی به ایثارگران', true));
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
  // مقصدهای آموزشی صریحی که سرتیترشان قانون/بازه را کامل نام نمی‌برد.
  addInterval('family', 53, 53, 5, 'خوشهٔ تکمیلی؛ نفقهٔ گذشته، ترک انفاق و شروط ضمن عقد', 95, 'خوشهٔ تکمیلی؛ ترک انفاق', true);
  addInterval('former-family', 16, 17, 4, 'مواد ۲۰ و ۲۱ حمایت خانواده و ازدواج مجدد', 90, 'ازدواج مجدد', true);
  addInterval('rent-1376', 1, 13, 18, 'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور', 90, 'قانون ۱۳۷۶', true);
  addInterval('rent-1356', 1, 32, 18, 'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور', 88, 'قانون ۱۳۵۶', true);
  addInterval('samandehi-maskan', 1, 13, 18, 'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور', 90, 'قانون ساماندهی', true);
  addInterval('ejra', 73, 75, 146, '۲-۳. مزایده پایان تشریفات است، نه آغاز آن', 95, 'مواد ۷۳ تا ۷۵ قانون اجرای احکام مدنی', true);
  addInterval('ejra', 66, 66, 146, '۲-۳. مزایده پایان تشریفات است، نه آغاز آن', 95, 'مادهٔ ۶۶ قانون اجرای احکام مدنی؛ اموال فاسدشدنی', true);
  addInterval('sabt', 34, 34, 145, '۳. شرح ماده‌به‌ماده', 95, 'مادهٔ ۳۴ قانون ثبت', true);
  addInterval('afraz-ayinname', 9, 9, 148, '۳. شرح ماده‌به‌ماده', 95, 'مادهٔ ۹ آیین‌نامهٔ افراز', true);
  addInterval('pishforosh', 20, 21, 150, '۳-۱۰. مادهٔ ۱۵ ـ نسخ‌ها و اصلاح قانون پیش‌فروش', 90, 'اصلاح قانون پیش‌فروش', true);
  addInterval('sabt-sherkat', 3, 8, 64, 'بخش ثبت شرکت‌ها', 90, 'قانون ثبت شرکت‌ها', true);
  addInterval('bazar', 25, 25, 66, 'بخش ۷ — بازار اوراق بهادار', 90, 'مادهٔ ۲۵ قانون بازار', true);
  addInterval('sodoor-chek', 5, 5, 73, 'رفع سوء اثر: ماده ۵ مکرر', 95, 'ماده ۵ مکرر قانون صدور چک', true);
  // قانون توسعه ابزارها ۱۳۸۸ در روز ۶۹ در دو موضع مستقل تدریس شده است:
  // مواد ۱ و ۲ در بخش تعاریف/صندوق‌ها؛ ماده ۵ در بخش صلاحیت هیئت داوری.
  addInterval('tosee-abzar', 1, 2, 69, '۸.۱ تعاریف مهم، ماده ۱', 98, 'نهاد واسط و صندوق‌ها، قانون توسعه ابزارها ۱۳۸۸', true);
  addInterval('tosee-abzar', 5, 5, 69, '۸.۴ بازار ثانویه و بورس، مواد ۳۰ تا ۳۹', 98, 'قانون توسعه ابزارها ۱۳۸۸ ماده ۵', true);
  addInterval('tejarat-electronic', 10, 10, 80, 'بخش تجارت الکترونیکی', 90, 'مادهٔ ۱۰ تجارت الکترونیکی', true);
  addInterval('cpp', 549, 550, 132, '۳. جدول ماده‌ها و نکات کلیدی', 92, 'مواد ۵۴۹ و ۵۵۰', true);
  addInterval('cpp', 697, 699, 133, '۳-۱۲. مواد ۶۹۷ تا ۶۹۹', 95, 'مواد ۶۹۷ تا ۶۹۹', true);
  addInterval('pen', 130, 130, 86, 'فصل چهارم، سردستگی', 95, 'مادهٔ ۱۳۰', true);
  addInterval('pen', 19, 19, 87, '۳.۱ ماده ۱۹ – درجه‌بندی تعزیرات [تأییدشده از متن استخراج‌شده]', 100, 'ماده ۱۹', true);
  addInterval('pen', 104, 104, 89, 'مادهٔ ۱۰۴', 95, 'مادهٔ ۱۰۴', true);
  addInterval('rayane', 729, 733, 103, '۳. جرایم رایانه‌ای؛ مواد ۷۲۹ تا ۷۳۳', 92, 'مواد ۷۲۹ تا ۷۳۳', true);
  addInterval('rayane', 740, 741, 103, '۵. کلاهبرداری رایانه‌ای؛ مواد ۷۴۰ و ۷۴۱', 92, 'مواد ۷۴۰ و ۷۴۱', true);
  addInterval('rayane', 744, 746, 104, '۴. نشر اکاذیب رایانه‌ای؛ مواد ۷۴۴ تا ۷۴۶', 92, 'مواد ۷۴۴ تا ۷۴۶', true);
  addInterval('tazirat', 641, 641, 105, 'مزاحمت تلفنی؛ مادهٔ ۶۴۱ تعزیرات', 90, 'مادهٔ ۶۴۱ تعزیرات', true);
  addInterval('tazirat', 677, 677, 102, '۶. فصل ۲۵؛ آتش زدن، تخریب، اتلاف؛ مواد ۶۷۵ تا ۶۸۹ [تأییدشده از متن استخراج‌شده]', 95, 'مادهٔ ۶۷۷ تعزیرات', true);
  addInterval('miyanjigari-ayinname', 1, 40, 112, '۵. آیین‌نامهٔ میانجیگری در امور کیفری', 92, 'آیین‌نامهٔ میانجیگری', true);
  addInterval('malekiyat-sanati', 117, 118, 63, 'د — نام تجاری، یک تله‌ی مهم در مقابل قانون تجارت', 98, 'ماده ۱۱۷ نام تجاری', true);
  addInterval('eslahi-tejarat', 5, 5, 66, 'بخش ۸ — تکلیف حداقل سرمایه', 92, 'ماده ۵ لایحهٔ ۱۳۴۷', true);
  addInterval('eslahi-tejarat', 143, 143, 79, 'بخش ۶ — مسئولیت مدیران', 95, 'مادهٔ ۱۴۳ لایحهٔ اصلاحی', true);
  addInterval('bar-vokala', 28, 58, 170, '۳-۸. مواد مرتبط قانون وکالت و لایحهٔ استقلال', 92, 'قانون وکالت', true);
  addInterval('bar-ayinname', 37, 42, 165, '۳-۱. مواد ۳۷ تا ۴۲ آیین‌نامه', 95, 'مواد ۳۷ تا ۴۲ آیین‌نامه', true);
  addInterval('civil', 656, 683, 169, 'بخش وکالت قانون مدنی', 90, 'مواد ۶۵۶ تا ۶۸۳ قانون مدنی', true);
  addInterval('elzam-sabt', 1, 1, 150, '۳-۵. تبصرهٔ ۴ مادهٔ ۱ ـ سند حدنگار پس از لازم‌الاجرا شدن قانون', 100, 'تبصرهٔ ۴ مادهٔ ۱', true);
  addInterval('elzam-sabt', 10, 10, 151, '۳. شرح ماده‌به‌ماده', 95, 'مادهٔ ۱۰ قانون الزام', true);
  // مقصدهای صریح خانواده‌های نمونهٔ fresh3 و قانون‌های بیرونیِ آموزش‌داده‌شده در برنامه.
  const X = [
    ['family',1,1,36,'مادهٔ ۱۰ — اصل صلاحیت نخستین',88],['family',46,58,4,'مواد ۲۰ و ۲۱ حمایت خانواده و ازدواج مجدد',90],
    ['family',46,46,7,'خوشهٔ تکمیلی؛ نحله و اجرت‌المثل',90],['shora',17,19,36,'دادگاه صلح — نصاب و قیدها',90],
    ['acp',10,10,36,'مادهٔ ۱۰ — اصل صلاحیت نخستین',98],['acp',129,129,44,'شرح ماده‌به‌ماده و خوشه‌ای',88],
    ['acp',196,196,47,'شرح ماده‌به‌ماده و خوشه‌ای',88],['acp',178,185,58,'سازش؛ مواد ۱۷۸ تا ۱۸۵',95],
    ['civil',141,143,23,'شرح قیدمحور مواد',90],['civil',190,190,11,'شرح ماده‌به‌ماده/خوشه‌ای',90],
    ['civil',620,634,12,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',90],['maliat',169,169,18,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',88],
    ['owghaf',1,16,29,'شرح قیدمحور مواد',90],['civil',349,349,29,'شرح قیدمحور مواد',90],
    ['rayane',729,755,103,'جرایم رایانه‌ای؛ مواد ۷۲۹ تا ۷۵۵',92],['rayane',742,753,104,'جرایم رایانه‌ای؛ مواد ۷۴۲ تا ۷۵۳',92],
    ['tazirat',702,702,106,'مشروبات الکلی؛ مادهٔ ۷۰۲ تعزیرات',92],['tazirat',716,717,106,'حوادث رانندگی؛ مواد ۷۱۶ و ۷۱۷ کتاب پنجم',92],
    ['pen',27,27,89,'مادهٔ ۲۷ قانون مجازات اسلامی',92],['pen',38,47,87,'شرح ماده‌به‌ماده',88],
    ['mokhadder',4,9,109,'قانون مبارزه با مواد مخدر؛ مواد ۴ تا ۹',95],['tashdid',1,1,101,'۳. قانون ۱۳۶۷ ماده ۱؛ کلاهبرداری [تأییدشده از متن استخراج‌شده]',98],
    ['ghachagh-insan',3,3,110,'قانون مبارزه با قاچاق انسان؛ مادهٔ ۳',95],
    ['barname-sheshom',88,88,163,'۳-۳. قانون کیفیت اخذ پروانهٔ وکالت دادگستری مصوب ۱۷ فروردین ۱۳۷۶ ـ ۷ ماده',92],
    ['tashil',5,5,163,'۳-۳. قانون کیفیت اخذ پروانهٔ وکالت دادگستری مصوب ۱۷ فروردین ۱۳۷۶ ـ ۷ ماده',92],
    ['bar-ayinname',54,54,168,'مادهٔ ۵۴ اصلاحی ۱۴۰۳',95],['bar-ayinname',112,118,173,'مواد ۱۱۲ تا ۱۱۸ آیین‌نامه',95],
    ['bar-esteghlal',17,18,173,'مواد ۱۷ و ۱۸ لایحه و مواد ۸۹ و ۹۰',95],
    ['bar-vokala',36,36,169,'۳-۸. مواد ۳۲ تا ۳۶ قانون وکالت',92],
    ['maliat',64,64,150,'۳-۸. مادهٔ ۲',40],['barname-haftom',114,114,152,'برنامهٔ هفتم؛ مادهٔ ۱۱۴',88],
    ['hesbi',1,54,154,'۳. شرح ماده‌به‌ماده',88],
    ['elzam-sabt',10,10,151,'۳-۸. مادهٔ ۱۰ قانون الزام',95],['sabt',16,16,140,'شرح ماده‌به‌ماده',92],
    ['sabt',124,124,141,'شرح ماده‌به‌ماده',90],['sabt',44,44,141,'شرح ماده‌به‌ماده',40],
    ['ejra-ayinname',136,136,146,'آیین‌نامهٔ اجرا؛ مادهٔ ۱۳۶',92],
    ['afraz',2,2,148,'قانون افراز؛ مادهٔ ۲',92],
    ['pishforosh',2,2,150,'۳-۱۰. مادهٔ ۱۵ ـ نسخ‌ها و اصلاح قانون پیش‌فروش',90],
    ['dalalan',15,18,63,'بخش ۲ — قانون راجع به دلالان',92],['sodoor-chek',23,23,73,'اجراییهٔ مادهٔ ۲۳ قانون صدور چک',95],
    ['acp',22,22,36,'مادهٔ ۲۲ آیین دادرسی مدنی',92],['comm',423,423,77,'ورشکستگی؛ مادهٔ ۴۲۳ قانون تجارت',92],
    ['tejarat-electronic',38,42,80,'قانون تجارت الکترونیکی؛ مواد ۳۸ و ۴۲',90],
    ['eslahi-tejarat',129,129,79,'معاملهٔ مدیر با شرکت؛ مادهٔ ۱۲۹ لایحهٔ اصلاحی',95],
    ['acp',522,522,61,'مادهٔ ۵۲۲ آیین دادرسی مدنی',92],
    ['cpp',15,15,111,'۳. جدول ماده‌ها و نکات کلیدی',92],['cpp',217,217,119,'مادهٔ ۲۱۷ آیین دادرسی کیفری',95],
    ['cpp',15,20,112,'مواد ۱۵ تا ۲۰ آیین دادرسی کیفری',92],['cpp',305,305,125,'مادهٔ ۳۰۵ آیین دادرسی کیفری',95],
    ['cpp',537,537,131,'مادهٔ ۵۳۷ آیین دادرسی کیفری',95],['cpp',576,576,133,'مواد دادگاه نظامی؛ مادهٔ ۵۷۶',92],
    
    // مقصدهای خانواده‌های نمونهٔ fresh4
    ['zamin-shahri',3,3,11,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',90],['zamin-shahri',6,6,11,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',90],
    ['family',6,6,28,'شرح قیدمحور مواد',88],['former-family',16,16,4,'مواد ۲۰ و ۲۱ حمایت خانواده و ازدواج مجدد',92],
    ['comm',541,548,79,'3. ورشکستگی به تقصیر: مواد ۵۴۱ تا ۵۴۸ [نص]',92],['comm',549,550,79,'4. ورشکستگی به تقلب: مواد ۵۴۹ و ۵۵۰ [نص]',92],
    ['comm',551,558,79,'5. اشخاص غیر از تاجر: مواد ۵۵۱ تا ۵۵۸ [نص]',92],
    ['eslahi-tejarat',142,143,68,'مواد ۱۴۲ و ۱۴۳ — مسئولیت مدنی مدیران [تأییدشده]',95],
    ['tasfiye',58,58,79,'7.5 ماده ۵۸: ترتیب پرداخت و طلبکاران ممتاز',95],
    ['pen',46,55,88,'۶. تعلیق اجرای مجازات: مواد ۴۶ تا ۵۵ [تأییدشده از متن استخراج‌شده]',95],
    ['atfal',7,27,85,'فصل دوم و سوم، تشکیلات و جرایم',92],
    ['poolshooyi',2,3,109,'پ. ماده ۲؛ سه صورت پولشویی',92],
    ['mokhadder',21,27,109,'پناه دادن، امحا و انتساب کاذب، ماده ۲۱ تا ۲۷',92],
    ['mokhadder',28,46,109,'۵. ضبط، اجرا، تخفیف، مفسد و آیین؛ ماده ۲۸ تا ۴۶ [تأییدشده از متن استخراج‌شده]',90],
    ['ghachagh',18,35,108,'۴. قاچاق کالا و ارز؛ مجازات‌ها؛ مواد ۱۸ تا ۳۵ [تأییدشده از متن استخراج‌شده]',90],
    ['zabitan-ayinname',1,40,113,'۵. آیین‌نامهٔ اجرایی احراز عنوان ضابط دادگستری',92],
    ['elzam-sabt',3,3,151,'۳-۱. مادهٔ ۳ ـ دلالان، پیش‌نویس قرارداد و قراردادهای یکسان',95],
    ['elzam-sabt',11,11,151,'۳-۹. مادهٔ ۱۱ ـ منع تنظیم سند عادی توسط دلالان',95],
    ['elzam-sabt',15,15,151,'۳. شرح ماده‌به‌ماده',90],
    ['hesbi',126,161,157,'۳. شرح ماده‌به‌ماده',88],
    ['sabt',105,117,141,'۳. شرح ماده‌به‌ماده',85],
    ['afraz-ayinname',1,10,148,'۳-۷. آیین‌نامهٔ قانون افراز، مواد ۱ تا ۱۰',92],
    ['cpp',1,21,111,'۳. جدول ماده‌ها و نکات کلیدی',92],
    ['shora',12,12,36,'دادگاه صلح — نصاب و قیدها',95],
    ['acp',219,228,58,'ادعای جعل و اصالت؛ مواد ۲۱۹ تا ۲۲۸',90],
    ['eshtebahat-sabti',3,5,161,'۲-۳. اشتباه ثبتی، سند معارض و اختلاف مالکیت',92],
    ['sabt',11,11,139,'۳. شرح ماده‌به‌ماده',92],
    ['mahkumiyat',29,29,79,'8.1 دامنه و اصل',92],
    ['family',49,53,106,'۸. فصل ۱۹؛ جرایم علیه حقوق و تکالیف خانوادگی؛ مواد ۶۴۲ تا ۶۴۷ [تأییدشده از متن استخراج‌شده]',92],
    ['sodoor-chek',2,3,72,'۷.۱ دارنده کیست؟ ماده ۲ [نص]',92],
    ['barname-haftom',108,108,146,'۳-۷. آیین‌نامهٔ اجرا، مواد ۱۲۱ تا ۱۴۶ ـ مزایده',92],
    ['barname-haftom',113,113,160,'گواهی انحصار وراثت: رژیم جاری ثبت احوال، پیش از خواندن مواد ۳۶۰ تا ۳۷۴',92],
    ['civil',1218,1235,1,'مواد ۱۲۱۸ تا ۱۲۳۵؛ نصب قیم و حدود سمت',95],
    ['hesbi',276,378,160,'۳. شرح ماده‌به‌ماده',92],
    ['taeen-taklif',16,16,149,'مادهٔ ۱۶ ـ پرونده‌های مادهٔ ۱۴۷ اصلاحی قانون ثبت',95],
    ['elzam-sabt',1,1,150,'۳-۱. مادهٔ ۱ ـ اعمال حقوقی مشمول و ضمانت اجرای عدم ثبت',98],
    ['elzam-sabt',3,3,151,'۳-۱. مادهٔ ۳ ـ دلالان، پیش‌نویس قرارداد و قراردادهای یکسان',98],
    ['pen',20,22,87,'۳.۳ مجازات شخص حقوقی، مواد ۲۰ تا ۲۲ [تأییدشده از متن استخراج‌شده]',98],
    ['mokhadder',45,45,109,'۵. ضبط، اجرا، تخفیف، مفسد و آیین؛ ماده ۲۸ تا ۴۶ [تأییدشده از متن استخراج‌شده]',95],
  ];
  // مقصدهای دقیق خانواده‌های fresh6 (عنوان واقعی در content-src)
  const F6 = [
    ['ejra-ayinname',85,97,146,'۳-۴. آیین‌نامهٔ اجرا، مواد ۸۵ تا ۹۷',95],
    ['elzam-ayinname-10',15,15,152,'۳-۷. آیین‌نامهٔ مادهٔ ۱۰، مواد ۱۱ تا ۲۲ ـ مکلفان و درج ادعا',95],
    ['hesbi',21,21,154,'۳. شرح ماده‌به‌ماده',95],['sabt',18,18,140,'۳. شرح ماده‌به‌ماده',90],
    ['eshtebahat-sabti',1,10,161,'۳. شرح ماده‌به‌ماده',90],
    ['comm',105,105,65,'بخش ۲ — شرکت با مسئولیت محدود: مواد ۹۴ تا ۱۱۵',95],
    ['eslahi-tejarat',129,129,68,'مواد ۱۲۹ تا ۱۳۱',95],
    ['sodoor-chek',3,3,73,'4.2 ماده ۳: اختلاف مندرجات',95],['sodoor-chek',19,19,73,'5.3 مثال برای ماده ۱۹ و دفاع «صاحب امضا»',95],
    ['poolshooyi',4,7,109,'ت. ماده ۴ تا ۷ مکرر',95],['bar-vokala',32,36,169,'۳-۸. مادهٔ ۱۹ لایحهٔ استقلال، تعرفهٔ ۱۳۹۹ و مواد ۳۲ تا ۳۴ قانون وکالت — حق‌الوکاله',90],
    ['hesbi',294,294,160,'۳. شرح ماده‌به‌ماده',95],['former-family',15,17,4,'مواد ۲۰ و ۲۱ حمایت خانواده و ازدواج مجدد',95],
    ['family',29,29,7,'مادهٔ ۲۹ حمایت خانواده و بند ب تبصرهٔ ۶؛ ترتیب بررسی و نحله',100],
    ['family',30,30,7,'مادهٔ ۳۰ حمایت خانواده',95],

    ['ejra-ayinname',121,146,146,'۳-۷. آیین‌نامهٔ اجرا، مواد ۱۲۱ تا ۱۴۶',95],
    ['ejra-vahad-tolidi',8,20,146,'۳-۹. آیین‌نامهٔ رژیم خاص واحد تولیدی، مواد ۸ تا ۲۰',95],
    ['sodoor-chek',3,3,73,'3. گواهینامه عدم پرداخت: ماده ۴ و ۵',90],['sodoor-chek',19,19,73,'8. گذشت و آثار آن',90],['sodoor-chek',23,23,73,'10. اجراییه ماده ۲۳',95],
    ['davari',33,33,80,'10. ابطال رأی داوری: ماده ۳۳',95],['masraf',19,19,80,'11.5 جریمه: ماده ۱۹',95],
    ['pen',492,537,95,'۳. تسبیب و دیات',95],['pen',130,130,86,'فصل سوم: معاونت در جرم',90],['tazirat',703,703,106,'فصل ۱۸؛ مواد ۷۰۱ تا ۷۱۱',95],
    ['former-family',15,17,28,'شرح قیدمحور مواد',95],['family',29,29,7,'مادهٔ ۲۹ حمایت خانواده',95],
    ['bar-esteghlal',15,16,173,'۳-۲. مواد ۱۵ و ۱۶ لایحه',95],

    ['rent-1356',1,32,18,'شرح ماده‌به‌ماده',95],
    ['civil',35,35,2,'شرح قیدمحور مواد',90],['civil',109,109,26,'شرح قیدمحور مواد',90],['civil',1158,1159,27,'شرح قیدمحور مواد',90],
    ['acp',293,293,50,'شرح ماده‌به‌ماده و خوشه‌ای',95],['acp',84,84,41,'بندهای ۳ تا ۵ — اهلیت، توجه ادعا، سمت',95],
    ['mahkumiyat',19,26,79,'8.4 سایر مواد مهم',95],['mahkumiyat',1,2,79,'8.1 دامنه و اصل',105],
    ['bar-ayinname',37,45,165,'۳-۱. مادهٔ ۱ قانون کیفیت و مواد ۳۷ تا ۴۲ آیین‌نامه ـ آزمون ورودی',95],
    ['bar-keyfiyat',4,5,164,'۳-۳. مادهٔ ۴ قانون کیفیت',95],['bar-vokala',28,28,170,'۳-۸. مواد مرتبط قانون وکالت و لایحهٔ استقلال',95],
    ['bar-esteghlal',13,21,173,'۳-۴. مادهٔ ۲۱ لایحه و مواد ۹۱، ۹۲، ۹۳ و ۱۱۷ آیین‌نامه',95],
    ['pen',18,18,87,'۳.۲ ماده ۱۸ و تبصره آن',95],['tashdid',1,10,101,'۳. قانون ۱۳۶۷',90],['mokhadder',8,8,109,'چ. ماده ۸',95],
    ['elzam-ayinname-tab3',1,10,153,'۳-۱. آیین‌نامهٔ تبصرهٔ ۳',95],['elzam-sabt',14,14,151,'۳-۱۲. مادهٔ ۱۴',95],

    ['cpp',64,86,112,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',22,44,113,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',64,106,114,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',107,125,115,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',126,149,116,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',150,180,117,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',181,205,118,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',206,236,119,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',237,261,120,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',262,293,121,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',294,317,122,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',318,345,123,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',346,371,124,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',372,394,125,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',395,425,126,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',426,447,127,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',448,473,128,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',474,500,129,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',501,528,130,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',529,548,131,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',549,570,132,'۳. جدول ماده‌ها و نکات کلیدی',88],
    ['cpp',571,699,133,'۳. جدول ماده‌ها و نکات کلیدی',88],

    ['sabt',147,147,149,'۳-۱۶. مادهٔ ۱۶ ـ پرونده‌های مادهٔ ۱۴۷ اصلاحی قانون ثبت',95],
    ['samane-ayinname',13,13,51,'شرح ماده‌به‌ماده و خوشه‌ای',95],
    ['afraz',1,6,148,'۳-۵. مادهٔ ۵ قانون ـ آیین‌نامهٔ اجرایی',95],
    ['civil',1120,1120,6,'مواد ۱۱۲۹ تا ۱۱۳۳؛ طلاق قضایی و عسر و حرج',95],
    ['hesbi',74,125,156,'۳. شرح ماده‌به‌ماده',95],
    ['sabt-ahval-ayinname',1,22,160,'گواهی انحصار وراثت: رژیم جاری ثبت احوال، پیش از خواندن مواد ۳۶۰ تا ۳۷۴',95],
    ['bar-keyfiyat',1,1,165,'۳-۱. مادهٔ ۱ قانون کیفیت و مواد ۳۷ تا ۴۲ آیین‌نامه ـ آزمون ورودی',100],['bar-keyfiyat',2,2,165,'۳-۳. مادهٔ ۲ قانون کیفیت و مادهٔ ۴۶ آیین‌نامه ـ مدرک و شرایط',100],['bar-keyfiyat',5,5,164,'۳-۳. مادهٔ ۴ قانون کیفیت ـ شرایط نامزد هیأت‌مدیره',95],
    ['eslahi-tejarat',278,300,69,'۷. تبدیل شرکت و مقررات انتقالی — مواد ۲۷۸ تا ۳۰۰ **[تأییدشده از متن استخراج‌شده]**',95],
    ['rafe-mavane',28,28,69,'۳.۳ ممنوعیت خرید سهام توسط خود شرکت، ماده ۱۹۸ و استثنای سهام خزانه',95],
    ['comm',433,439,77,'۷. ورشکستگی شرکت و شرکای ضامن',90],
    ['sodoor-chek',12,12,73,'8. گذشت و آثار آن',95],
    ['sodoor-chek',24,24,74,'10.2 ماده ۲۴ [نص]',95],
    ['davari',6,6,80,'7.5 مرجع نظارتی: ماده ۶ ★',95],
    ['eslahi-tejarat',130,131,68,'مواد ۱۳۰ و ۱۳۱',95],
    ['poolshooyi',8,14,109,'مواد ۸ تا ۱۴ پولشویی',95],
    ['cpp',114,118,115,'ماده‌های ۱۱۴ تا ۱۱۸',95],
    ['cpp',137,145,116,'ماده‌های ۱۳۷ تا ۱۴۵',95],
    ['cpp',155,167,117,'ماده‌های ۱۵۵ تا ۱۶۷',95],
    ['cpp',178,180,117,'ماده‌های ۱۷۸ تا ۱۸۰ — عذر موجه و جلب',95],
    ['cpp',557,557,132,'مادهٔ ۵۵۷',95],

    ['family',7,7,5,'خوشهٔ تکمیلی؛ نفقهٔ گذشته، ترک انفاق و شروط ضمن عقد',98],
    ['civil',292,293,21,'شرح قیدمحور مواد',95],['civil-liability',1,1,24,'شرح قیدمحور مواد',98],
    ['family',22,22,26,'شرح قیدمحور مواد',98],['civil',1305,1305,34,'شرح قیدمحور مواد',95],
    ['family',9,9,40,'ابلاغ الکترونیکی ثنا',98],['mahkumiyat',24,24,61,'مستثنیات دین؛ مواد ۵۲۳ تا ۵۲۷ و مادهٔ ۲۴ قانون نحوهٔ اجرای محکومیت‌های مالی',98],
    ['shora',12,12,36,'دادگاه صلح — نصاب و قیدها',105],['shora',14,14,36,'دادگاه صلح — نصاب و قیدها',98],
    ['shora',17,17,36,'دادگاه صلح — نصاب و قیدها',98],
    ['cpp',64,87,112,'۳. جدول ماده‌ها و نکات کلیدی',98],['cpp',22,44,113,'۳. جدول ماده‌ها و نکات کلیدی',98],
    ['cpp',45,63,114,'۳-۱. ماده‌های ۴۵ تا ۶۳ [تأییدشده از متن استخراج‌شده]',100],
    ['cpp',88,99,114,'۳-۲. ماده‌های ۸۸ تا ۹۹ [تأییدشده از متن استخراج‌شده]',100],
    ['cpp',100,106,115,'۳-۱. ماده‌های ۱۰۰ تا ۱۰۶ [تأییدشده از متن استخراج‌شده]',100],
    ['cpp',192,199,118,'۳-۴. ماده‌های ۱۹۲ تا ۱۹۹ — شیوهٔ تحقیق [تأییدشده از متن استخراج‌شده]',100],
    ['cpp',318,345,123,'۳. جدول ماده‌ها و نکات کلیدی',100],['cpp',339,339,123,'مادهٔ ۳۳۹',105],
    ['cpp',340,340,123,'مادهٔ ۳۴۰',105],['cpp',346,371,124,'۳. جدول ماده‌ها و نکات کلیدی',98],
    ['cpp',549,570,132,'۳. جدول ماده‌ها و نکات کلیدی',98],
    ['ejra-ayinname',121,146,146,'۳-۷. آیین‌نامهٔ اجرا، مواد ۱۲۱ تا ۱۴۶ ـ مزایده',100],
    ['elzam-sabt',10,10,151,'۳-۸. مادهٔ ۱۰ ـ سامانهٔ ساماندهی اسناد غیررسمی و ثبت ادعاهای پیشین',105],
    ['elzam-ayinname-tab10',1,7,153,'۳-۵. آیین‌نامهٔ تبصرهٔ ۱۰، مواد ۱ تا ۷ ـ اشخاص مشمول و حدود عمل حقوقی',100],
    ['civil',2,2,153,'۳-۹. مقررات انتقالی و خط زمانی',90],
    ['hesbi',1,54,154,'۳. شرح ماده‌به‌ماده',95],['sabt',10,10,139,'۳. شرح ماده‌به‌ماده',98],
    ['ghachagh',41,73,108,'۵. کشف، رسیدگی و مجازات‌های تکمیلی قاچاق کالا و ارز',92],
    ['ekhlal',1,2,108,'پ. ماده ۲؛ مجازات',98],['ghachagh-insan',3,8,110,'قانون مبارزه با قاچاق انسان؛ مادهٔ ۳',95],
    ['bar-esteghlal',1,1,164,'۳-۱. مادهٔ ۱ لایحهٔ استقلال و مادهٔ ۲ آیین‌نامه ـ ماهیت و تشکیل',105],
    ['bar-ayinname',11,27,164,'۳-۴. مواد ۱۱ تا ۲۷ آیین‌نامه ـ انتخابات هیأت‌مدیره',100],
    ['bar-ayinname',121,126,172,'۳. شرح ماده‌به‌ماده',98],
    ['bar-keyfiyat',6,6,174,'۳-۳. دفتر وکالت و تمرکز — آیین‌نامه و قانون کیفیت',100],
    ['comm',310,317,72,'۳.۲ تحلیل ماده به ماده',98],['comm',467,467,78,'3. تشخیص و تصدیق مطالبات: مواد ۴۶۲ تا ۴۷۵ [نص]',98],
    ['sodoor-chek',21,21,74,'6. محدودیت‌ها و محرومیت‌ها: جدول جامع',100],
    ['hesbi',55,125,155,'۳. شرح ماده‌به‌ماده',88],['hesbi',126,214,157,'۳. شرح ماده‌به‌ماده',88],
    ['hesbi',215,275,159,'۳. شرح ماده‌به‌ماده',88],['hesbi',276,378,160,'۳. شرح ماده‌به‌ماده',92],
  ];
  const F11 = [
    ['acp',194,205,47,'شرح ماده‌به‌ماده و خوشه‌ای',95],['acp',229,247,47,'شرح ماده‌به‌ماده و خوشه‌ای',95],
    ['elzam-sabt',15,15,150,'۳-۹. مادهٔ ۱۵ ـ نسخ‌ها و اصلاح قانون پیش‌فروش ساختمان',105],
    ['hesbi',162,224,158,'۳. شرح ماده‌به‌ماده',95],['hesbi',225,275,159,'۳. شرح ماده‌به‌ماده',95],
    ['shora',12,12,37,'مادهٔ ۲۸ — اختلاف بین‌نوعی',90],
    ['comm',559,560,79,'5. اشخاص غیر از تاجر: مواد ۵۵۱ تا ۵۵۸ [نص]',92],
    ['cpp',126,149,116,'۳. جدول ماده‌ها و نکات کلیدی',98],
    ['former-family',15,15,28,'شرح قیدمحور مواد',100],
    ['family',4,4,36,'مادهٔ ۱۰ — اصل صلاحیت نخستین',95],
  ];
  addInterval('sodoor-chek',3,3,72,'۵. چک مدت‌دار، تاریخ‌گذاری و مهلت ارائه',105,'ماده ۳ مکرر قانون صدور چک',true);
  addInterval('cpp-ayinname-557',1,30,132,'۳-۵. مواد ۵۵۷ و ۵۵۸ — آیین‌نامه و نیابت محل اقامت',100,'آیین‌نامهٔ مادهٔ ۵۵۷',true);
  addInterval('civil',211,213,1,'اهلیت و حجر',95,'مواد ۲۱۱ تا ۲۱۳',true);
  addInterval('sodoor-chek',14,14,73,'5.2 مواد مکمل مسیر کیفری [نص]',105,'ماده ۱۴ دستور عدم پرداخت',true);
  addInterval('sabt',18,18,140,'۳-۶. مادهٔ ۱۸ مکرر — فوت معترض به ثبت',100,'مادهٔ ۱۸ مکرر',true);
  addInterval('sabt',19,19,140,'۳-۸. مادهٔ ۱۹ مکرر — دعوای با منشأ واحد و بیش از ۱۵ نفر',100,'مادهٔ ۱۹ مکرر',true);
  addInterval('pen',29,29,87,'۳.۶ مواد ۲۷ تا ۲۹',100,'مادهٔ ۲۹',true);
  addInterval('pen',157,157,84,'ماده ۱۵۷، مقاومت در برابر قوای انتظامی',100,'ماده ۱۵۷',true);
  addInterval('acp',108,109,44,'شرح ماده‌به‌ماده و خوشه‌ای',100,'مواد ۱۰۸ و ۱۰۹ تأمین',true);
  addInterval('pishforosh',1,1,150,'۳-۹. مادهٔ ۱۵ ـ نسخ‌ها و اصلاح قانون پیش‌فروش ساختمان',100,'مادهٔ ۱ قانون پیش‌فروش',true);
  addInterval('sabt',46,48,143,'۳-۲. قانون ثبت، مواد ۲ و ۴۶ تا ۴۸',100,'مواد ۴۶ تا ۴۸ قانون ثبت',true);
  addInterval('comm',476,527,78,'4. قرارداد ارفاقی: انعقاد [نص]',95,'مواد ۴۷۶ تا ۵۲۷',true);
  addInterval('acp',107,107,43,'مادهٔ ۱۰۷ ب — استرداد دعوا پیش از تمام‌شدن دادرسی',100,'مادهٔ ۱۰۷ ب',true);
  addInterval('acp',107,107,43,'مادهٔ ۱۰۷ ج — پس از ختم مذاکرات',100,'مادهٔ ۱۰۷ ج',true);
  addInterval('bar-esteghlal',2,6,164,'۳-۵. مواد ۲، ۵ و ۶ لایحه و مواد ۲۸ تا ۳۶ آیین‌نامه ـ هیأت‌مدیره و هیأت رئیسه',100,'مواد ۲، ۵ و ۶ لایحه',true);
  addInterval('tarfe-karshenas',11,11,49,'شرح ماده‌به‌ماده و خوشه‌ای',100,'ماده ۱۱ تعرفه کارشناسان',true);
  addInterval('civil',202,208,11,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',95,'مواد ۲۰۲ تا ۲۰۸',true);
  addInterval('civil',387,387,11,'شرح ماده‌به‌ماده/خوشه‌ای قیدمحور',95,'ماده ۳۸۷',true);
  addInterval('tarfe-karshenas',4,4,49,'شرح ماده‌به‌ماده و خوشه‌ای',95,'ماده ۴ تعرفه کارشناسان',false);
  for (const [law,from,to,day,heading,priority] of F11) addInterval(law,from,to,day,heading,priority,heading,true);
  for (const [law,from,to,day,heading,priority] of F6) addInterval(law,from,to,day,heading,priority,heading,true);
  for (const [law,from,to,day,heading,priority] of X) addInterval(law,from,to,day,heading,priority,heading,true);
  for (const iv of intervals) { if (iv.day === 63 && iv.law === 'comm' && /نام تجاری|اسرار تجاری|مالکیت صنعتی/.test(iv.heading || '')) iv.law = 'malekiyat-sanati'; if (iv.day === 149 && iv.law === 'sabt' && ![147, 148].includes(iv.from)) iv.law = 'taeen-taklif'; }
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
