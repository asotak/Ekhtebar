/* references.js — ارجاع‌های قابل‌لمس در متن آموزشی.
   بخش خالص (تشخیص/حل ارجاع) در Node هم تست می‌شود؛ بخش DOM فقط در مرورگر اجرا می‌شود.
   نمونهٔ فعلی فقط در روزهای PILOT_DAYS لینک نشان می‌دهد، ولی نمایه هر ۱۷۸ روز را پوشش می‌دهد. */
(function (root) {
  'use strict';

  const PILOT_DAYS = [1, 36, 62, 82, 111, 138, 163];

  const LAWS = [
    { id: 'civil', slug: 'civil-code', label: 'قانون مدنی', aliases: ['قانون مدنی', 'مدنی', 'ق.م.'] },
    { id: 'acp', slug: 'civil-procedure-code', label: 'قانون آیین دادرسی مدنی', aliases: ['قانون آیین دادرسی مدنی', 'آیین دادرسی مدنی', 'آ.د.م'] },
    { id: 'comm', slug: 'commercial-code', label: 'قانون تجارت', aliases: ['قانون تجارت', 'تجارت', 'ق.ت.'] },
    { id: 'pen', slug: 'islamic-penal-code', label: 'قانون مجازات اسلامی', aliases: ['قانون مجازات اسلامی', 'مجازات اسلامی', 'ق.م.ا'] },
    { id: 'cpp', slug: 'criminal-procedure-code', label: 'قانون آیین دادرسی کیفری', aliases: ['قانون آیین دادرسی کیفری', 'آیین دادرسی کیفری', 'آ.د.ک'] },
    { id: 'family', slug: 'family-protection-law', label: 'قانون حمایت خانواده', aliases: ['قانون حمایت خانواده', 'حمایت خانواده'] },
    { id: 'shora', slug: 'dispute-resolution-councils-law-1402', label: 'قانون شوراهای حل اختلاف', aliases: ['قانون شوراهای حل اختلاف', 'شوراهای حل اختلاف', 'قانون شوراها', 'قانون صلح', 'شوراها', 'شورای حل اختلاف', 'دادگاه صلح', 'قانون ۱۴۰۲', 'قانون 1402'] },
    { id: 'hesbi', slug: 'non-contentious-matters-law', label: 'قانون امور حسبی', aliases: ['قانون امور حسبی', 'امور حسبی'] },
    { id: 'sabt', slug: 'registration-law', label: 'قانون ثبت اسناد و املاک', aliases: ['قانون ثبت اسناد و املاک', 'ثبت اسناد و املاک', 'قانون ثبت'] },
    { id: 'ejra', slug: 'civil-judgments-enforcement-law', label: 'قانون اجرای احکام مدنی', aliases: ['قانون اجرای احکام مدنی', 'اجرای احکام مدنی'] },
    { id: 'mahkumiyat', slug: 'financial-convictions-enforcement-law', label: 'قانون نحوهٔ اجرای محکومیت‌های مالی', aliases: ['قانون نحوهٔ اجرای محکومیت‌های مالی', 'نحوهٔ اجرای محکومیت‌های مالی', 'اجرای محکومیت‌های مالی'] },
    { id: 'bar-vokala', slug: 'advocacy-law', label: 'قانون وکالت', aliases: ['قانون وکالت'] },
    { id: 'bar-esteghlal', slug: 'bar-independence-bill', label: 'لایحهٔ قانونی استقلال کانون وکلای دادگستری', aliases: ['لایحهٔ قانونی استقلال', 'لایحه استقلال', 'قانون استقلال'] },
    { id: 'bar-keyfiyat', slug: 'advocacy-licence-quality-law', label: 'قانون کیفیت اخذ پروانهٔ وکالت دادگستری', aliases: ['قانون کیفیت اخذ پروانه', 'قانون کیفیت'] },
    { id: 'bar-ayinname', slug: 'bar-independence-regulations-1400', label: 'آیین‌نامهٔ اجرایی لایحهٔ استقلال', aliases: ['آیین‌نامهٔ اجرایی لایحهٔ استقلال', 'آیین‌نامه اجرایی لایحه استقلال', 'آیین‌نامهٔ لایحهٔ استقلال', 'آیین‌نامهٔ اجرایی ۱۴۰۰', 'آیین‌نامه اجرایی ۱۴۰۰'] },
    { id: 'tazirat', slug: 'tazirat-law', label: 'قانون تعزیرات', aliases: ['قانون تعزیرات', 'تعزیرات'] },
    { id: 'kahesh', slug: 'tazir-imprisonment-reduction-law', label: 'قانون کاهش مجازات حبس تعزیری', aliases: ['قانون کاهش مجازات حبس تعزیری', 'کاهش مجازات حبس'] },
    { id: 'sodoor-chek', slug: 'cheque-issuance-law', label: 'قانون صدور چک', aliases: ['قانون صدور چک', 'صدور چک'] },
    { id: 'shahrdari', slug: 'municipalities-law', label: 'قانون شهرداری', aliases: ['قانون شهرداری'] },
    { id: 'kar', slug: 'labour-law', label: 'قانون کار', aliases: ['قانون کار'] },
    { id: 'dafatir', slug: 'notary-offices-law', label: 'قانون دفاتر اسناد رسمی و کانون سردفتران و دفتریاران', aliases: ['قانون دفاتر اسناد رسمی', 'قانون دفاتر'] },
    { id: 'hadnegar', slug: 'cadastre-law', label: 'قانون جامع حدنگار (کاداستر)', aliases: ['قانون جامع حدنگار', 'قانون حدنگار', 'حدنگار'] },
    { id: 'elzam-sabt', slug: 'mandatory-official-registration-law', label: 'قانون الزام به ثبت رسمی معاملات اموال غیرمنقول', aliases: ['قانون الزام به ثبت رسمی معاملات', 'الزام به ثبت رسمی معاملات', 'قانون الزام به ثبت رسمی', 'قانون الزام'] },
    { id: 'malekiyat-sanati', slug: 'industrial-property-law-1403', label: 'قانون مالکیت صنعتی ۱۴۰۳', aliases: ['قانون مالکیت صنعتی'] },
    { id: 'mokhadder', slug: 'anti-narcotics-law', label: 'قانون مبارزه با مواد مخدر', aliases: ['قانون مبارزه با مواد مخدر', 'مبارزه با مواد مخدر'] },
    { id: 'eslahi-tejarat', slug: 'commercial-code-amendment-bill-1347', label: 'لایحهٔ اصلاحی قانون تجارت ۱۳۴۷', aliases: ['لایحهٔ اصلاحی قانون تجارت', 'لایحه اصلاحی قانون تجارت', 'لایحهٔ اصلاحی ۱۳۴۷', 'لایحه اصلاحی ۱۳۴۷', 'لایحهٔ ۱۳۴۷', 'لایحه ۱۳۴۷', 'لایحه‌ی قانونی اصلاح قسمتی از قانون تجارت', 'لایحه قانونی اصلاح قسمتی از قانون تجارت', 'اصلاح قسمتی از قانون تجارت'] },
    { id: 'tejarat-electronic', slug: 'e-commerce-law', label: 'قانون تجارت الکترونیکی', aliases: ['قانون تجارت الکترونیکی', 'تجارت الکترونیکی'] },
    { id: 'maliat', slug: 'direct-taxes-law', label: 'قانون مالیات‌های مستقیم', aliases: ['قانون مالیات‌های مستقیم', 'مالیات‌های مستقیم'] },
    { id: 'poolshooyi', slug: 'anti-money-laundering-law', label: 'قانون مبارزه با پولشویی', aliases: ['قانون مبارزه با پولشویی', 'مبارزه با پولشویی'] },
    { id: 'davari', slug: 'international-commercial-arbitration-law', label: 'قانون داوری تجاری بین‌المللی', aliases: ['قانون داوری تجاری بین‌المللی', 'داوری تجاری بین‌المللی'] },
    { id: 'masraf', slug: 'consumer-protection-law', label: 'قانون حمایت از حقوق مصرف‌کنندگان', aliases: ['قانون حمایت از حقوق مصرف‌کنندگان', 'حمایت از مصرف‌کنندگان'] },
    { id: 'bazar', slug: 'securities-market-law', label: 'قانون بازار اوراق بهادار', aliases: ['قانون بازار اوراق بهادار', 'بازار اوراق بهادار'] },
    { id: 'sabt-sherkat', slug: 'companies-registration-law', label: 'قانون ثبت شرکت‌ها', aliases: ['قانون ثبت شرکت‌ها', 'ثبت شرکت‌ها'] },
    { id: 'ghachagh', slug: 'anti-smuggling-law', label: 'قانون مبارزه با قاچاق کالا و ارز', aliases: ['قانون مبارزه با قاچاق کالا و ارز', 'مبارزه با قاچاق کالا و ارز', 'قاچاق کالا و ارز'] },
    { id: 'ekhlal', slug: 'economic-disruption-law', label: 'قانون مجازات اخلال‌گران در نظام اقتصادی', aliases: ['قانون مجازات اخلال‌گران در نظام اقتصادی', 'اخلال‌گران در نظام اقتصادی'] },
    { id: 'isar', slug: 'veterans-services-law', label: 'قانون جامع خدمات‌رسانی به ایثارگران', aliases: ['قانون جامع خدمات‌رسانی به ایثارگران', 'قانون جامع خدمات رسانی به ایثارگران'] },
  ];
  const LAW_BY_ID = Object.fromEntries(LAWS.map(l => [l.id, l]));
  const COURSE_LAW = { civil: 'civil', acp: 'acp', comm: 'comm', pen: 'pen', cpp: 'cpp' };

  function courseOfDay(day) {
    if (day >= 1 && day <= 34) return 'civil';
    if (day >= 35 && day <= 61) return 'acp';
    if (day >= 62 && day <= 81) return 'comm';
    if (day >= 82 && day <= 110) return 'pen';
    if (day >= 111 && day <= 137) return 'cpp';
    if (day >= 138 && day <= 162) return 'reg';
    if (day >= 163 && day <= 178) return 'bar';
    return 'other';
  }
  function toEn(s) {
    return String(s == null ? '' : s)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  }
  function num(s) { const n = parseInt(toEn(s), 10); return Number.isFinite(n) ? n : null; }
  function norm(s) {
    return toEn(s).replace(/ق\.م\.ا\.?/g, 'قانون مجازات اسلامی').replace(/ق\.م\./g, 'قانون مدنی').replace(/ق\.ت\./g, 'قانون تجارت').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[‌\s]+/g, ' ').replace(/[ٰٔ]/g, '').trim();
  }
  function lawLabel(id) { return (LAW_BY_ID[id] && LAW_BY_ID[id].label) || id || ''; }

  /* نزدیک‌ترین نام قانون به یک بازهٔ متنی؛ فاصلهٔ بیشتر از maxDist پذیرفته نمی‌شود. */
  function detectLawNear(text, start, end, maxDist) {
    const t = norm(text); const limit = maxDist == null ? 90 : maxDist;
    let best = null;
    for (const law of LAWS) {
      for (const alias of law.aliases) {
        const a = norm(alias); let i = t.indexOf(a);
        while (i >= 0) {
          const j = i + a.length;
          const dist = j <= start ? start - j : (i >= end ? i - end : 0);
          // «مدنی» در «آیین دادرسی مدنی» و «تجارت» در عبارت‌های دیگر نباید قانون جدا بسازد.
          const shadowed = (law.id === 'civil' && /آیین دادرسی\s*$/.test(t.slice(Math.max(0, i - 14), i)))
            || (law.id === 'comm' && (/^\s*الکترونیکی/.test(t.slice(j, j + 14)) || /لایحه(?:ٔ)? اصلاحی\s*$/.test(t.slice(Math.max(0, i - 16), i))));
          if (!shadowed && dist <= limit && (!best || dist < best.dist || (dist === best.dist && a.length > best.len))) {
            best = { id: law.id, dist, len: a.length };
          }
          i = t.indexOf(a, i + 1);
        }
      }
    }
    return best ? best.id : null;
  }
  function detectLawIn(text) {
    const found = new Set();
    const t = norm(text);
    for (const law of LAWS) for (const alias of law.aliases) if (t.includes(norm(alias))) found.add(law.id);
    if (found.has('acp')) found.delete('civil');
    if (found.has('tejarat-electronic') || found.has('eslahi-tejarat')) found.delete('comm');
    if (found.has('bar-ayinname')) found.delete('bar-esteghlal');
    return found.size === 1 ? Array.from(found)[0] : null;
  }
  /* قانون صریح فقط وقتی چسبیده به ارجاع است: «مادهٔ ۱۲ قانون شوراها» یا «حمایت خانواده، مادهٔ ۱۲».
     نام قانونی که چند جمله قبل آمده، قانون این ماده نیست. */
  function detectExplicitLaw(text, start, end) {
    const after = String(text || '').slice(end, end + 48);
    const before = String(text || '').slice(Math.max(0, start - 48), start);
    let best = null;
    for (const law of LAWS) {
      for (const alias of law.aliases) {
        const a = norm(alias);
        const ai = norm(after).indexOf(a);
        if (ai >= 0 && ai <= 14 && !/[.؛؟!]/.test(after.slice(0, ai)) && !/ماده|مواد/.test(after.slice(0, ai))) {
          if (!best || ai < best.dist) best = { id: law.id, dist: ai };
        }
        const nb = norm(before); const bi = nb.lastIndexOf(a);
        if (bi >= 0) {
          const gap = before.slice(bi + alias.length);
          if (gap.length <= 16 && /^[\s،,:؛\-–—]*(در|طبق|به موجب)?[\s،,:؛\-–—]*$/.test(gap)) {
            const dist = gap.length + 2;
            if (!best || dist < best.dist) best = { id: law.id, dist };
          }
        }
      }
    }
    return best ? best.id : null;
  }
  function defaultLawForDay(day) {
    const course = courseOfDay(day);
    if (COURSE_LAW[course]) return COURSE_LAW[course];
    if (course === 'reg') return day >= 154 ? 'hesbi' : 'sabt';
    return null;
  }

  const EXCLUDED = /تست‌های تألیفی|تمرین تستی|تست‌ها|سؤال‌های واقعی|سوال‌های واقعی|سؤالات واقعی|سوالات واقعی|سؤال واقعی|پاسخنامه|کلید تست|فلش‌کارت|تمرین شفاهی|خودآزمایی|آزمون \d+ سؤالی|آزمون جامع|ایستگاه شفاهی/;
  function isExcludedSection(trail) {
    const t = (trail || []).join(' / ');
    if (/پاسخ پرونده/.test(t)) return false;
    return EXCLUDED.test(t);
  }

  const N = '[0-9۰-۹٠-٩]+';
  const REF_RE = new RegExp([
    // رأی وحدت رویه / رأی شماره
    '(?<prec>رأی\\s+وحدت\\s+رویه(?:ٔ|ی)?\\s*(?:شمارهٔ?\\s*)?(?<precNum>' + N + '))',
    '(?<prec2>رأی\\s+(?:شمارهٔ?\\s*)?(?<prec2Num>' + N + '))',
    // نظریهٔ مشورتی شماره
    '(?<adv>نظریهٔ?\\s+(?:مشورتی\\s+)?(?:شمارهٔ?\\s*)?(?<advNum>' + N + '\\s*/\\s*' + N + '\\s*/\\s*' + N + '))',
    // بند/تبصرهٔ ماده، مواد بازه‌ای و فهرستی، مادهٔ منفرد
    '(?<art>(?:بند(?:ها)?ی?ٔ?\\s*(?<band>' + N + ')\\s+(?:و\\s+بند\\s*' + N + '\\s+)?)?(?:تبصرهٔ?\\s*(?<tab>' + N + ')?\\s*)?(?:مواد|مادهٔ?|ماده)\\s*(?<a1>' + N + ')(?:\\s*(?<mokFlag>مکرر)(?:\\s*(?<mok>' + N + '))?)?(?:\\s*(?:تا|-|–)\\s*(?<a2>' + N + '))?(?<listTail>(?:\\s*[،,]\\s*' + N + ')+)?(?:\\s*و\\s*(?<a3>' + N + ')(?:\\s*(?<mok3Flag>مکرر)(?:\\s*(?<mok3>' + N + '))?)?(?:\\s*و\\s*(?<a4>' + N + ')(?:\\s*مکرر\\s*(?<mok4>' + N + ')?)?)?)?)',
    // روز دیگر
    '(?<dayRef>روز\\s+(?<dayNum>' + N + '))',
  ].join('|'), 'g');

  function parseReferenceMatch(m, ctx) {
    const g = m.groups || {};
    const text = m[0];
    if (g.prec || g.prec2) {
      const pn = num(g.precNum || g.prec2Num);
      if (!pn || pn > 1000) return null; // «رأی ۱۳۷۵» سال رأی است، شمارهٔ وحدت رویه نیست
      return { kind: 'precedent', text, start: m.index, end: m.index + text.length, number: pn };
    }
    if (g.adv) {
      return { kind: 'advisory', text, start: m.index, end: m.index + text.length, number: toEn(g.advNum).replace(/\s+/g, '') };
    }
    if (g.dayRef) {
      const d = num(g.dayNum);
      const after = (ctx.paragraph || '').slice(m.index + text.length, m.index + text.length + 14);
      if (!d || d < 1 || d > 178 || d === ctx.sourceDay) return null;
      if (/^\s*از\s*[0-9۰-۹]/.test(after)) return null; // «روز ۱ از ۲۲» ارجاع به روز آموزشی نیست
      if (/روزهای|هر روز/.test((ctx.paragraph || '').slice(Math.max(0, m.index - 8), m.index + text.length))) return null;
      const para = ctx.paragraph || '';
      if (para.trim().startsWith('|')) return null; // «روز ۳» در جدول می‌تواند روز سوم همان درس باشد
      if (/شماره‌گذاری قدیم|نقشه راه این روز|روز\s*[0-9۰-۹]+\s*بود/.test(para)) return null;
      if (!/منتقل|مراجعه|تفصیل|خوانده می‌شود|می‌آید|پیوند|در روز|به روز|روز\s*[0-9۰-۹]+\s*(?:مدنی|تجارت|جزا|ثبت|حسبی|وکالت|آیین)|روز\s*[0-9۰-۹]+\s*(?:است|می‌شود)/.test(para)) return null;
      return { kind: 'day', text, start: m.index, end: m.index + text.length, day: d };
    }
    if (g.art) {
      const a1 = num(g.a1), a2 = num(g.a2), a3 = num(g.a3), a4 = num(g.a4);
      if (!a1 || a1 > 3000) return null;
      // «مادهٔ ۱۲ قانون شوراها ۱۴۰۲» سال قانون جزو ارجاع نیست؛ بازهٔ معکوس هم ارجاع نیست.
      if (a2 && a2 < a1) return null;
      return {
        kind: 'article', text, start: m.index, end: m.index + text.length,
        article: a1, to: a2 || null, list: [a1].concat(g.listTail ? (toEn(g.listTail).match(/\d+/g) || []).map(Number) : [], [a3, a4].filter(Boolean)),
        listMokarrar: [!!g.mokFlag, !!g.mok3Flag, !!g.mok4Flag],
        band: g.band ? num(g.band) : null, tab: g.tab ? num(g.tab) : null,
        mokarrar: g.mok ? num(g.mok) : null,
      };
    }
    return null;
  }

  function scoreTarget(t, ctx, explicitLaw, ref) {
    let s = t.priority || 50;
    if (t.day === ctx.sourceDay) s += s >= 80 ? 45 : s >= 55 ? 25 : 5;
    // مقصد اصلی صلاحیت خانواده/صلح در آیین دادرسی مدنی است، نه ذکر گذرای آن در روز مدنی.
    if ((t.law === 'shora' || t.law === 'family') && courseOfDay(t.day) === 'acp') s += 25;
    if ((t.law === 'shora' || t.law === 'family') && /صلاحیت/.test(t.heading || '')) s += 15;
    if (explicitLaw) s += 15;
    if (/مرور/.test(t.heading || '') && ctx.sourceDay !== t.day) s -= 35;
    if (/جدول پوشش|پوشش روز/.test(t.heading || '')) s -= 20;
    if (t.from != null && t.to != null) s -= Math.min(30, (t.to - t.from) / 4);
    if (ref && ref.kind === 'article' && ref.law === 'hadnegar' && ref.article === 2) {
      const cadastreExact = t.day === 138 && t.from === 2 && t.to === 2;
      s += cadastreExact ? 80 : -40;
    }
    if (ref && ref.kind === 'article' && ref.band != null) {
      const bandMatch = new RegExp('بند\\s*' + ref.band + '\\s+ماده\\s*' + ref.article).test(norm(t.heading || ''));
      s += bandMatch ? 65 : -15;
    }
    if (ref && ref.kind === 'article' && ref.tab != null) {
      const tabMatch = /تبصره/.test(norm(t.heading || '')) && new RegExp('ماده\\s*' + ref.article).test(norm(t.heading || ''));
      s += tabMatch ? 65 : -15;
    }
    if (t.exact && ref && ref.kind === 'article') {
      const exactMatch = ref.to ? (t.from === ref.article && t.to === ref.to)
        : ((ref.list.length === 1 && t.from === ref.article && t.to === ref.article) ||
          (t.from === Math.min(...ref.list) && t.to === Math.max(...ref.list) && ref.list.length === t.to - t.from + 1));
      s += exactMatch ? 30 : 6;
    } else if (t.exact) s += 6;
    return s;
  }
  function dedupeTargets(list) {
    const seen = new Map();
    for (const t of list) {
      const k = t.day + '|' + norm(t.heading || '');
      if (!seen.has(k) || t._score > seen.get(k)._score) seen.set(k, t);
    }
    return Array.from(seen.values()).sort((a, b) => b._score - a._score);
  }
  function finish(ref, candidates, ctx, explicitLaw) {
    const scored = dedupeTargets(candidates.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
    if (!scored.length) return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
    const top = scored[0];
    const near = scored.filter(t => top._score - t._score <= 5);
    if (near.length > 1) {
      return Object.assign(ref, { status: 'choices', choices: near.slice(0, 4).map(stripScore), reason: 'multiple-targets' });
    }
    return Object.assign(ref, { status: 'linked', target: stripScore(top) });
  }
  function stripScore(t) { const c = Object.assign({}, t); delete c._score; return c; }

  function lastLawBefore(text, pos) {
    const t = norm(String(text || '').slice(0, pos));
    let best = null;
    for (const law of LAWS) for (const alias of law.aliases) {
      const a = norm(alias); const i = t.lastIndexOf(a);
      if (i >= 0 && (!best || i > best.i || (i === best.i && a.length > best.len))) best = { id: law.id, i, len: a.length };
    }
    return best ? best.id : null;
  }
  function lawSlug(id) { return (LAW_BY_ID[id] && LAW_BY_ID[id].slug) || id || 'unknown-law'; }
  /* شناسهٔ یکتای قانون‌محور مستند؛ شمارهٔ ماده به‌تنهایی هرگز شناسه نیست. */
  function documentId(ref) {
    if (!ref) return null;
    if (ref.kind === 'precedent') return 'unification-precedent:' + ref.number;
    if (ref.kind === 'advisory') return 'advisory-opinion:' + ref.number;
    if (ref.kind === 'day') return 'study-day:' + ref.day;
    const slug = lawSlug(ref.law || (ref.target && ref.target.law));
    const listHasMarker = ref.list && ref.list.length > 1 && (ref.listMokarrar || []).some(Boolean);
    const base = slug + ':' + (listHasMarker
      ? 'articles-' + ref.list.map((a, i) => String(a) + (ref.listMokarrar[i] ? '-mokarrar' : '')).join('-')
      : ref.article + (ref.mokarrar != null ? ':mokarrar-' + ref.mokarrar : ref.mokarrar === null && /مکرر/.test(ref.text || '') ? ':mokarrar' : ''));
    let id = base;
    if (ref.to) id += '-' + ref.to;
    else if (!listHasMarker && ref.list && ref.list.length > 1) id += '+' + ref.list.slice(1).join('+');
    if (ref.band != null) id += ':clause-' + ref.band;
    if (ref.tab != null) id += ':note-' + ref.tab;
    else if (/تبصره/.test(ref.text || '')) id += ':note';
    return id;
  }
  function registryStatus(ref) {
    return ref.status === 'linked' ? 'resolved' : ref.status === 'choices' ? 'ambiguous' : 'unresolved';
  }
  const _lawCache = new WeakMap();
  function intervalsForLaw(index, law) {
    let byLaw = _lawCache.get(index);
    if (!byLaw) { byLaw = new Map(); _lawCache.set(index, byLaw); }
    if (!byLaw.has(law)) byLaw.set(law, (index.intervals || []).filter(t => !law || t.law === law));
    return byLaw.get(law);
  }
  function resolveReference(ref, ctx, index) {
    ctx = ctx || {}; index = index || root.__EK_REF_INDEX || { intervals: [], precedents: {}, advisories: {}, days: {} };
    if (ref.kind === 'day') {
      const d = index.days[ref.day] || index.days[String(ref.day)];
      if (!d) return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      return Object.assign(ref, { status: 'linked', target: { day: ref.day, heading: d.heading, title: d.title, law: null, anchor: d.heading } });
    }
    if (ref.kind === 'precedent' || ref.kind === 'advisory') {
      const table = ref.kind === 'precedent' ? index.precedents : index.advisories;
      const cands = (table && (table[ref.number] || table[String(ref.number)])) || [];
      return finish(ref, cands, ctx, false);
    }
    // ماده
    const paragraph = ctx.paragraph || ref.text;
    const pStart = ctx.paragraphStart != null ? ctx.paragraphStart + ref.start : paragraph.indexOf(ref.text);
    const pEnd = pStart >= 0 ? pStart + ref.text.length : ref.end;
    let law = pStart >= 0 ? detectExplicitLaw(paragraph, pStart, pEnd) : null;
    let explicitLaw = !!law; let lawSource = law ? 'explicit-near' : null;
    if (!law && pStart >= 0 && paragraph.trim().startsWith('|')) {
      // جدول پوشش: نام قانون در ستون اول همان ردیف است.
      const firstCell = paragraph.split('|')[1] || '';
      law = detectLawIn(firstCell);
      explicitLaw = !!law; if (law) lawSource = 'coverage-table-row';
    }
    if (!law && courseOfDay(ctx.sourceDay) === 'bar' && pEnd >= 0 &&
        /^\s*آیین‌نامه/.test(paragraph.slice(pEnd, pEnd + 24))) {
      law = 'bar-ayinname'; explicitLaw = true; lawSource = 'explicit-near';
    }
    const window = pStart >= 0 ? paragraph.slice(Math.max(0, pStart - 70), pEnd + 70) : '';
    const historicalContext = window + ' ' + (ctx.headingTrail || []).join(' / ');
    if (/(?:قانون|مادهٔ?)\s*(?:قدیم|سابق|پیشین)/.test(historicalContext) || /قانون\s+سابق/.test(historicalContext)) {
      ref.law = null; ref.explicitLaw = false;
      return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
    }
    if (!law && pStart >= 0 && /(?:همان قانون|قانون مذکور|قانون مزبور|همان آیین‌نامه)/.test(paragraph.slice(pEnd, pEnd + 24))) {
      law = lastLawBefore(paragraph, pStart);
      explicitLaw = !!law; lawSource = 'same-law-antecedent';
      if (!law) { ref.law = null; return Object.assign(ref, { status: 'unresolved', reason: 'same-law-antecedent-missing' }); }
    }
    if (!law && pEnd >= 0) {
      const afterLaw = paragraph.slice(pEnd, pEnd + 40).match(/^\s*(قانون|لایحهٔ?|آیین‌نامهٔ?)\s+([\u0600-\u06FF]{2,})/);
      if (afterLaw && !/^(?:است|بود|می‌شود|جدید|خاص|عام|مذکور|مزبور)$/.test(afterLaw[2])) {
        ref.law = null; ref.explicitLaw = false;
        return Object.assign(ref, { status: 'unresolved', reason: 'unknown-law', unknownLawText: (afterLaw[1] + ' ' + afterLaw[2]).trim() });
      }
    }
    if (ref.article === 186 && /تقاضای سازش/.test(window + ' ' + (ctx.headingTrail || []).join(' ')) && courseOfDay(ctx.sourceDay) === 'acp') {
      law = 'acp'; explicitLaw = true; lawSource = 'context';
    }
    if (!law && ref.article === 12 && ref.list.length === 1 && !ref.to && /صلح/.test(paragraph.slice(Math.max(0, pStart - 60), pStart))) { law = 'shora'; explicitLaw = true; lawSource = 'context'; }
    if (!law && ref.article === 29 && ref.list.length === 1 && /مهریه|خانواده/.test(paragraph) && courseOfDay(ctx.sourceDay) === 'acp') { law = 'family'; explicitLaw = true; lawSource = 'context'; }
    if (!law && pStart > 0) {
      const segStart = Math.max(paragraph.lastIndexOf('؛', pStart - 1), paragraph.lastIndexOf('.', pStart - 1)) + 1;
      const segment = paragraph.slice(segStart, pStart);
      if (segment.length <= 220 && (/^\s*(?:منابع:|[-*]?\s*)(?:قانون|لایحه)/.test(segment) || /منابع:/.test(paragraph.slice(0, pStart)))) {
        law = lastLawBefore(segment, segment.length);
        if (law) { explicitLaw = true; lawSource = 'segment-law'; }
      }
    }
    if (!law && ctx.headingTrail && ctx.headingTrail.length) {
      for (let i = ctx.headingTrail.length - 1; i >= 0 && !law; i--) {
        const hd = ctx.headingTrail[i] || '';
        const mentions = (hd.match(/مواد|ماده/g) || []).length;
        if (mentions <= 1) law = detectLawIn(hd);
      }
      if (law) { explicitLaw = true; lawSource = 'section-heading'; }
    }
    if (!law) { law = defaultLawForDay(ctx.sourceDay); if (law) lawSource = 'day-default'; }
    ref.law = law; ref.explicitLaw = explicitLaw; ref.lawSource = lawSource;
    if (ref.kind === 'article' && ref.listMokarrar && ref.listMokarrar.some(Boolean) && ref.list.length > 1) {
      return Object.assign(ref, { status: 'unresolved', reason: 'list-includes-mokarrar' });
    }

    const arts = ref.to ? null : ref.list;
    let cands = intervalsForLaw(index, law).filter(t => {
      if (ref.to) return t.from <= ref.article && t.to >= ref.to;
      return arts.every(a => t.from <= a && t.to >= a);
    });
    if (law === 'hadnegar' && ref.article === 2 && !ref.to) {
      const cadastreExact = cands.filter(t => t.day === 138 && t.from === 2 && t.to === 2);
      if (cadastreExact.length) cands = cadastreExact;
    }
    if (!ref.to && arts.length > 1) {
      const groups = new Map();
      for (const t of intervalsForLaw(index, law)) {
        const k = t.day + '|' + norm(t.heading || '');
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(t);
      }
      for (const group of groups.values()) {
        if (arts.every(a => group.some(t => t.from <= a && t.to >= a))) {
          cands.push(group.slice().sort((a, b) => (b.priority || 0) - (a.priority || 0))[0]);
        }
      }
    }
    if (!cands.length && !ref.to && arts.length > 1) {
      const overlapping = intervalsForLaw(index, law).filter(t => arts.some(a => t.from <= a && t.to >= a));
      if (overlapping.length) {
        const scored = dedupeTargets(overlapping.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 4).map(stripScore), reason: 'list-spans-sections' });
      }
    }
    if (!cands.length && ref.to) {
      // بازه‌ای که از چند روز می‌گذرد: انتخاب‌ها را شفاف نشان بده، مقصد قطعی نساز.
      cands = intervalsForLaw(index, law).filter(t => t.from <= ref.to && t.to >= ref.article);
      if (cands.length) {
        const scored = dedupeTargets(cands.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 4).map(stripScore), reason: 'range-spans-days' });
      }
    }
    if (!law && cands.length) {
      const laws = new Set(cands.map(t => t.law));
      const sameDay = cands.filter(t => t.day === ctx.sourceDay);
      if (laws.size > 1 && !sameDay.length) {
        return Object.assign(ref, { status: 'unresolved', reason: 'ambiguous-law', candidateLaws: Array.from(laws) });
      }
      if (laws.size > 1 && new Set(sameDay.map(t => t.law)).size > 1) {
        const scored = dedupeTargets(sameDay.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, false, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 4).map(stripScore), reason: 'ambiguous-law' });
      }
    }
    const out = finish(ref, cands, ctx, explicitLaw);
    if (out.status === 'linked' && !out.law) out.law = out.target.law;
    return out;
  }

  function findReferences(text, ctx, index) {
    ctx = Object.assign({}, ctx || {});
    if (!ctx.paragraph) ctx.paragraph = text;
    const out = []; let m; REF_RE.lastIndex = 0;
    while ((m = REF_RE.exec(text))) {
      if (!m[0]) { REF_RE.lastIndex++; continue; }
      const ref = parseReferenceMatch(m, ctx);
      if (!ref) continue;
      // «مادهٔ ۳» داخل تاریخ/شمارهٔ پرونده با عدد چسبیده به / ارجاع نیست.
      const before = text[ref.start - 1] || '', after = text[ref.end] || '';
      if (before === '/' || after === '/') continue;
      const resolved = resolveReference(ref, ctx, index);
      resolved.documentId = documentId(resolved);
      resolved.registryStatus = registryStatus(resolved);
      resolved.sourceDay = ctx.sourceDay || null;
      resolved.headingTrail = (ctx.headingTrail || []).slice();
      out.push(resolved);
    }
    return out;
  }

  /* شمارش روی Markdown: همان قواعد بخش‌های مجاز/ممنوع نمایش. */
  function analyzeMarkdown(md, sourceDay, index) {
    const lines = String(md || '').split(/\n/);
    let trail = []; let inFence = false; const refs = [];
    let block = [];
    const flush = () => {
      if (!block.length) return;
      const text = block.join('\n');
      if (!isExcludedSection(trail)) {
        refs.push(...findReferences(text, { sourceDay, paragraph: text, paragraphStart: 0, headingTrail: trail.slice() }, index));
      }
      block = [];
    };
    for (const line of lines) {
      if (/^```/.test(line)) { flush(); inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        flush();
        const lvl = hm[1].length;
        trail = trail.slice(0, lvl - 1); trail[lvl - 1] = hm[2].trim();
        continue;
      }
      if (!line.trim()) { flush(); continue; }
      if (/^\|?[\s:|-]+\|?$/.test(line) && line.includes('-')) continue;
      if (line.trim().startsWith('|')) { flush(); block.push(line); flush(); continue; }
      block.push(line);
    }
    flush();
    const by = { candidate: refs.length, linked: 0, choices: 0, unresolved: 0, reasons: {} };
    for (const r of refs) {
      by[r.status]++;
      if (r.reason) by.reasons[r.reason] = (by.reasons[r.reason] || 0) + 1;
    }
    return { refs, counts: by };
  }

  function stripMd(s) {
    return String(s || '')
      .replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1').replace(/^\s*[-*]\s+/gm, '').replace(/\|/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function extractSection(md, heading) {
    const lines = String(md || '').split(/\n/);
    const target = norm(heading || '');
    let start = -1, level = 9;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,4})\s+(.*)$/);
      if (m && norm(m[2]) === target) { start = i; level = m[1].length; break; }
    }
    if (start < 0) return String(md || '');
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,4})\s+/);
      if (m && m[1].length <= level) { end = i; break; }
    }
    return lines.slice(start, end).join('\n');
  }
  function excerptFor(md, target, ref) {
    const section = extractSection(md, target && target.heading);
    const blocks = section.split(/\n\s*\n/).map(stripMd)
      .filter(b => b.length > 25 && norm(b) !== norm(target && target.heading));
    const needles = [];
    if (ref) {
      if (ref.kind === 'article') {
        if (ref.tab != null) needles.push('تبصره ' + ref.tab + ' ماده ' + ref.article, 'تبصره ماده ' + ref.article);
        if (ref.band != null) needles.push('بند ' + ref.band + ' ماده ' + ref.article);
        needles.push('ماده ' + ref.article, 'مواد ' + ref.article);
      } else if (ref.kind === 'precedent') needles.push('رأی وحدت رویه شماره ' + ref.number, 'رأی وحدت رویه', 'شماره ' + ref.number, 'رأی ' + ref.number);
      else if (ref.kind === 'advisory') needles.push(String(ref.number));
    }
    if (target && target.anchor) needles.push(stripMd(target.anchor).slice(0, 60));
    let best = null, bestScore = -1;
    for (const b of blocks) {
      const nb = norm(b); let score = 0;
      needles.forEach((n, i) => { if (n && nb.includes(norm(n))) score += 10 - i; });
      if (target && target.law && nb.includes(norm(lawLabel(target.law)))) score += 2;
      if (score > bestScore) { bestScore = score; best = b; }
    }
    if (!best) best = blocks[0] || stripMd(section).slice(0, 700);
    return best.length > 760 ? best.slice(0, 760).replace(/\s+\S*$/, '') + '…' : best;
  }
  function confidenceTags(text) {
    const tags = String(text || '').match(/\[(حل‌نشده|تأییدنشده|اجتهادی|تأییدشده|نص)[^\]]*\]/g) || [];
    return Array.from(new Set(tags));
  }

  const pure = {
    PILOT_DAYS, LAWS, LAW_BY_ID, courseOfDay, toEn, num, norm, lawLabel,
    detectLawNear, detectLawIn, detectExplicitLaw, defaultLawForDay, isExcludedSection, findReferences, resolveReference,
    analyzeMarkdown, stripMd, extractSection, excerptFor, confidenceTags, documentId, registryStatus, lawSlug, lastLawBefore,
  };
  root.ReferencePure = pure;
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;

  /* ================= DOM ================= */
  if (typeof document === 'undefined') return;
  const stackKey = 'ek:ref-stack';
  const pendingKey = 'ek:ref-pending';
  function loadStack() {
    try { return JSON.parse(sessionStorage.getItem(stackKey) || '[]'); } catch (e) { return []; }
  }
  function saveStack(s) {
    try { sessionStorage.setItem(stackKey, JSON.stringify(s)); } catch (e) { /* حافظهٔ جلسه در دسترس نیست */ }
  }

  function decorate(body, day) {
    if (!PILOT_DAYS.includes(day) || !root.App) return 0;
    const App = root.App;
    let trail = []; let count = 0; const payloads = [];
    const blocks = Array.from(body.querySelectorAll('h1,h2,h3,h4,p,li,td,th,blockquote'));
    for (const block of blocks) {
      const tag = block.tagName.toLowerCase();
      if (/^h[1-4]$/.test(tag)) {
        const lvl = +tag[1];
        trail = trail.slice(0, lvl - 1);
        trail[lvl - 1] = block.textContent.replace(/[☆★✎]/g, '').trim();
        continue;
      }
      if (isExcludedSection(trail)) continue;
      if (block.closest('table') && tag !== 'td' && tag !== 'th') continue;
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.parentNode.closest('a,code,pre,mark.hl,.tg,.hact,.ref-link,button')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const text = node.nodeValue;
        if (!/(ماده|مواد|رأی|نظریه|روز\s*[0-9۰-۹])/.test(text)) continue;
        const refs = findReferences(text, {
          sourceDay: day, paragraph: block.textContent,
          paragraphStart: Math.max(0, block.textContent.indexOf(text)),
          headingTrail: trail.slice(),
        }).filter(r => r.status === 'linked' || r.status === 'choices');
        if (!refs.length) continue;
        const frag = document.createDocumentFragment(); let last = 0;
        for (const ref of refs) {
          if (ref.start > last) frag.append(document.createTextNode(text.slice(last, ref.start)));
          const id = payloads.length;
          payloads.push({ ref, sourceParagraph: block.textContent });
          const span = App.h('span', {
            class: 'ref-link', role: 'button', tabindex: '0',
            dataset: { refId: String(id) },
            title: 'مشاهدهٔ ارجاع',
            'aria-label': 'ارجاع: ' + ref.text,
          }, ref.text);
          frag.append(span); count++;
          last = ref.end;
        }
        if (last < text.length) frag.append(document.createTextNode(text.slice(last)));
        node.replaceWith(frag);
      }
    }
    body._refPayloads = payloads;
    return count;
  }

  function findHeadingEl(body, heading) {
    const target = norm(heading || '');
    return Array.from(body.querySelectorAll('h1,h2,h3,h4'))
      .find(hd => norm(hd.textContent.replace(/[☆★✎]/g, '')) === target) || null;
  }
  function flash(el) {
    if (!el) return;
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2600);
  }
  function scrollToTarget(body, target, ref, revealAll, isHidden) {
    let el = findHeadingEl(body, target.heading);
    if (!el && target.anchor) {
      const needle = norm(stripMd(target.anchor)).slice(0, 60);
      el = Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
        .find(c => norm(c.textContent).includes(needle)) || null;
    }
    if (!el && ref && ref.kind === 'article') {
      const needle = norm('ماده ' + ref.article);
      el = Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
        .find(c => norm(c.textContent).includes(needle)) || null;
    }
    if (el && revealAll && isHidden && isHidden(el)) revealAll();
    if (el) { el.scrollIntoView({ block: 'start' }); flash(el); }
    return !!el;
  }

  function mountReturn(day, body, revealAll, isHidden) {
    const App = root.App; if (!App) return null;
    const stack = loadStack();
    if (!stack.length) return null;
    const origin = stack[stack.length - 1];
    const btn = App.h('button', {
      class: 'ref-return', type: 'button',
      onclick: () => {
        const s = loadStack(); const entry = s.pop(); saveStack(s);
        if (!entry) { btn.remove(); return; }
        if (entry.day === day) {
          btn.remove();
          window.scrollTo(0, entry.y || 0);
          const el = entry.refId != null
            ? body.querySelector('.ref-link[data-ref-id="' + entry.refId + '"]') : null;
          flash(el || Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
            .find(c => norm(c.textContent).includes(norm(entry.block || '').slice(0, 60))));
          if (s.length) {
            const again = mountReturn(day, body, revealAll, isHidden);
            if (again) document.body.append(again);
          }
        } else {
          try { sessionStorage.setItem(pendingKey, JSON.stringify(entry)); } catch (e) { /* ignore */ }
          location.hash = '#/day/' + entry.day + '?refreturn=1';
        }
      },
    }, 'بازگشت به مطلب اصلی' + (origin.day !== day ? ' · روز ' + App.fa(origin.day) : ''));
    return btn;
  }

  function openSheet(payload, originEl, day, body, revealAll, isHidden) {
    const App = root.App; const { h, fa } = App;
    const ref = payload.ref;
    const origin = {
      day, y: Math.round(window.scrollY),
      refId: originEl && originEl.dataset ? originEl.dataset.refId : null,
      refText: ref.text, block: (payload.sourceParagraph || '').slice(0, 160),
    };
    const tags = confidenceTags(payload.sourceParagraph);
    const content = h('div', { class: 'ref-sheet' });
    App.sheet(ref.text, content);

    function renderTarget(target) {
      content.innerHTML = '';
      const meta = [];
      if (ref.kind === 'article') meta.push((target.law ? lawLabel(target.law) : lawLabel(ref.law)) + ' · مادهٔ ' + fa(ref.article) + (ref.to ? ' تا ' + fa(ref.to) : ''));
      if (ref.kind === 'precedent') meta.push('رأی وحدت رویهٔ ' + fa(ref.number));
      if (ref.kind === 'advisory') meta.push('نظریهٔ مشورتی ' + fa(ref.number));
      if (ref.kind === 'day') meta.push('روز ' + fa(ref.day));
      content.append(
        h('p', { class: 'ref-meta' }, meta.join(' · ')),
        h('p', { class: 'ref-dest' }, 'روز ' + fa(target.day) + ' · ' + (target.heading || target.title || '')),
      );
      const registry = root.__EK_REF_REGISTRY || {}; const reg = (registry.docs || {})[ref.documentId];
      if (reg && (reg.d.length > 1 || (reg.t && reg.t.length))) {
        const days = reg.d.filter(d => d !== day);
        let line = 'کجاها آمده: ';
        if (days.length) line += 'در متن روزهای ' + days.slice(0, 12).map(fa).join('، ') + (days.length > 12 ? ' و ' + fa(days.length - 12) + ' روز دیگر' : '');
        if (reg.t && reg.t.length) line += (days.length ? '؛ ' : '') + 'در تست‌های روزهای ' + reg.t.slice(0, 12).map(fa).join('، ') + (reg.t.length > 12 ? ' و بیشتر' : '');
        content.append(h('p', { class: 'ref-meta' }, line));
      }
      const temporal = (registry.temporal || {})[String(ref.documentId || '').split(':')[0]];
      content.append(h('p', { class: 'ref-meta' }, temporal
        ? 'نسخهٔ زمانی: تصویب ' + temporal.enacted + ' (از سرتیتر متن فعلی)؛ اصلاح/لازم‌الاجرا/تنقیح: نامعلوم [حل‌نشده]'
        : 'نسخهٔ زمانی این مستند در نمونه تنقیح نشده است [حل‌نشده]؛ متن تاریخی و جاری جدا نگه داشته می‌شوند.'));
      if (tags.length) {
        content.append(h('p', { class: 'ref-warn' },
          'در متن مبدأ این ارجاع برچسب ' + tags.join(' ') + ' آمده است؛ نسبت یا نتیجهٔ آن قطعی جلوه داده نمی‌شود.'));
      }
      const ex = h('div', { class: 'ref-excerpt' }, 'در حال آوردن گزیدهٔ مبحث…');
      content.append(ex);
      App.getMd(target.day).then(md => {
        const text = excerptFor(md, target, ref);
        ex.innerHTML = '';
        ex.append(h('p', null, text));
        const exTags = confidenceTags(text).filter(t => !tags.includes(t));
        if (exTags.length) ex.append(h('p', { class: 'ref-warn' }, 'برچسب اطمینان در گزیده: ' + exTags.join(' ')));
      }).catch(() => { ex.textContent = 'گزیدهٔ مبحث بارگذاری نشد.'; });
      content.append(h('div', { class: 'row' },
        h('button', {
          class: 'btn pri', type: 'button',
          onclick: () => {
            const s = loadStack(); s.push(origin); saveStack(s);
            App.closeSheet();
            if (target.day === day) {
              scrollToTarget(body, target, ref, revealAll, isHidden);
              document.querySelectorAll('.ref-return').forEach(b => b.remove());
              const btn = mountReturn(day, body, revealAll, isHidden);
              if (btn) document.body.append(btn);
            } else {
              location.hash = '#/day/' + target.day + '?ref=1&refjump=' +
                encodeURIComponent(target.heading || '') + '&refanchor=' + encodeURIComponent(target.anchor || '');
            }
          },
        }, 'رفتن به مبحث کامل'),
        h('button', { class: 'btn', type: 'button', onclick: () => App.closeSheet() }, 'بستن'),
      ));
    }

    if (ref.status === 'choices') {
      content.append(h('p', { class: 'ref-warn' },
        'برای این ارجاع چند مقصد محتمل است؛ مقصد قطعی ساخته نشده است. یکی را انتخاب کنید:'));
      ref.choices.forEach(t => {
        content.append(h('button', {
          class: 'btn ref-choice', type: 'button', onclick: () => renderTarget(t),
        }, 'روز ' + fa(t.day) + ' · ' + (t.heading || '') + (t.law ? ' · ' + lawLabel(t.law) : '')));
      });
      content.append(h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => App.closeSheet() }, 'بستن')));
    } else {
      renderTarget(ref.target);
    }
  }

  /* اتصال به نمای روز: reader این را صدا می‌زند. */
  function prepare(day, q, body, revealAll, isHidden) {
    const App = root.App; if (!App) return null;
    const linked = decorate(body, day);
    body.addEventListener('click', ev => {
      const span = ev.target.closest && ev.target.closest('.ref-link');
      if (!span || !body.contains(span)) return;
      const payload = (body._refPayloads || [])[+span.dataset.refId];
      if (payload) { ev.preventDefault(); openSheet(payload, span, day, body, revealAll, isHidden); }
    });
    body.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const span = ev.target.closest && ev.target.closest('.ref-link');
      if (!span) return;
      const payload = (body._refPayloads || [])[+span.dataset.refId];
      if (payload) { ev.preventDefault(); openSheet(payload, span, day, body, revealAll, isHidden); }
    });
    document.querySelectorAll('.ref-return').forEach(b => b.remove());
    const returnBtn = mountReturn(day, body, revealAll, isHidden);
    if (returnBtn) document.body.append(returnBtn);

    const isRefNav = !!(q && (q.get('ref') || q.get('refreturn')));
    return {
      linked, isRefNav,
      restore() {
        if (q && q.get('refreturn')) {
          let entry = null;
          try { entry = JSON.parse(sessionStorage.getItem(pendingKey) || 'null'); sessionStorage.removeItem(pendingKey); } catch (e) { /* ignore */ }
          if (entry && entry.day === day) {
            window.scrollTo(0, entry.y || 0);
            const el = entry.refId != null
              ? body.querySelector('.ref-link[data-ref-id="' + entry.refId + '"]') : null;
            flash(el);
            return true;
          }
        }
        if (q && q.get('refjump')) {
          return scrollToTarget(body, { heading: q.get('refjump'), anchor: q.get('refanchor') || '' }, null, revealAll, isHidden);
        }
        return false;
      },
      cleanup() { document.querySelectorAll('.ref-return').forEach(b => b.remove()); },
    };
  }

  root.ReferenceLinks = { PILOT_DAYS, decorate, prepare, loadStack, saveStack };
})(typeof self !== 'undefined' ? self : globalThis);
