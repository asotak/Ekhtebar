/* exam.js — تمرین آزمون واقعی اختبار
   جلسهٔ نوشتاری روی کاغذ، پیدا کردن ماده در مجموعهٔ تمیز کانون، شبیه‌سازی شفاهی،
   کارنامهٔ تمرینی، دفتر خطا بر پایهٔ علت، برگهٔ پاسخ کادری، چک‌لیست روز آزمون و یادآوری پشتیبان.
   مبنای قواعد جلسه، دستورالعمل نوشتاری کانون وکلای دادگستری مرکز است که کاربر در ۲۰۲۶-۱۲-۱۵ داد
   (یک صفحه، بر پایهٔ آیین‌نامهٔ ۱۴۰۰؛ تاریخ صدور در PDF نیامده است). آن دستورالعمل تعداد سؤال،
   مدت جلسه و اندازهٔ کادر را مشخص نمی‌کند؛ پس هر پیش‌فرض عددی اینجا صریحاً «تمرینی» است، نه رسمی.
   منطق خالص در Node قابل تست است؛ رابط کاربری فارسی فقط در مرورگر ساخته می‌شود.
   دادهٔ تازه فقط زیر App.S.exam می‌نشیند و هیچ اسکیمای موجودی را تغییر نمی‌دهد. */
