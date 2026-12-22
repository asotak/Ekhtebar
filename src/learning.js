/* learning.js — مربی یادگیری اختبار
   لایهٔ افزایشی روی دادهٔ موجود: جلسهٔ واحد، هسته/ذخیره، بازگشت تأخیری،
   اعتماد پاسخ، داشبورد تصمیم و روز حداقلی. محتوای حقوقی و شناسه‌ها تغییر نمی‌کنند. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LearningPure = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SESSION_STEPS = [
    { id: 'pre', label: 'پیش‌بازیابی بدون نگاه‌کردن', hint: 'ارکان و پرسش حقوقی را از حافظه بگو یا بنویس.' },
    { id: 'schema', label: 'طرحوارهٔ یک‌صفحه‌ای', hint: 'ارکان، قیود، استثنا، اثر، مهلت، مرجع، تشریفات، قانون مؤخر و دام.' },
    { id: 'worked', label: 'مثال حل‌شدهٔ فعال', hint: 'در هر گام بپرس چرا این ماده و چرا نه نهاد مشابه؛ بعد ساختار را از حافظه بازتولید کن.' },
    { id: 'problem', label: 'مسئلهٔ تازه بدون برچسب', hint: 'به نتیجهٔ معین متعهد شو؛ اول تولید، بعد بازخورد.' },
    { id: 'error', label: 'ثبت خطا یا «خطای مهمی نبود»', hint: 'علت خطا را مشخص کن تا بازگشت بعدی همان نقطه را بسنجد.' },
    { id: 'final', label: 'بازیابی پایانی از حافظه', hint: 'ارکان، یک استثنا و یک دام را بدون منبع بگو.' },
  ];
  const SCHEMA_FIELDS = [
    ['question', 'پرسش حقوقی'], ['elements', 'ارکان و قیود'], ['exception', 'استثنا و بار اثبات'],
    ['effect', 'اثر حقوقی'], ['deadline', 'مهلت و مبدأ آن'], ['authority', 'مرجع صالح'],
    ['procedure', 'تشریفات و اعتراض'], ['laterLaw', 'قانون مؤخر/خاص و رویه'], ['trap', 'دام و نهاد مشابه'],
    ['answer', 'جملهٔ پاسخ آزمون'],
  ];
  const RETURN_TASKS = {
    1: { id: 'retrieval', label: 'بازیابی ارکان و یک دام', minutes: 8 },
    3: { id: 'error-problem', label: 'مسئلهٔ کوتاه و تست‌های خطادار/مردد', minutes: 12 },
    10: { id: 'discrimination', label: 'مسئلهٔ بدون برچسب و تمایز نهاد مشابه', minutes: 15 },
    21: { id: 'compact-oral', label: 'بازیابی فشردهٔ مهلت/مرجع/استثنا و پاسخ شفاهی کوتاه', minutes: 10 },
  };
  const CONFIDENCE = ['confident', 'hesitant', 'guess'];
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));

  function emptyLearning() {
    return { v: 1, sessions: {}, reviewLog: [], wellbeing: {}, minimumDays: {}, reserveOverrides: {}, mixed: [] };
  }
  function ensureLearning(S) {
    if (!isObj(S)) return emptyLearning();
    if (!isObj(S.learning)) S.learning = emptyLearning();
    const L = S.learning;
    if (!isObj(L.sessions)) L.sessions = {};
    if (!Array.isArray(L.reviewLog)) L.reviewLog = [];
    if (!isObj(L.wellbeing)) L.wellbeing = {};
    if (!isObj(L.minimumDays)) L.minimumDays = {};
    if (!isObj(L.reserveOverrides)) L.reserveOverrides = {};
    if (!Array.isArray(L.mixed)) L.mixed = [];
    L.v = 1;
    return L;
  }
  function sessionKey(day, cycle) { return 'c' + (cycle || 1) + '-u' + day; }
  function emptySession(day, cycle) {
    return { day: +day, cycle: cycle || 1, checks: {}, schema: {}, errorState: '', errorNote: '', completedAt: null, returns: {} };
  }
  function getSession(S, day, cycle, create) {
    const L = ensureLearning(S), key = sessionKey(day, cycle);
    if (!isObj(L.sessions[key])) {
      if (!create) return emptySession(day, cycle);
      L.sessions[key] = emptySession(day, cycle);
    }
    const s = L.sessions[key];
    if (!isObj(s.checks)) s.checks = {};
    if (!isObj(s.schema)) s.schema = {};
    if (!isObj(s.returns)) s.returns = {};
    return s;
  }
  function sessionComplete(session) {
    if (!isObj(session) || !isObj(session.checks)) return false;
    return SESSION_STEPS.every(step => !!session.checks[step.id]) &&
      (session.errorState === 'logged' || session.errorState === 'none');
  }
  function refreshSession(session, now) {
    if (!isObj(session)) return session;
    if (sessionComplete(session)) { if (!session.completedAt) session.completedAt = now || Date.now(); }
    else session.completedAt = null;
    return session;
  }
  function delayedPassed(session) {
    if (!isObj(session) || !isObj(session.returns)) return false;
    return [10, 21].some(back => session.returns[back] && session.returns[back].result === 'pass');
  }
  function unitStatus(input) {
    input = input || {};
    if (delayedPassed(input.session)) return 'delayed-passed';
    if (sessionComplete(input.session)) return 'session-complete';
    if (input.read) return 'read';
    return 'not-started';
  }

  function coreCount(day, total, kind) {
    total = Math.max(0, +total || 0);
    if (!total) return 0;
    if (kind === 'written') return 1;
    if (day >= 1 && day <= 61) return Math.min(total, day >= 52 && day <= 56 ? 10 : 8);
    return Math.min(total, 12);
  }
  function splitCoreReserve(items, day, kind) {
    const list = (items || []).slice();
    if (kind === 'written') {
      // سؤال واقعی نه هستهٔ چرخهٔ اول را سنگین می‌کند و نه ذخیرهٔ چرخهٔ دوم را مصرف.
      const real = list.filter(x => x && x.kind === 'real');
      const ordinary = list.filter(x => !x || x.kind !== 'real');
      const n = coreCount(day, ordinary.length, kind);
      return { core: ordinary.slice(0, n), reserve: ordinary.slice(n), real, coreCount: n };
    }
    const n = coreCount(day, list.length, kind);
    return { core: list.slice(0, n), reserve: list.slice(n), real: [], coreCount: n };
  }
  function normalizeConfidence(value) {
    if (value === true) return 'hesitant';
    return CONFIDENCE.includes(value) ? value : 'confident';
  }
  function confidenceNeedsReturn(ok, confidence) {
    return !ok || normalizeConfidence(confidence) !== 'confident';
  }

  function reviewEstimateMinutes(item) {
    if (!item) return 1;
    if (item.t === 'w') return 6;
    if (item.t === 'q') return 2;
    if (item.t === 's') return 3;
    return 1;
  }
  function reviewPriority(key, item, today) {
    const overdue = item && item.due && today ? Math.max(0, Math.round((Date.parse(today) - Date.parse(item.due)) / 86400000)) : 0;
    const typeRank = { q: 0, w: 1, s: 2, c: 3, n: 4 };
    return [-(overdue * 10), typeRank[item && item.t] == null ? 5 : typeRank[item.t], String(key)];
  }
  function sortReviewKeys(rev, keys, today) {
    return (keys || []).slice().sort((a, b) => {
      const pa = reviewPriority(a, rev && rev[a], today), pb = reviewPriority(b, rev && rev[b], today);
      return pa[0] - pb[0] || pa[1] - pb[1] || pa[2].localeCompare(pb[2]);
    });
  }
  function selectDueReviews(rev, keys, opts) {
    opts = opts || {};
    const minutes = Math.max(0, opts.minutes == null ? 20 : +opts.minutes);
    const maxItems = Math.max(0, opts.maxItems == null ? 40 : +opts.maxItems);
    const spent = Math.max(0, +opts.spentMinutes || 0);
    let budget = Math.max(0, minutes - spent);
    const out = [];
    for (const key of sortReviewKeys(rev, keys, opts.today)) {
      if (out.length >= maxItems) break;
      const cost = reviewEstimateMinutes(rev && rev[key]);
      if (out.length && cost > budget) continue;
      if (!out.length && budget <= 0) break;
      out.push(key); budget -= cost;
    }
    return out;
  }
  function selectAutoCards(parsed, existingKeys, limit) {
    const cards = ((parsed && parsed.cards) || []).filter(c => c && c.back && String(c.back).trim()).map(c => ({ key: 'c:' + c.stableId, item: c, t: 'c' })); // کارت بدون پاسخ وارد مرور نمی‌شود
    const golds = ((parsed && parsed.goldItems) || []).map(g => ({ key: 'n:' + g.stableId, item: g, t: 'n' }));
    const fresh = cards.concat(golds).filter(x => !(existingKeys && existingKeys[x.key]));
    const max = Math.max(0, limit == null ? 5 : +limit);
    if (fresh.length <= max) return fresh;
    // نمونهٔ پخش‌شده از کل واحد، نه فقط ابتدای آن؛ بقیه با انتخاب آگاهانه یا جلسهٔ کامل می‌آید.
    const picked = [], used = new Set();
    for (let i = 0; i < max; i++) {
      let idx = Math.floor((i + 0.5) * fresh.length / max);
      while (used.has(idx) && idx < fresh.length - 1) idx++;
      if (used.has(idx)) continue;
      used.add(idx); picked.push(fresh[idx]);
    }
    return picked;
  }

  function delayedAccuracy(log, fromTs) {
    const rows = (log || []).filter(x => x && x.delayed && (!fromTs || x.ts >= fromTs));
    if (!rows.length) return { n: 0, ok: 0, pct: null };
    const ok = rows.filter(x => x.grade === 'good' || x.grade === 'easy' || x.result === 'pass').length;
    return { n: rows.length, ok, pct: Math.round(ok / rows.length * 100) };
  }
  function repeatedErrors(errors, fromTs) {
    const counts = {};
    (errors || []).forEach(e => { if (e && e.cause && (!fromTs || e.ts >= fromTs)) counts[e.cause] = (counts[e.cause] || 0) + 1; });
    return Object.keys(counts).map(cause => ({ cause, count: counts[cause] })).sort((a, b) => b.count - a.count || a.cause.localeCompare(b.cause));
  }
  function dashboardDecision(m) {
    m = m || {};
    if (m.sleepAvg != null && m.sleepAvg < 6 || m.energyAvg != null && m.energyAvg <= 2) {
      return { id: 'reduce-load', text: 'این هفته بار را حدود ۱۵٪ کم کن و خواب را تثبیت کن؛ ساعت اضافه نزن.' };
    }
    if (m.overdueReturns >= 4) return { id: 'clear-returns', text: 'جلسهٔ بعد را به پاک‌سازی بازگشت‌های سررسیدشده بده، نه واحد تازه.' };
    if (m.delayedPct != null && m.delayedN >= 5 && m.delayedPct < 60) {
      return { id: 'worked-examples', text: 'دقت بازگشت تأخیری پایین است؛ مثال حل‌شده و فاصلهٔ کوتاه‌تر را بیشتر کن و ورودی تازه را کم کن.' };
    }
    if (m.formatErrors >= 2) return { id: 'format', text: 'در همهٔ تمرین‌های این هفته اول اسکلت پاسخ را ببند؛ خطای قالبی دارد تکرار می‌شود.' };
    if (m.topErrorCount >= 3) return { id: 'error-cause', text: 'یک علت خطا تکرار شده است؛ تمرین اختصاصی همان علت را در برنامهٔ این هفته بگذار.' };
    if (m.weakLesson) return { id: 'weak-lesson', text: 'سهم زمان هفتهٔ بعد را از درس قوی به «' + m.weakLesson + '» منتقل کن.' };
    if (m.delayedPct != null && m.delayedN >= 10 && m.delayedPct > 90) {
      return { id: 'raise-difficulty', text: 'بازیابی تأخیری خیلی آسان شده است؛ فاصله، تازگی مسئله یا دشواری را بیشتر کن.' };
    }
    return { id: 'continue', text: 'مسیر فعلی را ادامه بده؛ واحد بعدی فقط با جلسهٔ کامل و بازگشت زمان‌دار بسته شود.' };
  }
  function unitStrength(input) {
    input = input || {};
    if (input.repeatedErrors >= 2 || input.accuracy != null && input.accuracy < 60 || input.writtenScore != null && input.writtenScore < 10) return 'weak';
    if (delayedPassed(input.session) || input.accuracy != null && input.accuracy >= 85 && !input.repeatedErrors) return 'strong';
    return 'normal';
  }
  function minimumPlan(input) {
    input = input || {};
    const overdue = (input.overdue || []).slice();
    const spread = overdue.map((item, i) => Object.assign({}, item, { suggestedOffset: Math.floor(i / Math.max(1, input.perDay || 1)) }));
    return {
      minutes: 25,
      tasks: ['بازگشت‌های سررسیدشده تا سقف زمانی امروز', 'یک مسئلهٔ کوتاه بدون برچسب با بازخورد', 'ثبت خطا و بستن روز؛ بدون بدهی جبرانی'],
      spread,
      rule: 'فردا دو برابر نکن؛ عقب‌مانده‌ها پخش می‌شوند و از واحد قوی کم می‌شود.',
    };
  }
  function archiveLearning(S, meta) {
    if (!isObj(S)) return 0;
    const L = ensureLearning(S);
    const has = Object.keys(L.sessions).length || L.reviewLog.length || Object.keys(L.wellbeing).length ||
      Object.keys(L.minimumDays).length || Object.keys(L.reserveOverrides).length || L.mixed.length;
    if (!isObj(S.archive)) S.archive = { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] };
    if (!Array.isArray(S.archive.learning)) S.archive.learning = [];
    if (has) {
      const m = isObj(meta) ? meta : {};
      S.archive.learning.push({ v: 1, archivedAt: m.archivedAt || Date.now(), reason: m.reason || 'fresh-restart', start: m.start || null, exam: m.exam || null, state: clone(L) });
    }
    S.learning = emptyLearning();
    return has ? 1 : 0;
  }

  const Pure = {
    SESSION_STEPS, SCHEMA_FIELDS, RETURN_TASKS, CONFIDENCE, emptyLearning, ensureLearning,
    sessionKey, emptySession, getSession, sessionComplete, refreshSession, delayedPassed, unitStatus,
    coreCount, splitCoreReserve, normalizeConfidence, confidenceNeedsReturn,
    reviewEstimateMinutes, reviewPriority, sortReviewKeys, selectDueReviews, selectAutoCards,
    delayedAccuracy, repeatedErrors, dashboardDecision, unitStrength, minimumPlan, archiveLearning,
  };

  if (typeof window === 'undefined' || !window.App) return Pure;
  const App = window.App;
  const { h, fa } = App;
  App.learningState = function () { return ensureLearning(App.S); };
  App.unitSession = function (day, cycle, create) { return getSession(App.S, day, cycle, create); };
  App.recordReviewOutcome = function (key, item, grade) {
    const L = App.learningState();
    L.reviewLog.push({ ts: Date.now(), date: App.today(), key, type: item && item.t, day: item && item.day, grade, delayed: !!(item && item.due && item.due < App.today()) });
    if (L.reviewLog.length > 2000) L.reviewLog = L.reviewLog.slice(-2000);
  };
  App.recordReturnResult = function (units, back, result) {
    (units || []).forEach(it => {
      const s = getSession(App.S, it.unit, it.cycle, true);
      s.returns[back] = { result, ts: Date.now(), date: App.today() };
      const L = App.learningState();
      L.reviewLog.push({ ts: Date.now(), date: App.today(), key: 'return:' + it.id + ':b' + back, type: 'return', day: it.unit, result, delayed: back >= 10 });
    });
    App.save();
  };
  App.unitStrength = function (day) {
    const a = App.accOf ? App.accOf(day) : null;
    const errors = ((App.S.exam && App.S.exam.errors) || []).filter(e => e.day === day).length;
    const session = getSession(App.S, day, 1, false);
    return unitStrength({ accuracy: a && a.n >= 3 ? a.pct : null, repeatedErrors: errors, session });
  };

  App.renderSessionCard = function (day, cycle, parsed) {
    const s = getSession(App.S, day, cycle || 1, true);
    const box = h('div', { class: 'card learning-session' });
    function draw() {
      refreshSession(s);
      const status = unitStatus({ read: !!App.S.read[day], session: s });
      const statusLabel = { 'not-started': 'شروع‌نشده', read: 'فقط خوانده‌شده؛ هنوز آموخته حساب نمی‌شود', 'session-complete': 'جلسه کامل؛ در انتظار بازگشت تأخیری', 'delayed-passed': 'در بازگشت تأخیری عبور کرده' }[status];
      box.innerHTML = '';
      box.append(h('div', { class: 'rowline' }, h('b', null, 'جلسهٔ یادگیری واحد · دور ' + fa(cycle || 1)),
        h('span', { class: 'badge ' + (status === 'delayed-passed' ? 'ok' : status === 'session-complete' ? 'mid' : '') }, statusLabel)),
        h('p', { class: 'mut' }, 'تیک برنامه جدا از این معیار است و در اختیار خودت می‌ماند. واحد وقتی از خواندن جلوتر می‌رود که پاسخ تولید کنی، مسئلهٔ تازه حل کنی و در بازگشت تأخیری هم عبور کنی.'));
      SESSION_STEPS.forEach(step => {
        const cb = h('input', { type: 'checkbox', checked: s.checks[step.id] ? true : null, onchange: () => {
          if (cb.checked) s.checks[step.id] = Date.now(); else delete s.checks[step.id];
          refreshSession(s); App.save(); draw();
        } });
        box.append(h('label', { class: 'chk learning-step' }, cb, h('span', null, h('b', null, step.label), h('small', null, step.hint))));
      });
      const details = h('details', { class: 'learning-schema' }, h('summary', null, 'طرحوارهٔ یک‌صفحه‌ای این واحد'));
      SCHEMA_FIELDS.forEach(([id, label]) => {
        const ta = h('textarea', { rows: 2, placeholder: label, oninput: () => { s.schema[id] = ta.value; App.save(); } }, s.schema[id] || '');
        details.append(h('label', { class: 'fld' }, label, ta));
      });
      box.append(details);
      const errSel = h('select', null,
        h('option', { value: '', selected: !s.errorState ? true : null }, 'وضعیت خطا را مشخص کن'),
        h('option', { value: 'logged', selected: s.errorState === 'logged' ? true : null }, 'خطا/نقطهٔ ضعف ثبت شد'),
        h('option', { value: 'none', selected: s.errorState === 'none' ? true : null }, 'خطای مهمی نبود'));
      errSel.addEventListener('change', () => { s.errorState = errSel.value; if (errSel.value) s.checks.error = Date.now(); refreshSession(s); App.save(); draw(); });
      const errNote = h('input', { type: 'text', placeholder: 'نقطهٔ ضعف یا نشانهٔ تشخیص در صورت مسئله', value: s.errorNote || '', oninput: () => { s.errorNote = errNote.value; App.save(); } });
      box.append(h('div', { class: 'two' }, h('label', { class: 'fld' }, 'خطا', errSel), h('label', { class: 'fld' }, 'یادداشت خطا', errNote)));
      const split = splitCoreReserve((parsed && parsed.tests) || [], day, 'test');
      const wSplit = splitCoreReserve((parsed && parsed.written) || [], day, 'written');
      box.append(h('p', { class: 'mut' }, 'هستهٔ چرخهٔ اول: تست‌های ۱ تا ' + fa(split.coreCount) + ' و پروندهٔ اول. ' +
        fa(split.reserve.length) + ' تست و ' + fa(wSplit.reserve.length) + ' پرونده ذخیره‌اند تا سنجش چرخهٔ دوم واقعی بماند؛ استفاده از ذخیره فقط با انتخاب آگاهانه.' +
        (wSplit.real.length ? ' ' + fa(wSplit.real.length) + ' سؤال واقعی جدا از هسته و ذخیره است.' : '')),
        h('div', { class: 'row' },
          split.core.length ? h('a', { class: 'btn pri sm', href: '#/quiz/day/' + day + '?scope=core&cycle=' + (cycle || 1) }, 'تست‌های هسته') : null,
          wSplit.core.length ? h('a', { class: 'btn sm', href: '#/write?day=' + day + '&scope=core' }, 'پروندهٔ هسته') : null,
          wSplit.real.length ? h('a', { class: 'btn sm', href: '#/write?day=' + day + '&scope=real' }, 'سؤال واقعی') : null,
          h('a', { class: 'btn ghost sm', href: '#/tests?mixed=1' }, 'مسئلهٔ مخلوط بدون برچسب')));
    }
    draw();
    return box;
  };
  return Pure;
});