(function (root) {
  'use strict';

  /* ================= منطق خالص ================= */
  const DISCLAIMER = 'پاسخ نمونهٔ تحلیلی است؛ کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست.';
  const PRACTICE_NOTE = 'دستورالعمل نوشتاری کانون تعداد سؤال، مدت جلسه و اندازهٔ کادر را مشخص نکرده است؛ عددهای پیش‌فرض اینجا فقط تمرینی‌اند، نه رسمی.';
  const CAUSES = [
    { id: 'article-not-found', label: 'ماده را پیدا نکردم' },
    { id: 'rule-unknown', label: 'قاعده را نمی‌دانستم' },
    { id: 'wrong-application', label: 'کاربرد اشتباه قاعده' },
    { id: 'time', label: 'کمبود وقت' },
    { id: 'presentation', label: 'ارائه و خوانایی' },
    { id: 'cross-out', label: 'خط‌خوردگی' },
    { id: 'outside-box', label: 'بیرون کادر یا پشت برگه' },
    { id: 'uncertain-answer', label: 'پاسخ نامعین یا دوپهلو' },
    { id: 'illegible', label: 'ناخوانایی' },
    { id: 'qualifier-exception', label: 'قید یا استثنا را ندیدم' },
    { id: 'similar-institution', label: 'نهاد مشابه را انتخاب کردم' },
    { id: 'deadline-authority', label: 'مهلت یا مرجع صالح' },
    { id: 'misread', label: 'صورت مسئله را بد خواندم' },
  ];
  const CAUSE_IDS = CAUSES.map(c => c.id);
  const BACKUP_INTERVAL_DAYS = 7;
  const DAY_MS = 86400000;

  const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
  function digits(s) {
    return String(s == null ? '' : s).replace(/[۰-۹]/g, c => FA.indexOf(c)).replace(/[٠-٩]/g, c => AR.indexOf(c));
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function clampInt(v, lo, hi, fallback) {
    const n = Math.round(Number(digits(v)));
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }
  /* نمرهٔ معتبر از ۲۰؛ خالی یا بیرون از بازه یعنی «نداریم»، نه صفر. */
  function scoreOrNull(v) {
    if (v == null || v === '') return null;
    const n = Number(digits(v).replace('٫', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 20) return null;
    return round2(n);
  }
  /* میانگین هر درس طبق دستورالعمل: وزن نوشتاری ۳ و شفاهی ۱؛ فقط وقتی هر دو باشند. */
  function weightedLesson(written, oral) {
    const w = scoreOrNull(written), o = scoreOrNull(oral);
    if (w == null || o == null) return null;
    return round2((3 * w + o) / 4);
  }
  /* کارنامهٔ تمرینی هفت درس. قبولی در دستورالعمل: دست‌کم ۱۰ از ۲۰ در دست‌کم پنج درس
     و معدل کل ۱۲ از ۲۰. معدل کل فقط با کامل بودن هر هفت درس حساب می‌شود تا عدد ناقص
     جای معدل واقعی را نگیرد؛ میانگین درس‌های کامل جدا و با برچسب ناقص برگردانده می‌شود. */
  function reportCard(lessons, scores) {
    scores = scores || {};
    const rows = (lessons || []).map(l => {
      const id = typeof l === 'string' ? l : l.id;
      const s = scores[id] || {};
      const written = scoreOrNull(s.written), oral = scoreOrNull(s.oral);
      const weighted = weightedLesson(written, oral);
      return {
        id, name: (l && l.name) || id, written, oral, weighted,
        complete: weighted != null,
        atLeast10: weighted == null ? null : weighted >= 10,
      };
    });
    const done = rows.filter(r => r.complete);
    const count10 = done.filter(r => r.weighted >= 10).length;
    const allComplete = rows.length > 0 && done.length === rows.length;
    const overall = allComplete ? round2(done.reduce((s, r) => s + r.weighted, 0) / done.length) : null;
    return {
      rows,
      completeCount: done.length,
      total: rows.length,
      allComplete,
      count10,
      fiveAtLeast10: count10 >= 5,
      overall,
      overallAtLeast12: overall == null ? null : overall >= 12,
      partialAverage: done.length && !allComplete ? round2(done.reduce((s, r) => s + r.weighted, 0) / done.length) : null,
      passing: allComplete ? (count10 >= 5 && overall >= 12) : null,
    };
  }
  function sessionScore(scores) {
    const vals = (scores || []).map(scoreOrNull);
    if (!vals.length || vals.some(v => v == null)) return null;
    return round2(vals.reduce((s, v) => s + v, 0) / vals.length);
  }

  /* ---------- انتخاب سؤال جلسه ----------
     اول سؤال واقعی همان درس (دارای پاسخ نمونه در اولویت)، و فقط اگر سؤال واقعی
     به اندازهٔ خواسته‌شده نباشد، پرونده و تمرین تحلیلی با برچسب روشن «جایگزین تمرینی».
     موارد تکراری یک روز با تیتر یکسان یک بار شمرده می‌شوند. */
  function dedupePool(pool) {
    const seen = new Set(), out = [];
    (pool || []).forEach(w => {
      const k = w.stableId || (w.day + '|' + w.kind + '|' + String(w.title || w.id).trim());
      if (seen.has(k)) return;
      seen.add(k); out.push(w);
    });
    return out;
  }
  function shuffled(arr, rand) {
    const a = arr.slice(), r = typeof rand === 'function' ? rand : Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function selectQuestions(pool, opts) {
    opts = opts || {};
    const count = clampInt(opts.count, 1, 20, 5);
    // موردی که پاسخ جدا ندارد و تیترش از پاسخ می‌گوید (پاسخنامه، سؤال و پاسخ نمونه، پرونده با پاسخ)
    // پاسخ را داخل صورت سؤال دارد و به جلسه نمی‌آید تا پاسخ لو نرود.
    const mine = dedupePool((pool || []).filter(w => (!opts.courseId || w.course === opts.courseId) &&
      !(!w.a && /پاسخ/.test(w.title || ''))));
    const tiers = [
      mine.filter(w => w.kind === 'real' && w.a),
      mine.filter(w => w.kind === 'real' && !w.a),
      mine.filter(w => w.kind === 'case' && w.a),
      mine.filter(w => w.kind !== 'real' && !(w.kind === 'case' && w.a)),
    ];
    const realAvailable = tiers[0].length + tiers[1].length;
    const items = [];
    tiers.forEach((tier, ti) => {
      if (items.length >= count) return;
      shuffled(tier, opts.rand).forEach(w => {
        if (items.length < count) items.push(Object.assign({}, w, { fallback: ti >= 2 }));
      });
    });
    return {
      items, requested: count, realAvailable,
      usedFallback: items.some(w => w.fallback),
      noReal: realAvailable === 0,
      shortfall: Math.max(0, count - items.length),
    };
  }

  /* نگهبان صورت سؤال: اگر راهنمای پاسخ داخل متن سؤال مانده باشد، پیش از جلسه جدا می‌شود
     و فقط پس از پایان، در جای پاسخ نمونه می‌نشیند. */
  function safeItem(item) {
    if (!item || !item.prompt) return item;
    const lines = String(item.prompt).split('\n');
    const at = lines.findIndex(l => /^\s*(?:\*\*)?(?:راهنمای پاسخ|پاسخ تحلیلی|پاسخ مستدل|پاسخ نمونه|پاسخ\s*[:ـ—–-])/.test(l));
    if (at <= 0) return item;
    return Object.assign({}, item, {
      prompt: lines.slice(0, at).join('\n').trim(),
      answer: item.answer || lines.slice(at).join('\n').trim(),
    });
  }

  /* ---------- وضعیت جلسه: پاسخ فقط پس از پایان ---------- */
  function createSession(kind, meta) {
    return Object.assign({ kind: kind || 'written', phase: 'setup' }, meta || {});
  }
  function startSession(s, now) {
    if (!s || s.phase !== 'setup') return s;
    return Object.assign({}, s, { phase: s.kind === 'oral' ? 'thinking' : 'running', startedAt: now || Date.now() });
  }
  function advanceOral(s, now) {
    if (!s || s.kind !== 'oral') return s;
    if (s.phase === 'thinking') return Object.assign({}, s, { phase: 'speaking', speakingAt: now || Date.now() });
    if (s.phase === 'speaking') return endSession(s, now);
    return s;
  }
  function endSession(s, now) {
    if (!s || s.phase === 'ended' || s.phase === 'setup') return s;
    return Object.assign({}, s, { phase: 'ended', endedAt: now || Date.now() });
  }
  function answersVisible(s) { return !!s && s.phase === 'ended'; }
  function sessionLocked(s) { return !!s && ['running', 'thinking', 'speaking'].includes(s.phase); }
  /* جلسهٔ شفاهی ماندگار با ساعت دیواری پیش می‌رود، نه با باز بودن صفحه:
     اگر هنگام بازبارگذاری یا غیبت، فکر کردن تمام شده باشد، گفتن از همان لحظهٔ پایان فکر کردن
     حساب می‌شود و اگر هر دو گذشته باشند جلسه پایان‌یافته و آمادهٔ نمره است. */
  function oralStatus(active, now) {
    if (!active || !active.item || !['thinking', 'speaking', 'ended'].includes(active.phase)) return null;
    now = now || Date.now();
    const a = Object.assign({}, active);
    if (a.phase === 'ended') return a;
    if (a.phase === 'thinking' && now >= a.phaseEndsAt) {
      a.speakingAt = a.phaseEndsAt;
      a.phase = 'speaking';
      a.phaseEndsAt = a.speakingAt + clampInt(a.speakMin, 1, 30, 5) * 60000;
    }
    if (a.phase === 'speaking' && now >= a.phaseEndsAt) {
      a.phase = 'ended';
      a.endedAt = a.phaseEndsAt;
    }
    return a;
  }

  /* یک جلسهٔ فعال بیشتر نمی‌شود: نوشتاری یا شفاهی، حتی اگر وقتش گذشته و هنوز نمره نگرفته باشد.
     جلسهٔ قبلی باید نمره بگیرد، لغو یا کنار گذاشته شود تا جلسهٔ تازه شروع شود. */
  function blockingSession(exam, kind) {
    if (!exam) return null;
    if (kind !== 'written' && exam.activeWritten) return 'written';
    if (kind !== 'oral' && exam.activeOral) return 'oral';
    return null;
  }

  /* ---------- دفتر خطا ---------- */
  function makeErrorEntry(input, now, id) {
    input = input || {};
    if (!CAUSE_IDS.includes(input.cause)) return null;
    return {
      id: id || ((now || Date.now()).toString(36) + Math.random().toString(36).slice(2, 6)),
      ts: now || Date.now(),
      source: input.source || 'written',
      cause: input.cause,
      course: input.course || null,
      day: input.day == null ? null : +input.day,
      ref: input.ref == null ? null : String(input.ref),
      legacyRef: input.legacyRef == null ? null : String(input.legacyRef),
      title: String(input.title || '').slice(0, 160),
      score: scoreOrNull(input.score),
      elapsedMs: Number.isFinite(+input.elapsedMs) && input.elapsedMs != null ? +input.elapsedMs : null,
      note: String(input.note || '').slice(0, 300),
    };
  }
  function filterErrors(entries, opts) {
    opts = opts || {};
    return (entries || []).filter(e =>
      (!opts.cause || e.cause === opts.cause) &&
      (!opts.source || e.source === opts.source) &&
      (!opts.course || e.course === opts.course))
      .slice().sort((a, b) => b.ts - a.ts);
  }
  /* خوراک صف مرور موجود، با همان کلید و اسکیمای قبلی ({t,day,ref}):
     نوشتاری و شفاهی به تمرین نوشتن، تست به همان تست، و تمرین ماده به بخش همان روز. */
  function reviewTarget(entry) {
    if (!entry || entry.day == null) return null;
    if ((entry.source === 'written' || entry.source === 'oral') && entry.ref) {
      return { key: 'w:' + entry.ref, item: { t: 'w', day: entry.day, ref: entry.ref, legacyRef: entry.legacyRef || null } };
    }
    if (entry.source === 'quiz' && entry.ref) {
      return { key: String(entry.ref).startsWith('qv1-') ? 'q:' + entry.ref : 'q:' + entry.day + ':' + entry.ref, item: { t: 'q', day: entry.day, ref: entry.ref, legacyRef: entry.legacyRef || null } };
    }
    if (entry.source === 'drill') {
      const ref = entry.ref || entry.title;
      if (!ref) return null;
      return { key: 's:' + entry.day + ':' + ref, item: { t: 's', day: entry.day, ref } };
    }
    return null;
  }

  /* ---------- بیرون کشیدن ماده‌ها از متن موجود ----------
     فقط دو شکل مطمئن: خط ماده با برجسته‌سازی یا نشانهٔ جداکننده در آغاز خط، و سرتیتر ماده.
     جدول‌ها و اشارهٔ وسط نثر («ماده ۲۱۲ می‌گوید…») عمداً وارد نمی‌شوند. */
  function stripMd(s) {
    return String(s || '').replace(/\*\*|__|`/g, '').replace(/^\s*>\s*/, '').trim();
  }
  function extractArticles(md, day) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [], seen = new Set();
    let heading = '';
    // نکته، تله و تحلیل جزوه متن ماده نیست: نقل‌قول حاشیه‌ای، خط نکته/دام/تضاد و خلاصهٔ مواد دیگر
    // ادامهٔ ماده را همان‌جا می‌برد؛ فهرست بندها و تبصره‌ها می‌مانند.
    const isNoteLine = (l, buf) => {
      const t = l.replace(/^\s*>\s*/, '');
      if (/^\s*\*\*مواد\s/.test(t) || /^\s*(?:🔑|⚖️|⚠️|💡|📌|❗)/.test(t) ||
        /^\s*(?:[-*]\s*)?(?:\*\*)?(?:نکته|تله|دام|تضاد|هشدار)(?:\s+[^:：]{0,24})?[:：]/.test(t)) return true;
      // نقل‌قول پس از متن کامل ماده، نکتهٔ جزوه است؛ اما اگر ماده فقط سرتیتر یا برچسب داشته باشد،
      // همان نقل‌قول متن قانون است و باید بماند.
      return /^\s*>/.test(l) && (buf || []).some(x => !/^\s*>/.test(x) && x.trim().length > 45);
    };
    function push(article, text, head) {
      const t = String(text || '').trim();
      if (!article || t.length < 25) return;
      const k = article + '|' + (head || '');
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ day: +day, article, heading: head || '', text: t.slice(0, 1600) });
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const hm = /^(#{1,6})\s+(.*)$/.exec(line);
      if (hm) {
        const text = stripMd(hm[2]);
        if (hm[1].length <= 3) heading = text;
        const am = /^(?:\d+-\d+\.\s*)?ماده[ٔه]?\s*(\d{1,4})(?!\d)/.exec(digits(text));
        if (am && hm[1].length >= 3) {
          const buf = [];
          for (let j = i + 1; j < lines.length; j++) {
            if (/^#{1,6}\s/.test(lines[j]) || /^\s*\*\*ماده/.test(lines[j]) || /^\s*\|/.test(lines[j]) || isNoteLine(lines[j], buf)) break;
            if (/^\s*$/.test(lines[j]) && buf.length) break;
            if (!/^\s*$/.test(lines[j])) buf.push(lines[j]);
          }
          push(+am[1], buf.join('\n'), text);
        }
        continue;
      }
      if (/^\s*\|/.test(line) || /^\s*>/.test(line)) continue;
      const d = digits(line);
      const m = /^\s*\*\*ماده[ٔه]?\s*(\d{1,4})(?!\d)/.exec(d) ||
        /^\s*ماده[ٔه]?\s*(\d{1,4})(?!\d)\s*(?:[ـ—–\-:]|\*\*)/.exec(d);
      if (!m) continue;
      const buf = [line];
      for (let j = i + 1; j < lines.length; j++) {
        if (/^\s*$/.test(lines[j]) || /^#{1,6}\s/.test(lines[j]) || /^\s*\*\*ماده/.test(lines[j]) || /^\s*\|/.test(lines[j]) || isNoteLine(lines[j], buf)) break;
        buf.push(lines[j]);
      }
      push(+m[1], buf.join('\n'), heading);
    }
    return out;
  }

  /* ---------- روز ۱۳۳: بخش‌های مطالعه از روی سرتیترها ----------
     شماره‌گذاری ۱۷۸ واحد و برنامه‌ریز دست نمی‌خورد؛ فقط نمایش همان روز بخش‌بندی می‌شود.
     اگر سرتیترهای نشانه پیدا نشوند، فهرست خالی برمی‌گردد و رابط فقط یادداشت نشان می‌دهد. */
  function day133Parts(headings) {
    const hs = (headings || []).filter(h => h.level <= 3);
    const find = re => hs.find(h => re.test(digits(h.text).trim()));
    const marks = [
      null,
      find(/^بخش مطالعهٔ 2 از 4/),
      find(/^بخش مطالعهٔ 3 از 4/),
      find(/^بخش مطالعهٔ 4 از 4/),
      hs.find(h => h.level === 2 && /^7\./.test(digits(h.text).trim())),
    ];
    if (marks.slice(1).some(x => !x)) return [];
    const titles = [
      'سازمان، صلاحیت و ضابطان نظامی (مواد ۵۷۱ تا ۶۱۳)',
      'تحقیق، رسیدگی، اعتراض و اجرای نظامی (مواد ۶۱۴ تا ۶۴۸)',
      'دادرسی الکترونیکی و جرایم رایانه‌ای (مواد ۶۴۹ تا ۶۸۷)',
      'اشخاص حقوقی، مقررات پایانی، مقایسه‌ها، دام‌ها و رویه (مواد ۶۸۸ تا ۶۹۹)',
      'سؤال واقعی، تست، پرونده، مرور سریع و پاسخنامه',
    ];
    return titles.map((title, i) => ({
      n: i + 1, title,
      fromText: marks[i] ? marks[i].text : null,
      toText: i + 1 < marks.length && marks[i + 1] ? marks[i + 1].text : null,
    }));
  }

  /* ---------- پشتیبان: یادآوری، ساخت و بازیابی ---------- */
  function backupDue(meta, now) {
    meta = meta || {}; now = now || Date.now();
    if (meta.snoozeUntil && now < meta.snoozeUntil) return false;
    if (!meta.lastBackupAt) return true;
    return now - meta.lastBackupAt >= BACKUP_INTERVAL_DAYS * DAY_MS;
  }
  function snoozeBackup(meta, days, now) {
    return Object.assign({}, meta || {}, { snoozeUntil: (now || Date.now()) + clampInt(days, 1, 30, 3) * DAY_MS });
  }
  function backupPayload(parts, at) {
    parts = parts || {};
    const version = (typeof root !== 'undefined' && root.AppVersion) || {};
    return {
      app: 'ekhtebar', v: 2, backupFormat: version.backupFormat || 1,
      appVersion: version.app || null, at: at || Date.now(), contentVersion: parts.contentVersion || null,
      state: parts.state, topicState: parts.topicState,
      studyPlan: parts.studyPlan, extra: parts.extra || {},
    };
  }
  /* بازیابی: همان سازگاری قبلی با پشتیبان‌های کهنه (بدون topicState و studyPlan)؛
     از extra فقط کلیدهای روزهای واردشده (x:) پذیرفته می‌شود تا فایل دست‌کاری‌شده
     نتواند کلید دیگری از انباره را بازنویسی کند. */
  function restoreBackupData(j) {
    if (!j || j.app !== 'ekhtebar' || !j.state || typeof j.state !== 'object' || Array.isArray(j.state)) {
      throw new Error('فایل پشتیبان معتبر نیست');
    }
    const currentFormat = ((typeof root !== 'undefined' && root.AppVersion) || {}).backupFormat || 1;
    if (j.backupFormat != null && (!Number.isInteger(j.backupFormat) || j.backupFormat < 1 || j.backupFormat > currentFormat)) {
      throw new Error('قالب این پشتیبان از نسخهٔ فعلی برنامه تازه‌تر است؛ اول برنامه را به‌روز کن');
    }
    const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
    const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
    // اعتبارسنجی ساختار؛ شکل خراب نباید بعداً در نما منفجر شود.
    const st = j.state;
    for (const k of ['settings', 'read', 'study', 'att', 'rev', 'wr', 'marks', 'act', 'extra', 'courses', 'final', 'archive', 'learning']) {
      if (st[k] != null && !isObj(st[k])) throw new Error('فایل پشتیبان معتبر نیست: ' + k);
    }
    if (st.archive != null) {
      for (const k of ['att', 'rev', 'wr', 'topics']) {
        if (st.archive[k] != null && !isObj(st.archive[k])) throw new Error('فایل پشتیبان معتبر نیست: archive.' + k);
      }
      if (st.archive.learning != null && !Array.isArray(st.archive.learning)) {
        throw new Error('فایل پشتیبان معتبر نیست: archive.learning');
      }
      if (st.archive.reviewQueues != null && !Array.isArray(st.archive.reviewQueues)) {
        throw new Error('فایل پشتیبان معتبر نیست: archive.reviewQueues');
      }
    }
    if (st.ann != null && (!Array.isArray(st.ann) || st.ann.some(a => !isObj(a) || typeof a.quote !== 'string'))) throw new Error('فایل پشتیبان معتبر نیست: ann');
    if (st.settings != null) {
      const sg = st.settings;
      if (sg.fs != null && !(+sg.fs >= 13 && +sg.fs <= 26)) throw new Error('فایل پشتیبان معتبر نیست: settings.fs');
      if (sg.theme != null && !['auto', 'light', 'dark'].includes(sg.theme)) throw new Error('فایل پشتیبان معتبر نیست: settings.theme');
      if (sg.cap != null && !(+sg.cap >= 5 && +sg.cap <= 300)) throw new Error('فایل پشتیبان معتبر نیست: settings.cap');
    }
    if (st.exam != null && !isObj(st.exam)) throw new Error('فایل پشتیبان معتبر نیست: exam');
    const extra = {};
    Object.keys(j.extra || {}).forEach(k => {
      const m = /^x:(\d{1,3})$/.exec(String(k));
      const v = j.extra[k];
      if (m && +m[1] >= 1 && +m[1] <= 999 && isObj(v) && typeof v.md === 'string' && v.md.length <= 2 * 1024 * 1024) extra[k] = clone(v);
    });
    return {
      state: clone(j.state),
      // نبودن زیرحالت در پشتیبان کهنه یعنی «فعلی را نگه دار»، نه پاک‌کردن.
      topicState: j.topicState && j.topicState.schemaVersion === 1 && isObj(j.topicState.topics)
        ? clone(j.topicState) : null,
      studyPlan: isObj(j.studyPlan) ? clone(j.studyPlan) : null,
      extra,
      // پشتیبان قدیمی backupFormat ندارد و v آن ۱ یا ۲ است؛ هر دو پذیرفته می‌شوند.
      backupFormat: j.backupFormat || null,
      appVersion: j.appVersion || null,
      contentVersion: j.contentVersion || null,
      at: j.at || null,
    };
  }

  /* ---------- چک‌لیست روز آزمون، از دستورالعمل نوشتاری کانون ---------- */
  const CHECKLIST = [
    { id: 'card', text: 'کارت ورود را سه روز پیش از آزمون بگیر و مشخصات و محل برگزاری را همان موقع بررسی کن.' },
    { id: 'door', text: 'درِ جلسه ۳۰ دقیقه پیش از ساعت مقرر بسته می‌شود؛ طوری حرکت کن که زودتر از آن برسی.' },
    { id: 'absence', text: 'غیبت در شروع هر درس یعنی نمرهٔ صفر همان درس.' },
    { id: 'docs', text: 'اصل پروانهٔ معتبر کارآموزی، اصل کارت ملی و کارت ورود را در هر جلسه همراه داشته باش.' },
    { id: 'collection', text: 'فقط مجموعهٔ قوانین داده‌شده از سوی کانون را بیاور، بدون شرح و بدون حاشیه‌نویسی.' },
    { id: 'prohibited', text: 'تلفن، یادداشت، کتاب و هر وسیلهٔ اضافه نیاور؛ داشتنشان تخلف است، چه استفاده بشود چه نشود. ردوبدل کتاب و یادداشت هم ممنوع است.' },
    { id: 'box', text: 'هر پاسخ فقط داخل کادر همان سؤال نوشته شود؛ حاشیه، بیرون کادر و پشت برگه اعتبار ندارد.' },
    { id: 'pen', text: 'فقط خودکار آبی یا مشکی.' },
    { id: 'marks', text: 'هیچ نشانهٔ شناسایی یا علامت اضافی در پاسخ ننویس.' },
    { id: 'writing', text: 'پاسخ مشخص و قطعی، روشن وابسته به هر سؤال و بخش آن، خوانا و بدون خط‌خوردگی باشد؛ بخش خط‌خورده حتی اگر درست باشد نمره نمی‌گیرد. پیش از نوشتن، طرح پاسخ را ببند.' },
  ];
  const CHECKLIST_NOTE = 'این فهرست از دستورالعمل نوشتاری اختبار کانون وکلای دادگستری مرکز برداشته شده است؛ PDF آن تاریخ صدور ندارد، پس پیش از آزمون حتماً اطلاعیهٔ جاری کانون را دوباره بررسی کن.';

  function emptyExam() {
    return { v: 1, sessions: [], oral: [], drills: [], errors: [], scores: {}, backup: {}, checklist: {}, activeWritten: null, activeOral: null };
  }
  function normalizeExam(raw) {
    // درجا نرمال می‌شود تا ارجاع‌هایی که نمای باز گرفته است از دادهٔ زنده جدا نیفتند.
    const e = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const def = emptyExam();
    Object.keys(def).forEach(k => { if (!(k in e)) e[k] = def[k]; });
    ['sessions', 'oral', 'drills', 'errors'].forEach(k => { if (!Array.isArray(e[k])) e[k] = []; });
    ['scores', 'backup', 'checklist'].forEach(k => { if (!e[k] || typeof e[k] !== 'object' || Array.isArray(e[k])) e[k] = {}; });
    if (e.activeWritten && (!Array.isArray(e.activeWritten.items) || !e.activeWritten.items.length)) e.activeWritten = null;
    if (e.activeOral && (!e.activeOral.item || !e.activeOral.item.id || e.activeOral.item.day == null ||
      !['thinking', 'speaking', 'ended'].includes(e.activeOral.phase) || !Number.isFinite(+e.activeOral.phaseEndsAt))) e.activeOral = null;
    e.v = 1;
    return e;
  }

  const Pure = {
    DISCLAIMER, PRACTICE_NOTE, CAUSES, CAUSE_IDS, CHECKLIST, CHECKLIST_NOTE,
    BACKUP_INTERVAL_DAYS, digits, clampInt, scoreOrNull, weightedLesson, reportCard, sessionScore,
    dedupePool, selectQuestions, safeItem, createSession, startSession, advanceOral, endSession,
    answersVisible, sessionLocked, oralStatus, blockingSession, makeErrorEntry, filterErrors, reviewTarget,
    extractArticles, day133Parts, backupDue, snoozeBackup, backupPayload, restoreBackupData,
    emptyExam, normalizeExam,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pure;
  root.ExamPure = Pure;

  /* ================= رابط کاربری ================= */
  if (typeof window === 'undefined' || !window.App) return;
  const App = window.App;
  const { h, fa } = App;
  const KIND = { real: 'سؤال واقعی', case: 'پروندهٔ فرضی', analytic: 'تمرین تحلیلی' };
  const SOURCE = { written: 'جلسهٔ نوشتاری', oral: 'شفاهی', drill: 'پیدا کردن ماده', quiz: 'تست' };

  App.examState = function () {
    App.S.exam = normalizeExam(App.S.exam);
    return App.S.exam;
  };
  const lessons = () => App.COURSES.filter(c => c.from);
  const faNum = n => n == null ? '—' : fa(String(n).replace('.', '٫'));
  const fmtClock = sec => {
    sec = Math.max(0, Math.round(sec));
    return fa(String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'));
  };
  const dateOf = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  App.dateOfTs = dateOf;
  App.realAnswerDisclaimer = () => h('p', { class: 'exam-disclaimer' }, DISCLAIMER);

  function allWritten() {
    const out = [];
    App.idx.forEach(m => (m.written || []).forEach(w =>
      out.push(Object.assign({ day: m.day, dayTitle: m.title, course: App.courseOf(m.day) }, w))));
    return out;
  }
  async function loadItems(picked) {
    const items = [];
    for (const w of picked) {
      if (w.prompt) { items.push(safeItem(Object.assign({}, w))); continue; } // snapshot جلسه
      const p = await App.getParsed(w.day);
      const it = p.written.find(x => (w.stableId && x.stableId === w.stableId) || x.id === w.id);
      if (it) items.push(safeItem(Object.assign({}, it, { course: w.course || App.courseOf(w.day), fallback: !!w.fallback })));
      else items.push({ id: w.id, stableId: w.stableId || null, day: w.day, kind: w.kind || 'case', course: w.course || App.courseOf(w.day),
        fallback: !!w.fallback, title: w.title || '', missing: true,
        prompt: 'متن این سؤال در محتوای فعلی پیدا نشد؛ جلسه حذف نشده است. پاسخ کاغذی را نگه دار و پس از بازیابی محتوا نمره بده.', answer: '' });
    }
    return items;
  }
  const snapshotItem = it => ({ id: it.id, stableId: it.stableId, day: it.day, kind: it.kind, course: it.course,
    fallback: !!it.fallback, title: it.title, prompt: it.prompt, answer: it.answer || '', answerHead: it.answerHead || '' });
  function lessonSelect(value) {
    const sel = h('select', null, lessons().map(c => h('option', { value: c.id, selected: c.id === value ? true : null }, c.name)));
    return sel;
  }
  function causeSelect(value, emptyLabel) {
    return h('select', null,
      h('option', { value: '' }, emptyLabel || 'بدون ثبت خطا'),
      CAUSES.map(c => h('option', { value: c.id, selected: c.id === value ? true : null }, c.label)));
  }
  function scoreInput(value) {
    return h('input', { type: 'number', min: 0, max: 20, step: 0.25, inputmode: 'decimal', value: value == null ? '' : value, placeholder: 'از ۲۰' });
  }
  /* ثبت خطا + خوراک صف مرور موجود با همان کلید و اسکیمای قبلی */
  App.addExamError = function (input) {
    const entry = makeErrorEntry(input, Date.now(), App.uid());
    if (!entry) return null;
    const E = App.examState();
    E.errors.push(entry);
    const target = reviewTarget(entry);
    if (target && App.addReview) {
      const due = App.addDays(App.today(), 1);
      if (!App.addReview(target.key, target.item, due) && App.S.rev[target.key]) App.S.rev[target.key].due = due;
    }
    App.save();
    return entry;
  };
  /* انتخاب علت خطای تست، برای استفاده در quiz.js پس از نمایش پاسخ */
  App.errorCausePicker = function (input) {
    const sel = causeSelect('', 'علت خطا را انتخاب کن');
    const btn = h('button', { class: 'btn sm', type: 'button', onclick: () => {
      if (!sel.value) { App.toast('اول علت خطا را انتخاب کن'); return; }
      App.addExamError(Object.assign({}, input, { cause: sel.value }));
      sel.disabled = true; btn.disabled = true; btn.textContent = 'در دفتر خطا ثبت شد';
    } }, 'ثبت در دفتر خطا');
    return h('div', { class: 'exam-cause row' }, sel, btn);
  };

  /* قفل جلسه: ناوبری، منو و جست‌وجو داخل برنامه تا پایان جلسه در دسترس نیستند.
     main.js هم تا وقتی قفل روشن است هیچ مسیر دیگری را نمایش نمی‌دهد. */
  function warnUnload(ev) { ev.preventDefault(); ev.returnValue = ''; }
  function lockUI() {
    App.examLocked = true;
    App.examLockedHash = location.hash;
    document.body.classList.add('exam-locked');
    addEventListener('beforeunload', warnUnload);
  }
  function unlockUI() {
    App.examLocked = false;
    App.examLockedHash = null;
    document.body.classList.remove('exam-locked');
    removeEventListener('beforeunload', warnUnload);
  }
  App.unlockExam = unlockUI;

  function hubCard(href, title, text) {
    return h('a', { class: 'li big', href }, h('span', { class: 'lt' }, h('b', null, title), h('small', null, text)), h('span', { class: 'mut' }, '←'));
  }
  function examHub(el) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'تمرین آزمون واقعی'),
      h('p', { class: 'mut' }, 'تمرین با قواعد جلسهٔ واقعی: پاسخ دست‌نویس داخل کادر، فقط مجموعهٔ تمیز کانون، و نمره‌ای که خودت به خودت می‌دهی. ' + PRACTICE_NOTE));
    if (E.activeWritten) el.append(h('div', { class: 'card exam-warn' }, h('b', null, 'یک جلسهٔ نوشتاری نیمه‌تمام داری'),
      h('p', { class: 'mut' }, App.course(E.activeWritten.course).name + ' · با باز کردن جلسه، همان سؤال‌ها و زمان باقی‌مانده برمی‌گردند.'),
      h('a', { class: 'btn pri', href: '#/exam/written' }, 'ادامهٔ جلسه')));
    if (E.activeOral) el.append(h('div', { class: 'card exam-warn' }, h('b', null, 'یک شفاهی نیمه‌تمام داری'),
      h('p', { class: 'mut' }, App.course(E.activeOral.course).name + ' · با باز کردن شفاهی، همان سؤال و زمان باقی‌مانده یا نمره‌دهی برمی‌گردد.'),
      h('a', { class: 'btn pri', href: '#/exam/oral' }, 'ادامهٔ شفاهی')));
    el.append(
      hubCard('#/exam/written', 'جلسهٔ نوشتاری واقعی', 'یک درس، سؤال واقعی اگر باشد، ساعت‌شمار و پاسخ روی کاغذ؛ پاسخ نمونه فقط پس از پایان.'),
      hubCard('#/exam/drill', 'پیدا کردن ماده', 'ماده را زمان‌دار در مجموعهٔ تمیز کانون پیدا کن؛ متن تا وقتی پیدا نکرده‌ای پنهان است.'),
      hubCard('#/exam/oral', 'شبیه‌سازی شفاهی', 'یک سؤال، زمان فکر کردن، زمان پاسخ گفتن، بعد پاسخ نمونه و خودنمره.'),
      hubCard('#/exam/report', 'کارنامهٔ تمرینی', 'هفت درس با وزن نوشتاری ۳ و شفاهی ۱، آستانهٔ پنج درسِ دست‌کم ۱۰ و معدل ۱۲.'),
      hubCard('#/exam/errors', 'دفتر خطا بر پایهٔ علت', fa(E.errors.length) + ' خطای ثبت‌شده؛ هر خطا به صف مرور هم می‌رود.'),
      hubCard('#/exam/sheet', 'برگهٔ پاسخ کادری A4', 'برگهٔ چاپی تمرین، با تعداد کادر دلخواه و بدون هیچ نشانهٔ شناسایی داخل کادرها.'),
      hubCard('#/exam/checklist', 'چک‌لیست روز آزمون', 'کارت ورود، بسته شدن در، مدارک، مجموعهٔ تمیز و قواعد نوشتن.'));
    el.append(h('p', { class: 'mut' }, 'جلسه‌های نوشتاری ثبت‌شده: ' + fa(E.sessions.length) + ' · شفاهی: ' + fa(E.oral.length) + ' · تمرین ماده: ' + fa(E.drills.length)));
  }

  /* ---------- جلسهٔ نوشتاری واقعی ---------- */
  function answerBlock(it) {
    const box = h('div', { class: 'ans' }, h('b', null, 'پاسخ نمونهٔ تحلیلی'), App.realAnswerDisclaimer());
    if (it.answer) box.append(h('article', { class: 'md', html: App.mdToHtml(it.answer) }));
    else box.append(h('p', { class: 'mut' }, 'برای این مورد پاسخ نمونهٔ جدا در متن نیامده و راهنمایش در بخش دیگری از همان روز است.'),
      h('a', { class: 'btn sm', href: '#/day/' + it.day + '?j=' + encodeURIComponent(it.answerHead || it.title) },
        it.answerHead ? 'رفتن به «' + it.answerHead.slice(0, 40) + '» در روز ' + fa(it.day) : 'باز کردن روز ' + fa(it.day)));
    return box;
  }
  function kindLabel(it) {
    const label = KIND[it.kind] || 'تمرین'; return it.fallback ? 'جایگزین تمرینی · ' + label + ' (سؤال واقعی کافی برای این درس در جزوه نیست)' : label;
  }

  function blockedView(el, blocking) {
    const written = blocking === 'written';
    el.append(h('h1', { class: 'ph' }, written ? 'اول جلسهٔ نوشتاری را تمام کن' : 'اول شفاهی را تمام کن'),
      h('div', { class: 'card exam-warn' },
        h('b', null, written ? 'یک جلسهٔ نوشتاری نیمه‌تمام داری' : 'یک شفاهی نیمه‌تمام داری'),
        h('p', { class: 'mut' }, 'هم‌زمان دو جلسهٔ فعال نمی‌شود، حتی اگر وقت جلسهٔ قبلی گذشته و هنوز نمره نگرفته باشد. اول همان را نمره بده، لغو کن یا کنار بگذار.'),
        h('a', { class: 'btn pri', href: written ? '#/exam/written' : '#/exam/oral' }, written ? 'ادامهٔ جلسهٔ نوشتاری' : 'ادامهٔ شفاهی')));
  }

  async function writtenView(el) {
    const E = App.examState();
    if (E.activeWritten) {
      const active = E.activeWritten;
      const items = await loadItems(active.items);
      if (!items.length) { E.activeWritten = null; App.save(); }
      else if (Date.now() < active.endsAt) return runWritten(el, active, items);
      else return scoreWritten(el, active, items);
    }
    if (blockingSession(E, 'written')) return blockedView(el, 'oral');
    el.append(h('h1', { class: 'ph' }, 'جلسهٔ نوشتاری واقعی'),
      h('p', { class: 'mut' }, 'هر جلسه فقط یک درس است، مثل جلسهٔ واقعی. سؤال واقعی همان درس در اولویت است و اگر به اندازهٔ خواسته‌شده نباشد، پرونده یا تمرین تحلیلی با برچسب روشن «جایگزین تمرینی» می‌آید.'),
      h('p', { class: 'exam-disclaimer' }, PRACTICE_NOTE));
    const cSel = lessonSelect(lessons()[0].id);
    const nIn = h('input', { type: 'number', min: 1, max: 10, value: 5 });
    const mIn = h('input', { type: 'number', min: 5, max: 300, value: 90 });
    const avail = h('p', { class: 'mut' });
    function showAvail() {
      const pool = dedupePool(allWritten().filter(w => w.course === cSel.value && !(!w.a && /پاسخ/.test(w.title || ''))));
      const real = pool.filter(w => w.kind === 'real').length;
      avail.textContent = real
        ? 'در جزوه برای این درس ' + fa(real) + ' سؤال واقعی یکتا هست (' + fa(pool.filter(w => w.kind === 'real' && w.a).length) + ' تا با پاسخ نمونهٔ جدا).'
        : 'برای این درس سؤال واقعی در جزوه نیست؛ جلسه با جایگزین تمرینیِ برچسب‌دار برگزار می‌شود.';
    }
    cSel.addEventListener('change', showAvail); showAvail();
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'درس', cSel), avail,
      h('label', { class: 'fld' }, 'تعداد سؤال (پیش‌فرض تمرینی، نه رسمی)', nIn),
      h('label', { class: 'fld' }, 'مدت جلسه به دقیقه (پیش‌فرض تمرینی، نه رسمی)', mIn),
      h('div', { class: 'exam-rules' },
        h('b', null, 'پیش از شروع'),
        h('p', null, 'پاسخ را با خودکار آبی یا مشکی، دست‌نویس و فقط داخل کادر هر سؤال روی کاغذ بنویس؛ در برنامه هیچ کادر تایپی نیست. فقط مجموعهٔ تمیز قوانین کانون کنارت باشد، بدون شرح و حاشیه‌نویسی. تلفن، یادداشت و کتاب کنار برود. پیش از نوشتن طرح پاسخ را ببند تا خط‌خوردگی پیش نیاید.'),
        h('p', { class: 'mut' }, 'در طول جلسه فقط سؤال‌ها و ساعت‌شمار دیده می‌شود؛ جست‌وجو، منو، یادداشت و پاسخ نمونه داخل برنامه تا پایان جلسه بسته‌اند.')),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/exam/sheet' }, 'چاپ برگهٔ پاسخ کادری')),
      h('button', { class: 'btn pri lg', type: 'button', onclick: async () => {
        if (blockingSession(App.examState(), 'written') || E.activeWritten) { App.route(); return; }
        const picked = selectQuestions(allWritten(), { courseId: cSel.value, count: clampInt(nIn.value, 1, 10, 5) });
        if (!picked.items.length) { App.toast('برای این درس سؤالی در جزوه پیدا نشد'); return; }
        const items = await loadItems(picked.items);
        if (!items.length) { App.toast('متن سؤال‌ها بارگذاری نشد'); return; }
        const minutes = clampInt(mIn.value, 5, 300, 90);
        const active = {
          course: cSel.value, minutes, startedAt: Date.now(), endsAt: Date.now() + minutes * 60000,
          items: items.map(snapshotItem),
        };
        E.activeWritten = active; App.save(); await App.flush();
        el.innerHTML = ''; runWritten(el, active, items);
      } }, 'شروع جلسه')));
    if (E.sessions.length) {
      el.append(h('h2', { class: 'gh' }, 'جلسه‌های قبلی'));
      E.sessions.slice().reverse().slice(0, 10).forEach(s => el.append(h('div', { class: 'li' },
        h('span', { class: 'lt' }, App.course(s.course).name + ' · ' + fa(s.items.length) + ' سؤال · ' + App.jal(dateOf(s.ts), true)),
        h('span', { class: 'badge ' + (s.score >= 12 ? 'ok' : s.score >= 10 ? 'mid' : 'bad') }, faNum(s.score) + ' از ۲۰'))));
    }
  }

  function runWritten(el, active, items) {
    let state = startSession(createSession('written'), active.startedAt);
    lockUI();
    const timer = h('span', { class: 'timer' });
    let tm = null;
    function finish() {
      if (!sessionLocked(state)) return;
      state = endSession(state);
      active.endsAt = Math.min(active.endsAt, Date.now()); // پایان دستی هم ماندگار است؛ بازبارگذاری به نمره‌دهی برمی‌گردد
      App.examState().activeWritten = active; App.save(); App.flush();
      clearInterval(tm); App.cleanup = null; unlockUI();
      el.innerHTML = ''; scoreWritten(el, active, items);
    }
    function tick() {
      const left = Math.ceil((active.endsAt - Date.now()) / 1000);
      timer.textContent = fmtClock(left);
      timer.classList.toggle('late', left <= 300);
      if (left <= 0) finish();
    }
    tm = setInterval(tick, 500);
    App.cleanup = () => clearInterval(tm);
    el.append(h('div', { class: 'qtop exam-top' },
      h('b', null, 'جلسهٔ نوشتاری · ' + App.course(active.course).name), timer,
      h('button', { class: 'btn sm', type: 'button', onclick: () => { if (confirm('جلسه تمام شود و پاسخ‌های نمونهٔ تحلیلی نمایش داده شود؟')) finish(); } }, 'پایان جلسه'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => {
        if (!confirm('جلسه بدون نمایش پاسخ و بدون ثبت نمره لغو شود؟')) return;
        clearInterval(tm); App.cleanup = null; unlockUI();
        App.examState().activeWritten = null; App.save(); App.route();
      } }, 'لغو جلسه')));
    el.append(h('p', { class: 'exam-rules-strip' }, 'جلسه قفل است: منو، جست‌وجو و ناوبری تا پایان یا لغو جلسه بسته‌اند و دکمهٔ برگشت گوشی جلسه را ترک نمی‌کند. روی کاغذ، داخل کادر هر سؤال، با خودکار آبی یا مشکی و بدون خط‌خوردگی بنویس. فقط مجموعهٔ تمیز کانون؛ پاسخ نمونه پس از پایان جلسه می‌آید.'));
    items.forEach((it, k) => el.append(h('div', { class: 'card' },
      h('div', { class: 'qn' }, 'سؤال ' + fa(k + 1) + ' از ' + fa(items.length) + ' · ' + kindLabel(it)),
      h('article', { class: 'md', html: App.mdToHtml(it.prompt) }))));
    el.append(h('div', { class: 'row c' },
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => {
        if (!confirm('جلسه بدون نمایش پاسخ و بدون ثبت نمره لغو شود؟')) return;
        clearInterval(tm); App.cleanup = null; unlockUI();
        App.examState().activeWritten = null; App.save(); App.route();
      } }, 'لغو جلسه بدون نمایش پاسخ')));
    tick();
  }

  function scoreWritten(el, active, items) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'پایان جلسه · ' + App.course(active.course).name),
      h('p', { class: 'mut' }, 'حالا برگه‌ات را با پاسخ نمونهٔ تحلیلی بسنج و به هر سؤال از ۲۰ نمره بده. خط‌خوردگی و بیرون کادر را مثل جلسهٔ واقعی بی‌اعتبار حساب کن.'),
      App.realAnswerDisclaimer());
    const rows = items.map((it, k) => {
      const score = scoreInput(null), cause = causeSelect('');
      const note = h('input', { type: 'text', placeholder: 'یادداشت کوتاه خطا (اختیاری)' });
      el.append(h('div', { class: 'card' },
        h('div', { class: 'qn' }, 'سؤال ' + fa(k + 1) + ' از ' + fa(items.length) + ' · ' + kindLabel(it) + ' · روز ' + fa(it.day)),
        h('article', { class: 'md', html: App.mdToHtml(it.prompt) }),
        answerBlock(it),
        h('label', { class: 'fld' }, 'نمرهٔ خودت به این سؤال', score),
        h('label', { class: 'fld' }, 'علت اصلی خطا', cause),
        h('label', { class: 'fld' }, 'یادداشت', note)));
      return { it, score, cause, note };
    });
    const toReport = h('input', { type: 'checkbox', checked: true });
    const saveBtn = h('button', { class: 'btn pri lg', type: 'button', onclick: () => {
      const score = sessionScore(rows.map(r => r.score.value));
      if (score == null) { App.toast('به همهٔ سؤال‌ها نمره‌ای میان ۰ و ۲۰ بده'); return; }
      const record = {
        id: App.uid(), ts: Date.now(), course: active.course, minutes: active.minutes,
        startedAt: active.startedAt, endedAt: Date.now(), score,
        items: rows.map(r => ({ id: r.it.id, day: r.it.day, kind: r.it.kind, fallback: !!r.it.fallback, score: scoreOrNull(r.score.value), cause: r.cause.value || null })),
      };
      E.sessions.push(record);
      rows.forEach(r => { if (r.cause.value) App.addExamError({ source: 'written', cause: r.cause.value, course: active.course, day: r.it.day, ref: r.it.stableId || r.it.id, legacyRef: r.it.id, title: r.it.title, score: r.score.value, note: r.note.value }); });
      if (toReport.checked) {
        E.scores[active.course] = Object.assign({}, E.scores[active.course], { written: score, updatedAt: Date.now() });
      }
      E.activeWritten = null; App.save();
      el.innerHTML = '';
      el.append(h('div', { class: 'card big c' },
        h('div', { class: 'stat' }, h('b', null, faNum(score)), h('span', null, 'نمرهٔ جلسه از ۲۰ · خودارزیابی')),
        h('p', { class: 'mut' }, 'خطاهای ثبت‌شده به دفتر خطا و صف مرور رفتند.' + (toReport.checked ? ' نمرهٔ نوشتاری این درس در کارنامهٔ تمرینی به‌روز شد.' : '')),
        h('div', { class: 'row c' }, h('a', { class: 'btn pri', href: '#/exam/report' }, 'کارنامهٔ تمرینی'),
          h('a', { class: 'btn', href: '#/exam/errors' }, 'دفتر خطا'), h('a', { class: 'btn', href: '#/exam' }, 'تمرین آزمون'))));
    } }, 'ثبت جلسه و نمره‌ها');
    el.append(h('div', { class: 'card' },
      h('label', { class: 'chk' }, toReport, ' نمرهٔ این جلسه نمرهٔ نوشتاری همین درس در کارنامهٔ تمرینی شود'),
      saveBtn,
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => {
        if (!confirm('این جلسه بدون ثبت نمره کنار گذاشته شود؟')) return;
        E.activeWritten = null; App.save(); App.route();
      } }, 'کنار گذاشتن بدون ثبت')));
  }

  /* ---------- تمرین پیدا کردن ماده ---------- */
  const articleCache = {};
  async function articlesOf(courseId) {
    if (articleCache[courseId]) return articleCache[courseId];
    const c = App.course(courseId), out = [];
    for (const d of App.days().filter(x => x >= c.from && x <= c.to)) {
      extractArticles(await App.getMd(d), d).forEach(a => out.push(Object.assign({ course: courseId }, a)));
    }
    articleCache[courseId] = out;
    return out;
  }
  async function drillView(el) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'پیدا کردن ماده در مجموعهٔ تمیز'),
      h('p', { class: 'mut' }, 'شمارهٔ ماده و موضوع بخشش از متن خود جزوه برداشته می‌شود. ساعت از لحظهٔ شروع می‌دود؛ ماده را در مجموعهٔ تمیز کانون پیدا کن و همان لحظه بزن. متن جزوه تا آن لحظه پنهان است.'));
    const cSel = lessonSelect(lessons()[0].id);
    const area = h('div');
    async function next() {
      area.innerHTML = '';
      area.append(h('div', { class: 'loading' }, 'در حال آماده‌سازی ماده‌های این درس…'));
      const pool = await articlesOf(cSel.value);
      area.innerHTML = '';
      if (!pool.length) { area.append(h('div', { class: 'empty' }, 'از متن این درس ماده‌ای با شکل مطمئن بیرون نیامد.')); return; }
      const it = pool[Math.floor(Math.random() * pool.length)];
      const timer = h('span', { class: 'timer' }, fmtClock(0));
      const startedAt = Date.now();
      const tm = setInterval(() => { timer.textContent = fmtClock((Date.now() - startedAt) / 1000); }, 250);
      App.cleanup = () => clearInterval(tm);
      let stopped = false;
      function stop(found) {
        if (stopped) return; stopped = true;
        clearInterval(tm); App.cleanup = null;
        const elapsedMs = Date.now() - startedAt;
        const cause = causeSelect(found ? '' : 'article-not-found');
        const btn = h('button', { class: 'btn pri', type: 'button', onclick: () => {
          E.drills.push({ id: App.uid(), ts: Date.now(), course: it.course, day: it.day, article: it.article, heading: it.heading, found, elapsedMs, cause: cause.value || null });
          if (cause.value) App.addExamError({ source: 'drill', cause: cause.value, course: it.course, day: it.day, ref: it.heading || ('ماده ' + it.article), title: 'مادهٔ ' + it.article + ' · ' + it.heading, elapsedMs });
          App.save(); next();
        } }, 'ثبت و مادهٔ بعدی');
        area.append(h('div', { class: 'card ans' },
          h('b', null, (found ? 'پیدا شد' : 'پیدا نشد') + ' · ' + fmtClock(elapsedMs / 1000)),
          h('article', { class: 'md', html: App.mdToHtml(it.text) }),
          h('p', { class: 'mut' }, 'این متن جزوهٔ روز ' + fa(it.day) + ' است؛ ملاک نهایی، متن مجموعهٔ تمیز کانون است.'),
          h('label', { class: 'fld' }, 'علت خطا یا کندی', cause),
          h('div', { class: 'row' }, btn, h('a', { class: 'btn', href: '#/day/' + it.day }, 'باز کردن روز ' + fa(it.day)))));
        btn.scrollIntoView({ block: 'center' });
      }
      area.append(h('div', { class: 'card big c' },
        h('div', { class: 'qtop' }, h('b', null, App.course(it.course).name), timer),
        h('div', { class: 'stat' }, h('b', null, 'مادهٔ ' + fa(it.article)), h('span', null, it.heading || 'بدون سرتیتر بخش')),
        h('p', { class: 'mut' }, 'از میان ' + fa(pool.length) + ' مادهٔ بیرون‌آمده از متن این درس. در مجموعهٔ تمیز پیدایش کن، اول و آخرش را بخوان، بعد بزن.'),
        h('div', { class: 'row c' },
          h('button', { class: 'btn pri', type: 'button', onclick: () => stop(true) }, 'پیدا کردم'),
          h('button', { class: 'btn bad', type: 'button', onclick: () => stop(false) }, 'پیدا نکردم؛ توقف'))));
    }
    el.append(h('div', { class: 'card' }, h('label', { class: 'fld' }, 'درس', cSel),
      h('button', { class: 'btn pri lg', type: 'button', onclick: next }, 'شروع تمرین ماده')), area);
    const mine = E.drills.slice(-20);
    if (mine.length) {
      const found = mine.filter(d => d.found);
      el.append(h('p', { class: 'mut' }, 'بیست تمرین آخر: ' + fa(found.length) + ' پیدا شده از ' + fa(mine.length) +
        (found.length ? ' · میانگین زمان پیدا کردن ' + fmtClock(found.reduce((s, d) => s + d.elapsedMs, 0) / found.length / 1000) : '') + '.'));
    }
  }

  /* ---------- شبیه‌سازی شفاهی ---------- */
  async function oralView(el) {
    const E = App.examState();
    if (E.activeOral) {
      const items = await loadItems([E.activeOral.item]);
      if (!items.length) { E.activeOral = null; App.save(); }
      else {
        // همان سؤال و همان خط زمانی برمی‌گردد؛ غیبت، زمان فکر کردن یا گفتن را از نو شروع نمی‌کند.
        E.activeOral = oralStatus(E.activeOral, Date.now());
        App.save();
        return runOral(el, E.activeOral, items[0]);
      }
    }
    if (blockingSession(E, 'oral')) return blockedView(el, 'written');
    el.append(h('h1', { class: 'ph' }, 'شبیه‌سازی شفاهی'),
      h('p', { class: 'mut' }, 'یک سؤال از یک درس؛ اول در سکوت فکر کن، بعد پاسخ را با صدای بلند و مرتب بگو. پاسخ نمونه فقط پس از پایان گفتن می‌آید.'),
      h('p', { class: 'exam-disclaimer' }, PRACTICE_NOTE + ' زمان‌های فکر کردن و گفتن هم تمرینی‌اند.'));
    const cSel = lessonSelect(lessons()[0].id);
    const thinkIn = h('input', { type: 'number', min: 1, max: 15, value: 2 });
    const speakIn = h('input', { type: 'number', min: 1, max: 30, value: 5 });
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'درس', cSel),
      h('label', { class: 'fld' }, 'زمان فکر کردن به دقیقه (تمرینی)', thinkIn),
      h('label', { class: 'fld' }, 'زمان پاسخ گفتن به دقیقه (تمرینی)', speakIn),
      h('button', { class: 'btn pri lg', type: 'button', onclick: async () => {
        if (blockingSession(App.examState(), 'oral') || E.activeOral) { App.route(); return; }
        const picked = selectQuestions(allWritten(), { courseId: cSel.value, count: 1 });
        const items = await loadItems(picked.items);
        if (!items.length) { App.toast('برای این درس سؤالی در جزوه پیدا نشد'); return; }
        const it = items[0];
        const thinkMin = clampInt(thinkIn.value, 1, 15, 2), speakMin = clampInt(speakIn.value, 1, 30, 5);
        const active = {
          course: it.course, thinkMin, speakMin, phase: 'thinking',
          startedAt: Date.now(), phaseEndsAt: Date.now() + thinkMin * 60000,
          item: snapshotItem(it),
        };
        E.activeOral = active; App.save(); await App.flush();
        el.innerHTML = '';
        runOral(el, active, it);
      } }, 'شروع شفاهی')));
    if (E.oral.length) {
      el.append(h('h2', { class: 'gh' }, 'شفاهی‌های قبلی'));
      E.oral.slice().reverse().slice(0, 10).forEach(s => el.append(h('div', { class: 'li' },
        h('span', { class: 'lt' }, App.course(s.course).name + ' · ' + App.jal(dateOf(s.ts), true)),
        h('span', { class: 'badge ' + (s.score >= 12 ? 'ok' : s.score >= 10 ? 'mid' : 'bad') }, faNum(s.score) + ' از ۲۰'))));
    }
  }
  function runOral(el, active, it) {
    const E = App.examState();
    if (active.phase === 'ended') return showOralAnswer(el, active, it);
    lockUI();
    const timer = h('span', { class: 'timer' });
    const phaseEl = h('b', null, '');
    const hint = h('p', { class: 'exam-rules-strip' });
    let tm = null;
    const mainBtn = h('button', { class: 'btn pri', type: 'button', onclick: () => advance() }, '');
    function persist() { E.activeOral = active; App.save(); App.flush(); }
    function paint() {
      const speaking = active.phase === 'speaking';
      phaseEl.textContent = speaking ? 'پاسخ گفتن' : 'فکر کردن';
      hint.textContent = speaking
        ? 'با صدای بلند پاسخ بده: حکم، ماده، دلیل و نتیجه؛ کوتاه و مرتب.'
        : 'سؤال را بخوان، ماده‌ها و ترتیب پاسخ را در ذهنت بچین؛ هنوز حرف نزن.';
      mainBtn.textContent = speaking ? 'پایان پاسخ' : 'شروع پاسخ گفتن';
    }
    function finish() {
      clearInterval(tm); App.cleanup = null; unlockUI();
      showOralAnswer(el, active, it);
    }
    function advance() {
      const now = Date.now();
      if (active.phase === 'thinking') {
        active = Object.assign({}, active, { phase: 'speaking', speakingAt: now, phaseEndsAt: now + active.speakMin * 60000 });
        persist(); paint(); tick();
      } else if (active.phase === 'speaking') {
        active = Object.assign({}, active, { phase: 'ended', endedAt: now });
        persist(); finish();
      }
    }
    function tick() {
      const effective = oralStatus(active, Date.now());
      if (effective && effective.phase !== active.phase) {
        active = effective; persist();
        if (active.phase === 'ended') { finish(); return; }
        paint();
      }
      const left = Math.ceil((active.phaseEndsAt - Date.now()) / 1000);
      timer.textContent = fmtClock(left);
      timer.classList.toggle('late', left <= 30);
    }
    tm = setInterval(tick, 500);
    App.cleanup = () => clearInterval(tm);
    paint();
    el.append(h('div', { class: 'qtop exam-top' }, h('span', null, phaseEl, ' · ' + App.course(it.course).name), timer, mainBtn),
      hint,
      h('p', { class: 'exam-rules-strip' }, 'شفاهی قفل است: منو، جست‌وجو و ناوبری تا پایان یا لغو بسته‌اند و دکمهٔ برگشت گوشی جلسه را ترک نمی‌کند.'),
      h('div', { class: 'card' }, h('div', { class: 'qn' }, kindLabel(it)),
        h('article', { class: 'md', html: App.mdToHtml(it.prompt) })),
      h('div', { class: 'row c' }, h('button', { class: 'btn ghost sm', type: 'button', onclick: () => {
        if (!confirm('شفاهی بدون نمایش پاسخ لغو شود؟')) return;
        clearInterval(tm); App.cleanup = null; unlockUI();
        E.activeOral = null; App.save(); App.flush(); App.route();
      } }, 'لغو بدون نمایش پاسخ')));
    tick();
  }
  function showOralAnswer(el, active, it) {
    const E = App.examState();
    if (!answersVisible(active)) return;
    el.innerHTML = '';
    const score = scoreInput(null), cause = causeSelect('');
    const note = h('input', { type: 'text', placeholder: 'یادداشت کوتاه خطا (اختیاری)' });
    const toReport = h('input', { type: 'checkbox', checked: true });
    el.append(h('h1', { class: 'ph' }, 'پایان شفاهی · ' + App.course(it.course).name),
      App.realAnswerDisclaimer(),
      h('div', { class: 'card' }, h('div', { class: 'qn' }, kindLabel(it) + ' · روز ' + fa(it.day)),
        h('article', { class: 'md', html: App.mdToHtml(it.prompt) }), answerBlock(it),
        h('div', { class: 'card oral-followups' }, h('b', null, 'پیگیری شفاهی؛ با صدای بلند جواب بده'),
          h('ol', null, h('li', null, 'چرا؟ مبنا و قید تعیین‌کننده چیست؟'),
            h('li', null, 'فقط یک واقعه را عوض کن؛ نتیجه چه می‌شود؟'),
            h('li', null, 'استثنا چیست و بار اثبات آن با کیست؟'),
            h('li', null, 'با نزدیک‌ترین نهاد مشابه چه تفاوتی دارد؟')),
          h('p', { class: 'mut' }, 'ضبط صدا ذخیره نمی‌شود تا دادهٔ صوتی و حریم خصوصی وارد پشتیبان نشود.')),
        h('label', { class: 'fld' }, 'نمرهٔ خودت از ۲۰', score),
        h('label', { class: 'fld' }, 'علت اصلی خطا', cause),
        h('label', { class: 'fld' }, 'یادداشت', note),
        h('label', { class: 'chk' }, toReport, ' این نمره، نمرهٔ شفاهی همین درس در کارنامهٔ تمرینی شود'),
        h('button', { class: 'btn pri lg', type: 'button', onclick: () => {
          const v = scoreOrNull(score.value);
          if (v == null) { App.toast('نمره‌ای میان ۰ و ۲۰ بده'); return; }
          E.oral.push({ id: App.uid(), ts: Date.now(), course: it.course, day: it.day, ref: it.stableId || it.id, legacyRef: it.id, kind: it.kind, fallback: !!it.fallback, thinkMin: active.thinkMin, speakMin: active.speakMin, startedAt: active.startedAt, endedAt: active.endedAt || Date.now(), score: v, cause: cause.value || null });
          if (cause.value) App.addExamError({ source: 'oral', cause: cause.value, course: it.course, day: it.day, ref: it.stableId || it.id, legacyRef: it.id, title: it.title, score: v, note: note.value });
          if (toReport.checked) E.scores[it.course] = Object.assign({}, E.scores[it.course], { oral: v, updatedAt: Date.now() });
          E.activeOral = null; App.save(); App.flush(); App.toast('شفاهی ثبت شد'); location.hash = '#/exam/report';
        } }, 'ثبت شفاهی'),
        h('button', { class: 'btn ghost sm', type: 'button', onclick: () => {
          if (!confirm('این شفاهی بدون ثبت نمره کنار گذاشته شود؟')) return;
          E.activeOral = null; App.save(); App.flush(); App.route();
        } }, 'کنار گذاشتن بدون ثبت')));
  }

  /* ---------- کارنامهٔ تمرینی ---------- */
  function reportView(el) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'کارنامهٔ تمرینی'),
      h('p', { class: 'mut' }, 'فقط خودارزیابی است، نه نمرهٔ رسمی. میانگین هر درس با وزن نوشتاری ۳ و شفاهی ۱ حساب می‌شود و فقط وقتی هر دو نمره باشند. قبولی در دستورالعمل: دست‌کم ۱۰ از ۲۰ در دست‌کم پنج درس و معدل کل ۱۲ از ۲۰؛ معدل کل اینجا میانگین میانگین هفت درس است و تا کامل شدن هر هفت درس نشان داده نمی‌شود.'));
    const summary = h('div');
    function drawSummary() {
      const r = reportCard(lessons(), E.scores);
      summary.innerHTML = '';
      const line = (label, ok, text) => h('div', { class: 'rowline' }, h('span', null, label),
        h('span', { class: 'badge ' + (ok == null ? 'mid' : ok ? 'ok' : 'bad') }, text));
      summary.append(h('div', { class: 'card' },
        line('درس کامل (نوشتاری و شفاهی)', r.allComplete ? true : null, fa(r.completeCount) + ' از ' + fa(r.total)),
        line('دست‌کم ۱۰ در دست‌کم پنج درس', r.fiveAtLeast10 ? true : r.allComplete ? false : null,
          fa(r.count10) + ' درسِ دست‌کم ۱۰' + (r.fiveAtLeast10 ? ' · برآورده' : r.allComplete ? ' · برآورده نیست' : ' · هنوز ناقص')),
        line('معدل کل دست‌کم ۱۲', r.overallAtLeast12,
          r.overall == null ? 'تا کامل شدن هفت درس حساب نمی‌شود' : faNum(r.overall) + ' از ۲۰' + (r.overall >= 12 ? ' · برآورده' : ' · برآورده نیست')),
        r.partialAverage != null ? h('p', { class: 'mut' }, 'میانگین درس‌های کامل تا اینجا ' + faNum(r.partialAverage) + ' است؛ این معدل کل نیست.') : null,
        r.passing == null ? h('p', { class: 'mut' }, 'با دادهٔ ناقص، حکم قبولی تمرینی داده نمی‌شود.')
          : h('b', { class: r.passing ? 'okt' : 'exam-bad' }, r.passing ? 'در این خودارزیابی، هر دو آستانه برآورده است.' : 'در این خودارزیابی، آستانه‌ها هنوز برآورده نیستند.')));
      return r;
    }
    const body = h('div');
    function drawRows() {
      body.innerHTML = '';
      const r = reportCard(lessons(), E.scores);
      r.rows.forEach(row => {
        const w = scoreInput(row.written), o = scoreInput(row.oral);
        function save() {
          E.scores[row.id] = { written: scoreOrNull(w.value), oral: scoreOrNull(o.value), updatedAt: Date.now() };
          App.save(); drawRows(); drawSummary();
        }
        w.addEventListener('change', save); o.addEventListener('change', save);
        body.append(h('div', { class: 'card exam-report-row' },
          h('div', { class: 'rowline' }, h('b', null, h('span', { class: 'dot', style: 'background:' + App.course(row.id).c }), row.name),
            h('span', { class: 'badge ' + (row.weighted == null ? 'mid' : row.weighted >= 10 ? 'ok' : 'bad') },
              row.weighted == null ? 'ناقص' : 'میانگین ' + faNum(row.weighted) + (row.weighted >= 10 ? ' · دست‌کم ۱۰' : ' · زیر ۱۰'))),
          h('div', { class: 'two' },
            h('label', { class: 'fld' }, 'نوشتاری از ۲۰ (وزن ۳)', w),
            h('label', { class: 'fld' }, 'شفاهی از ۲۰ (وزن ۱)', o))));
      });
    }
    el.append(summary, body,
      h('p', { class: 'mut' }, 'نمره‌ها از جلسه‌های نوشتاری و شفاهی خودکار اینجا می‌نشینند، اگر هنگام ثبت جلسه تیکش را برنداشته باشی؛ دستی هم می‌شود اصلاحشان کرد. خالی یعنی هنوز نداری، نه صفر.'));
    drawRows(); drawSummary();
  }

  /* ---------- دفتر خطا ---------- */
  function errorsView(el) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'دفتر خطا بر پایهٔ علت'),
      h('p', { class: 'mut' }, 'خطاهای جلسهٔ نوشتاری، شفاهی، تمرین ماده و تست، با علت اصلی. هر خطا مورد متناظر را در صف مرور موجود هم می‌نشاند یا موعدش را به فردا می‌آورد.'));
    const counts = {};
    E.errors.forEach(e => { counts[e.cause] = (counts[e.cause] || 0) + 1; });
    el.append(h('div', { class: 'card' }, CAUSES.map(c => h('div', { class: 'rowline' },
      h('span', null, c.label), h('span', { class: 'badge ' + (counts[c.id] ? 'bad' : 'ok') }, fa(counts[c.id] || 0))))));
    const cause = h('select', null, h('option', { value: '' }, 'همهٔ علت‌ها'), CAUSES.map(c => h('option', { value: c.id }, c.label)));
    const source = h('select', null, h('option', { value: '' }, 'همهٔ منبع‌ها'),
      Object.keys(SOURCE).map(k => h('option', { value: k }, SOURCE[k])));
    const list = h('div');
    function draw() {
      list.innerHTML = '';
      const rows = filterErrors(E.errors, { cause: cause.value || null, source: source.value || null });
      if (!rows.length) { list.append(h('div', { class: 'empty' }, 'با این صافی خطایی نیست.')); return; }
      rows.forEach(e => {
        const label = (CAUSES.find(c => c.id === e.cause) || {}).label || e.cause;
        list.append(h('div', { class: 'card sm' },
          h('div', { class: 'rowline' }, h('b', null, label), h('span', { class: 'mut' }, App.jal(dateOf(e.ts), true))),
          h('p', null, (e.course ? App.course(e.course).name + ' · ' : '') + (SOURCE[e.source] || e.source) +
            (e.day ? ' · روز ' + fa(e.day) : '') + (e.score != null ? ' · نمرهٔ خودت ' + faNum(e.score) : '') +
            (e.elapsedMs != null ? ' · زمان ' + fmtClock(e.elapsedMs / 1000) : '')),
          e.title ? h('p', { class: 'mut' }, e.title) : null,
          e.note ? h('p', null, e.note) : null,
          h('div', { class: 'row' },
            e.day && (e.source === 'written' || e.source === 'oral') && e.ref
              ? h('a', { class: 'btn sm', href: '#/write/item/' + encodeURIComponent(e.ref) }, 'همان سؤال')
              : e.day ? h('a', { class: 'btn sm', href: '#/day/' + e.day }, 'روز ' + fa(e.day)) : null,
            h('a', { class: 'btn sm', href: '#/review' }, 'مرور امروز'),
            h('button', { class: 'btn sm ghost', type: 'button', onclick: () => {
              E.errors = E.errors.filter(x => x.id !== e.id); App.save(); App.route(true);
            } }, 'حذف این خطا'))));
      });
    }
    cause.addEventListener('change', draw); source.addEventListener('change', draw);
    el.append(h('div', { class: 'two' }, h('label', { class: 'fld' }, 'علت', cause), h('label', { class: 'fld' }, 'منبع', source)), list);
    draw();
  }

  /* ---------- برگهٔ پاسخ کادری چاپی ---------- */
  function sheetView(el) {
    el.append(h('div', { class: 'no-print' },
      h('h1', { class: 'ph' }, 'برگهٔ پاسخ کادری A4'),
      h('p', { class: 'mut' }, 'برگهٔ تمرین است، نه برگهٔ رسمی؛ دستورالعمل اندازهٔ کادر را مشخص نکرده است. تعداد کادر را انتخاب کن و چاپ بگیر. داخل کادرها هیچ نام، نشانه یا علامت شناسایی ننویس.'),
      h('p', { class: 'exam-disclaimer' }, PRACTICE_NOTE)));
    const nIn = h('input', { type: 'number', min: 1, max: 10, value: 5 });
    const sheet = h('div', { class: 'print-sheet' });
    function draw() {
      const n = clampInt(nIn.value, 1, 10, 5);
      sheet.innerHTML = '';
      sheet.append(h('div', { class: 'sheet-head' },
        h('b', null, 'برگهٔ پاسخ تمرینی اختبار'),
        h('span', null, 'درس: ……………………'),
        h('span', null, 'تاریخ تمرین: ……………………')),
        h('p', { class: 'sheet-note' }, 'هر پاسخ فقط داخل کادر همان سؤال، با خودکار آبی یا مشکی، خوانا و بدون خط‌خوردگی. حاشیه و پشت برگه اعتبار ندارد. داخل کادرها هیچ نشانهٔ شناسایی ننویس.'));
      const height = n <= 5 ? Math.floor(238 / n) : 47;
      for (let i = 1; i <= n; i++) {
        sheet.append(h('div', { class: 'sheet-q' },
          h('div', { class: 'sheet-q-label' }, 'سؤال ' + fa(i)),
          h('div', { class: 'sheet-box', style: 'height:' + height + 'mm' })));
      }
    }
    nIn.addEventListener('change', draw);
    el.append(h('div', { class: 'card no-print' },
      h('label', { class: 'fld' }, 'تعداد کادر', nIn),
      h('button', { class: 'btn pri lg', type: 'button', onclick: () => window.print() }, 'چاپ برگهٔ A4')), sheet);
    draw();
  }

  /* ---------- چک‌لیست روز آزمون ---------- */
  function checklistView(el) {
    const E = App.examState();
    el.append(h('h1', { class: 'ph' }, 'چک‌لیست روز آزمون'),
      h('p', { class: 'exam-disclaimer' }, CHECKLIST_NOTE));
    const card = h('div', { class: 'card' });
    CHECKLIST.forEach(item => {
      const cb = h('input', { type: 'checkbox', checked: E.checklist[item.id] ? true : null,
        onchange: () => { if (cb.checked) E.checklist[item.id] = Date.now(); else delete E.checklist[item.id]; App.save(); } });
      card.append(h('label', { class: 'chk exam-check' }, cb, h('span', null, item.text)));
    });
    el.append(card, h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => { E.checklist = {}; App.save(); App.route(true); } }, 'برداشتن همهٔ تیک‌ها'),
      h('a', { class: 'btn', href: '#/exam/sheet' }, 'برگهٔ پاسخ کادری')));
  }

  /* ---------- یادآوری پشتیبان ---------- */
  App.renderBackupReminder = function (el) {
    const E = App.examState();
    if (!backupDue(E.backup, Date.now())) return false;
    const last = E.backup.lastBackupAt;
    const card = h('div', { class: 'card exam-warn' },
      h('b', null, 'پشتیبان بگیر'),
      h('p', { class: 'mut' }, (last ? 'آخرین پشتیبان ثبت‌شده ' + App.jal(dateOf(last), true) + ' بوده است.' : 'هنوز پشتیبانی در این برنامه ثبت نشده است.') +
        ' همهٔ پیشرفت، یادداشت، مرور، جلسه‌ها و کارنامه فقط روی همین دستگاه است؛ هر ' + fa(BACKUP_INTERVAL_DAYS) + ' روز یک بار یادآوری می‌کنم.'),
      h('div', { class: 'row' },
        h('a', { class: 'btn pri', href: '#/settings?backup=1' }, 'رفتن به پشتیبان‌گیری'),
        h('button', { class: 'btn', type: 'button', onclick: () => { E.backup = snoozeBackup(E.backup, 3); App.save(); card.remove(); } }, 'سه روز دیگر یادآوری کن'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { E.backup = snoozeBackup(E.backup, BACKUP_INTERVAL_DAYS); App.save(); card.remove(); } }, 'بستن تا هفتهٔ بعد')));
    el.append(card);
    return true;
  };

  App.view.exam = async function (el, params) {
    const sub = params && params[0];
    if (sub === 'written') return writtenView(el);
    if (sub === 'drill') return drillView(el);
    if (sub === 'oral') return oralView(el);
    if (sub === 'report') return reportView(el);
    if (sub === 'errors') return errorsView(el);
    if (sub === 'sheet') return sheetView(el);
    if (sub === 'checklist') return checklistView(el);
    if (sub) {
      el.append(h('div', { class: 'empty' }, 'این بخش تمرین آزمون پیدا نشد.',
        h('a', { class: 'btn sm', href: '#/exam' }, 'تمرین آزمون واقعی'),
        h('a', { class: 'btn sm', href: '#/' }, '⌂ خانه')));
      return;
    }
    return examHub(el);
  };
})(typeof window !== 'undefined' ? window : globalThis);
