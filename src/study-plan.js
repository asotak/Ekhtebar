/* study-plan.js — برنامهٔ مطالعهٔ سه‌دوره‌ای اختبار
   منطق خالص زمان‌بندی (قابل تست در Node) + رابط کاربری فارسی.
   مطالعهٔ اختیاری هر درس همیشه آزاد است و باز کردن آن، تکلیف اجباری را انجام‌شده نمی‌کند؛
   تکمیل اجباری فقط با تیک صریح «انجام شد» ثبت می‌شود. */
(function (root) {
  'use strict';

  /* ---------- منطق خالص ---------- */
  const UNITS = 178;
  const CYCLES = [
    { n: 1, label: 'دور اول · عمیق', days: 60, per: 3, hint: 'جلسهٔ کامل: پیش‌بازیابی، طرحواره، مثال حل‌شده، مسئلهٔ تازه، ثبت خطا و بازیابی پایانی؛ فقط تست و پروندهٔ هسته.' },
    { n: 2, label: 'دور دوم · تثبیت', days: 45, per: 4, hint: 'بازیابی و تمایز: اول مسئلهٔ مخلوط بدون برچسب و ذخیرهٔ دست‌نخورده، بعد فقط گره‌های خطا و تردید.' },
    { n: 3, label: 'دور سوم · آزمون و مرور', days: 28, per: 7, hint: 'عملکرد انتخابی: واحد قوی نمونه‌برداری کوتاه، واحد ضعیف مسئله و شبیه‌سازی کامل؛ وزن اصلی با سؤال ادوار، کتبی، شفاهی و یافتن ماده.' },
  ];
  const TOTAL_DAYS = CYCLES.reduce((s, c) => s + c.days, 0); // 133
  const DEFAULTS = { v: 2, start: '2026-12-09', exam: '2027-05-10', done: {}, reviewDone: {}, mockDone: {}, archives: [], legacyMigrated: false };

  const pad = n => String(n).padStart(2, '0');
  function parseD(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
  function fmtD(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function addDays(s, n) { const d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return fmtD(d); }
  function diffDays(a, b) { return Math.round((parseD(b) - parseD(a)) / 86400000); }
  function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && fmtD(parseD(s)) === s; }

  function defaultState(today) {
    const start = isDate(today) ? today : DEFAULTS.start;
    const standard = addDays(start, TOTAL_DAYS);
    // تاریخ آزمون اعلام‌شدهٔ کاربر ۲۰ اردیبهشت ۱۴۰۶ است؛ اگر از پایان استاندارد دیرتر است، حاشیهٔ امن می‌شود.
    const exam = DEFAULTS.exam > standard ? DEFAULTS.exam : standard;
    return { v: 2, start, exam, done: {}, reviewDone: {}, mockDone: {}, archives: [], legacyMigrated: true };
  }
  function validateDates(start, exam) { return isDate(start) && isDate(exam) && diffDays(start, exam) > 0; }

  function normalizeState(raw, today) {
    const hasRaw = raw && typeof raw === 'object' && !Array.isArray(raw);
    if (!hasRaw) return defaultState(today);
    const s = Object.assign({}, DEFAULTS, raw);
    if (!isDate(s.start)) s.start = isDate(today) ? today : DEFAULTS.start;
    if (!isDate(s.exam)) s.exam = addDays(s.start, TOTAL_DAYS);
    for (const k of ['done', 'reviewDone', 'mockDone']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    if (!Array.isArray(s.archives)) s.archives = [];
    // مهاجرت یک‌بارهٔ حالت دست‌نخوردهٔ نسخهٔ قبلی؛ پس از ثبت پرچم، انتخاب عمدی همان تاریخ‌ها برگردانده نمی‌شود.
    const untouched = !Object.keys(s.done).length && !Object.keys(s.reviewDone).length && !Object.keys(s.mockDone).length;
    if (!s.legacyMigrated && untouched && s.start === '2026-12-10' && (s.exam === '2027-04-22' || s.exam === '2027-03-20')) { s.start = DEFAULTS.start; s.exam = DEFAULTS.exam; }
    // پیش‌فرض اشتباه قبلی (۱ اردیبهشت) فقط وقتی دست‌نخورده است به تاریخ اعلام‌شده اصلاح می‌شود.
    if (untouched && s.exam === '2027-04-21') s.exam = DEFAULTS.exam;
    s.legacyMigrated = true;
    if (diffDays(s.start, s.exam) <= 0) s.exam = addDays(s.start, TOTAL_DAYS);
    s.v = 2;
    return s;
  }

  /* مدت هر دور: اگر فاصلهٔ شروع تا آزمون کمتر از ۱۳۳ روز باشد، دورها متناسب فشرده می‌شوند؛
     اگر بیشتر باشد، برنامهٔ استاندارد حفظ و روزهای اضافه حاشیهٔ امن‌اند. */
  function cycleDurations(start, exam) {
    const available = diffDays(start, exam);
    if (available <= 0) return { ok: false, available, durations: CYCLES.map(c => c.days), compressed: false, buffer: 0 };
    if (available >= TOTAL_DAYS) return { ok: true, available, durations: CYCLES.map(c => c.days), compressed: false, buffer: available - TOTAL_DAYS };
    if (available < CYCLES.length) return { ok: true, available, durations: CYCLES.map(() => 1), compressed: true, buffer: 0, overflow: CYCLES.length - available };
    const raw = CYCLES.map(c => Math.max(1, Math.round(c.days * available / TOTAL_DAYS)));
    let sum = raw.reduce((a, b) => a + b, 0);
    while (sum > available) { const i = raw.indexOf(Math.max(...raw)); if (raw[i] <= 1) break; raw[i]--; sum--; }
    while (sum < available) { raw[0]++; sum++; }
    return { ok: true, available, durations: raw, compressed: true, buffer: 0 };
  }

  /* بازهٔ هر درس؛ توزیع روزانه ترکیبی (interleaved) است: هر روز از چند درس متفاوت،
     با حفظ ترتیب واحدهای هر درس و توزیع وزنی متناسب با حجم درس‌ها تا همهٔ درس‌ها
     تقریباً هم‌زمان در پایان دور تمام شوند و هیچ روزی تک‌درسی نشود. */
  const LESSONS = [
    { from: 1, to: 34 }, { from: 35, to: 61 }, { from: 62, to: 81 }, { from: 82, to: 110 },
    { from: 111, to: 137 }, { from: 138, to: 162 }, { from: 163, to: 178 },
  ];

  /* تعداد واحد هر روز: متعادل و بدون روز خالی یا تک‌واحدیِ پایانی
     (دور اول: ۵۸ روز سه‌واحدی و ۲ روز دوواحدی؛ دور دوم: ۴۳ روز چهارواحدی و ۲ روز سه‌واحدی). */
  function distribute(days) {
    return Array.from({ length: days }, (_, i) =>
      Math.round((i + 1) * UNITS / days) - Math.round(i * UNITS / days));
  }

  /* ترتیب ترکیبی واحدها در یک دور: هر روز درس‌هایی انتخاب می‌شوند که نسبتِ
     واحد باقی‌مانده به روزهای باقی‌مانده‌شان بیشتر است (توزیع وزنی)؛ تکرار یک درس
     در یک روز فقط وقتی مجاز است که واحدهایش از روزهای باقی‌مانده بیشتر باشد
     (مثل مدنی در دور سوم) یا چارهٔ دیگری نباشد. قطعی و بدون تصادف. */
  function interleavedUnits(days) {
    const counts = distribute(days);
    const assigned = LESSONS.map(() => 0);
    const next = LESSONS.map(l => l.from);
    const out = [];
    counts.forEach((count, di) => {
      const daysLeft = days - di;
      const used = new Map();
      for (let k = 0; k < count; k++) {
        let best = -1, bestScore = -Infinity;
        LESSONS.forEach((l, i) => {
          const rem = (l.to - l.from + 1) - assigned[i];
          if (rem <= 0) return;
          const u = used.get(i) || 0;
          let score = rem / daysLeft - u * 0.2;
          if (u > 0 && rem <= daysLeft) score -= 10; // تکرار اجتناب‌پذیر در یک روز ممنوع
          if (score > bestScore) { bestScore = score; best = i; }
        });
        used.set(best, (used.get(best) || 0) + 1);
        assigned[best]++;
        out.push(next[best]++);
      }
    });
    return out;
  }

  function buildSchedule(start, exam) {
    const info = cycleDurations(start, exam);
    const items = [];
    let offset = 0;
    CYCLES.forEach((c, ci) => {
      const days = info.durations[ci];
      const counts = distribute(days);
      const units = interleavedUnits(days);
      let pos = 0;
      counts.forEach((count, di) => {
        for (let k = 0; k < count; k++, pos++) {
          const unit = units[pos];
          items.push({ id: 'c' + c.n + '-u' + unit, cycle: c.n, unit, date: addDays(start, offset + di), dayIndex: offset + di });
        }
      });
      offset += days;
    });
    return { items, info, finish: addDays(start, offset - 1), totalDays: offset };
  }

  function cycleDailyRange(info, cycle) {
    const counts = distribute(info.durations[cycle - 1]);
    return { min: Math.min(...counts), max: Math.max(...counts) };
  }
  function cycleHint(cycle, info) {
    const r = cycleDailyRange(info, cycle);
    const per = r.min === r.max ? r.min : r.min + ' تا ' + r.max;
    if (cycle === 1) return 'هر روز ' + per + ' واحد از درس‌های متفاوت؛ جلسهٔ کامل با پیش‌بازیابی، طرحواره، مثال حل‌شده، مسئلهٔ تازه، ثبت خطا و بازیابی پایانی. فقط هستهٔ تست و پرونده مصرف شود.';
    if (cycle === 2) return 'هر روز ' + per + ' واحد از درس‌های متفاوت؛ اول بازیابی و مسئلهٔ مخلوط بدون برچسب، بعد فقط جاهایی را بخوان که غلط زدی، مردد بودی یا حدس زدی.';
    return 'هر روز ' + per + ' واحد، اما نابرابر: قوی‌ها نمونه‌برداری کوتاه، ضعیف‌ها و خطاهای تکراری مسئله و شبیه‌سازی کامل؛ وزن اصلی با سؤال ادوار، جلسهٔ کتبی، شفاهی پیگیرانه و یافتن ماده.';
  }
  // کلیدهای پایدار مرور/آزمون بر اساس جایگاه در برنامه‌اند، نه تاریخ؛ با تغییر تاریخ دوباره ظاهر نمی‌شوند.
  function reviewTasks(s, items) {
    const byDate = new Map();
    items.forEach(it => { if (!byDate.has(it.date)) byDate.set(it.date, []); byDate.get(it.date).push(it); });
    const out = [];
    byDate.forEach((units, date) => {
      [1, 3, 10, 21].forEach(back => {
        const key = 'rev:c' + units[0].cycle + ':d' + units[0].dayIndex + ':b' + back;
        const legacyKey = 'rev:' + addDays(date, back);
        const task = ({ 1: 'بازیابی ارکان و یک دام', 3: 'مسئلهٔ کوتاه و تست‌های خطادار/مردد', 10: 'مسئلهٔ بدون برچسب و تمایز نهاد مشابه', 21: 'بازیابی فشردهٔ مهلت/مرجع/استثنا و شفاهی کوتاه' })[back];
        out.push({ back, date, dueDate: addDays(date, back), units, key, legacyKey, task,
          done: !!(s.reviewDone[key] || s.reviewDone[legacyKey]),
          mandatoryDone: units.filter(it => s.done[it.id]).length });
      });
    });
    return out.sort((a, b) => a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : a.back - b.back);
  }
  function mockTasks(s, finish) {
    const out = [];
    for (let week = 1; ; week++) {
      const date = addDays(s.start, week * 7 - 1);
      if (date > finish || date >= s.exam) break;
      const key = 'mock:w' + week, legacyKey = 'mock:' + date;
      out.push({ week, date, key, legacyKey, done: !!(s.mockDone[key] || s.mockDone[legacyKey]) });
    }
    return out;
  }
  function changeDates(state, start, exam) {
    if (!validateDates(start, exam)) return null;
    const s = normalizeState(state);
    const oldItems = buildSchedule(s.start, s.exam).items;
    const reviewDone = {}, mockDone = {};
    reviewTasks(s, oldItems).forEach(r => { if (r.done) reviewDone[r.key] = s.reviewDone[r.key] || s.reviewDone[r.legacyKey] || 1; });
    mockTasks(s, buildSchedule(s.start, s.exam).finish).forEach(m => { if (m.done) mockDone[m.key] = s.mockDone[m.key] || s.mockDone[m.legacyKey] || 1; });
    return Object.assign({}, s, { start, exam, reviewDone, mockDone, legacyMigrated: true, v: 2 });
  }

  /* شروع تازه با جابه‌جایی تاریخ فرق دارد: تیک‌های قبلی بایگانی می‌شوند و واحدهای شروع، انجام‌نشده‌اند. */
  function freshRestart(state, start, exam, ts) {
    if (!validateDates(start, exam)) return null;
    const s = normalizeState(state);
    const archives = (s.archives || []).slice();
    if (Object.keys(s.done).length || Object.keys(s.reviewDone).length || Object.keys(s.mockDone).length) {
      archives.push({ archivedAt: ts || Date.now(), start: s.start, exam: s.exam,
        done: Object.assign({}, s.done), reviewDone: Object.assign({}, s.reviewDone), mockDone: Object.assign({}, s.mockDone) });
    }
    return { v: 2, start, exam, done: {}, reviewDone: {}, mockDone: {}, archives, legacyMigrated: true };
  }

  function status(state, today, courses) {
    const s = state ? normalizeState(state, today) : normalizeState(null);
    const { items, info, finish } = buildSchedule(s.start, s.exam);
    const done = items.filter(it => s.done[it.id]);
    const todayItems = items.filter(it => it.date === today);
    const overdue = items.filter(it => it.date < today && !s.done[it.id])
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.dayIndex - b.dayIndex);
    const aheadItems = done.filter(it => it.date > today);
    const expected = items.filter(it => it.date <= today).length;
    const remaining = items.length - done.length;
    const complete = remaining === 0;
    const daysToExam = diffDays(today, s.exam);
    const daysToFinish = diffDays(today, finish);
    const totalPlanDays = info.durations.reduce((a, b) => a + b, 0);
    const pace = complete ? 0 : today > finish ? null
      : Math.round(remaining / (today < s.start ? totalPlanDays : Math.max(1, daysToFinish + 1)) * 10) / 10;
    const phase = today < s.start ? 'before' : today > s.exam ? 'after' : today === s.exam ? 'exam-day'
      : today > finish ? 'buffer' : 'active';
    const nextDate = (items.find(it => it.date > today) || {}).date || null;
    const nextItems = nextDate ? items.filter(it => it.date === nextDate) : [];
    const todayComplete = todayItems.length > 0 && todayItems.every(it => s.done[it.id]);
    const focusDate = phase === 'before' ? nextDate : todayItems.length ? today : null;
    const focusItems = phase === 'before' ? nextItems : todayItems;
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const byCycle = CYCLES.map(c => {
      const all = items.filter(it => it.cycle === c.n);
      const d = all.filter(it => s.done[it.id]).length;
      return { cycle: c.n, label: c.label, done: d, total: all.length, pct: pct(d, all.length) };
    });
    const byLesson = (courses || []).filter(c => c.from).map(c => {
      const all = items.filter(it => it.unit >= c.from && it.unit <= c.to);
      const d = all.filter(it => s.done[it.id]).length;
      return { id: c.id, name: c.name, color: c.c, done: d, total: all.length, pct: pct(d, all.length) };
    });
    const allReviews = reviewTasks(s, items).map(r => Object.assign({}, r, { overdue: r.dueDate < today && !r.done }));
    const reviews = allReviews.filter(r => r.dueDate <= today && (!r.done || r.dueDate === today));
    const overdueReviews = reviews.filter(r => r.overdue);
    const allMocks = mockTasks(s, finish).map(m => Object.assign({}, m, { overdue: m.date < today && !m.done }));
    const mocks = allMocks.filter(m => m.date <= today && (!m.done || m.date === today));
    const overdueMocks = mocks.filter(m => m.overdue);
    const mock = mocks.find(m => !m.done) || mocks.find(m => m.date === today) || null;
    const behindTasks = overdue.length + overdueReviews.length + overdueMocks.length;
    const primaryState = phase === 'before' ? 'before-start' : phase === 'after' ? 'after-exam'
      : phase === 'exam-day' ? 'exam-day' : phase === 'buffer' ? 'buffer'
      : behindTasks ? 'overdue' : todayItems.length && !todayComplete ? 'today-incomplete' : 'today-complete';
    const currentCycle = phase === 'before' ? 1 : phase === 'buffer' || phase === 'after' ? 3
      : (todayItems[0] || nextItems[0] || overdue[0] || items[items.length - 1]).cycle;
    return {
      state: s, items, info, finish, todayItems, todayComplete, nextDate, nextItems, focusDate, focusItems,
      phase, primaryState, complete, overdue, aheadItems, reviews, overdueReviews, mocks, overdueMocks, mock,
      doneCount: done.length, total: items.length, pct: pct(done.length, items.length),
      expected, behind: overdue.length, behindTasks, ahead: aheadItems.length, daysToFinish,
      onTrack: behindTasks === 0, remaining, daysToExam, pace, byCycle, byLesson, currentCycle,
    };
  }

  /* باز کردن اختیاری یک درس هیچ اثری بر تکالیف اجباری ندارد. */
  function openOptional(state, unit) { void unit; return normalizeState(state); }
  function toggleDone(state, itemId, ts, today) {
    const s = normalizeState(state, today);
    if (today) {
      const it = buildSchedule(s.start, s.exam).items.find(x => x.id === itemId);
      if (!it || it.date > today) return s; // تکلیف آینده فقط پیش‌نمایش است؛ تیک جلوترِ موجود حفظ می‌شود
    }
    s.done = Object.assign({}, s.done);
    if (s.done[itemId]) delete s.done[itemId]; else s.done[itemId] = ts || Date.now();
    return s;
  }

  const Pure = { UNITS, CYCLES, LESSONS, TOTAL_DAYS, DEFAULTS, addDays, diffDays, isDate, defaultState, validateDates, normalizeState, cycleDurations, distribute, interleavedUnits, buildSchedule, cycleDailyRange, cycleHint, reviewTasks, mockTasks, changeDates, freshRestart, status, openOptional, toggleDone };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pure;
  root.StudyPlan = Pure;

  /* ---------- رابط کاربری ---------- */
  if (typeof window === 'undefined' || !window.App) return;
  const App = window.App;
  const { h, fa } = App;
  let cache = null, saveQueue = Promise.resolve();

  function syncGoal() {
    if (App.S && App.S.settings && cache && App.S.settings.goal !== cache.exam) { App.S.settings.goal = cache.exam; App.save(); }
  }
  App.loadPlan = async function () {
    if (!cache) {
      const raw = await App.idb.get('studyPlan');
      cache = normalizeState(raw, App.today());
      if (JSON.stringify(raw) !== JSON.stringify(cache)) await App.savePlan();
      syncGoal();
    }
    return cache;
  };
  App.setPlanDates = async function (start, exam) {
    await App.loadPlan();
    const next = changeDates(cache, start, exam);
    if (!next) return false;
    cache = next; syncGoal(); await App.savePlan(); return true;
  };
  App.savePlan = function () {
    const snapshot = JSON.parse(JSON.stringify(cache));
    saveQueue = saveQueue.catch(() => {}).then(() => App.idb.set('studyPlan', snapshot));
    return saveQueue;
  };
  App.planSnapshot = async function () { await App.loadPlan(); await saveQueue; return JSON.parse(JSON.stringify(cache)); };
  App.restorePlan = async function (raw) { cache = normalizeState(raw, App.today()); return App.savePlan(); }; // همگام‌سازی هدف پس از بارگذاری دوباره انجام می‌شود
  App.freshRestartPlan = async function (start, exam) {
    await App.loadPlan();
    const next = freshRestart(cache, start, exam);
    if (!next) return false;
    // اول اعتبار تاریخ قطعی می‌شود، بعد صف مرور بایگانی می‌شود؛ تاریخ نامعتبر چیزی را جابه‌جا نمی‌کند.
    if (window.HistoryPure && window.HistoryPure.archiveReviewQueue) {
      window.HistoryPure.archiveReviewQueue(App.S, {
        reason: 'fresh-restart', start, exam, today: App.today(), archivedAt: Date.now(),
      });
    }
    cache = next; syncGoal();
    const stateSaved = await App.flush();
    const planSaved = await App.savePlan();
    if (App.updBadge) App.updBadge();
    return stateSaved !== false && planSaved !== false;
  };
  App.clearPlan = async function () {
    await App.loadPlan();
    const today = App.today();
    const exam = cache.exam > today ? cache.exam : defaultState(today).exam;
    cache = freshRestart(cache, today, exam); syncGoal(); return App.savePlan();
  };

  // عبور از نیمه‌شب در برنامهٔ باز: وضعیت امروز خودکار تازه می‌شود.
  (function midnight() {
    const now = new Date(); const next = new Date(now); next.setHours(24, 0, 1, 0);
    setTimeout(() => { if (location.hash === '#/' || location.hash === '#/plan' || !location.hash) App.route(true); midnight(); }, next - now);
  })();
  const unitTitle = it => (App.metaOf(it.unit) || {}).title || '';
  const courseName = unit => App.course(App.courseOf(unit)).name;
  const unitLabel = it => courseName(it.unit) + ' · روز ' + fa(it.unit) + (unitTitle(it) ? ' · ' + unitTitle(it) : '');

  function itemRow(it, st, rerender) {
    const isDone = !!st.state.done[it.id];
    const future = it.date > App.today();
    return h('div', { class: 'li big' },
      h('a', { class: 'lt', href: '#/day/' + it.unit + '?cycle=' + it.cycle, style: 'text-decoration:none' },
        h('b', null, courseName(it.unit) + ' · روز ' + fa(it.unit)),
        h('small', null, (unitTitle(it) ? unitTitle(it) + ' · ' : '') + 'دور ' + fa(it.cycle) + ' · ' + App.jal(it.date, true) +
          (it.cycle === 3 && App.unitStrength ? ' · ' + ({ strong: 'قوی: نمونه‌برداری کوتاه', weak: 'ضعیف: مسئله و شبیه‌سازی کامل', normal: 'معمولی: بازیابی و مسئلهٔ مخلوط' })[App.unitStrength(it.unit)] : ''))),
      future
        ? h('span', { class: 'badge' }, isDone ? '✓ جلوتر انجام شده' : 'پیش‌نمایش')
        : h('button', {
          class: 'btn sm' + (isDone ? ' good' : ' pri'), type: 'button', 'aria-pressed': isDone ? 'true' : 'false',
          title: isDone ? 'برداشتن تیک انجام‌شده' : 'ثبت انجام‌شدن این واحد',
          onclick: async () => { if (isDone && !confirm('تیک انجام‌شدن این واحد برداشته شود؟')) return; cache = toggleDone(cache, it.id, Date.now(), App.today()); if (await App.savePlan() === false) App.toast('ذخیرهٔ برنامه انجام نشد'); rerender(); },
        }, isDone ? '✓ انجام شد · برداشتن تیک' : 'انجام شد'));
  }

  function groupedItems(items, st, rerender) {
    const groups = new Map();
    items.forEach(it => {
      const c = courseName(it.unit);
      if (!groups.has(c)) groups.set(c, []);
      groups.get(c).push(it);
    });
    const out = [];
    groups.forEach((list, c) => {
      out.push(h('h3', { class: 'gh2' }, c));
      list.forEach(it => out.push(itemRow(it, st, rerender)));
    });
    return out;
  }

  App.renderPlanCard = async function (box) {
    const state = await App.loadPlan();
    const today = App.today();
    const st = status(state, today, App.COURSES);
    const rerender = () => App.renderPlanCard(box);
    const focusLeft = st.focusItems.filter(it => !st.state.done[it.id]);
    const badge = st.complete ? 'هر سه دور کامل شد'
      : st.behindTasks ? fa(st.behindTasks) + ' کار عقب'
      : st.phase === 'before' ? 'شروع: ' + App.jal(state.start, true) : 'سرِ برنامه';
    const focusTitle = st.phase === 'before' ? 'امروز تکلیف اجباری ندارید · شروع ' + App.jal(state.start, true)
      : st.todayItems.length ? 'تکلیف اجباری امروز · ' + App.jal(today, true)
      : st.phase === 'exam-day' ? 'امروز روز آزمون تقریبی است'
      : st.phase === 'after' ? 'تاریخ آزمون گذشته است' : 'امروز تکلیف اجباری تازه‌ای نیست';
    const extra = [];
    if (st.overdue.length) extra.push(fa(st.overdue.length) + ' واحد عقب‌مانده');
    if (st.overdueReviews.length) extra.push(fa(st.overdueReviews.length) + ' مرور عقب‌افتاده');
    if (st.overdueMocks.length) extra.push(fa(st.overdueMocks.length) + ' آزمون هفتگی عقب‌افتاده');
    const dueToday = st.reviews.filter(r => r.dueDate === today && !r.done).length + st.mocks.filter(m => m.date === today && !m.done).length;
    if (dueToday) extra.push(fa(dueToday) + ' مرور/آزمون امروز');
    let footer;
    if (st.complete) footer = 'آفرین؛ هر سه دور تمام شده است.';
    else if (st.phase === 'before') footer = 'این‌ها فقط پیش‌نمایش اولین روزند؛ مطالعهٔ اختیاری آزاد است و تکلیف اجباری از ' + App.jal(state.start, true) + ' شروع می‌شود.';
    else if (st.todayItems.length && focusLeft.length) footer = fa(focusLeft.length) + ' واحد از تکلیف امروز مانده است' + (extra.length ? '؛ ' + extra.join('، ') + ' هم داری' : '') + '. مطالعهٔ اختیاری جای تکلیف اجباری را نمی‌گیرد.';
    else if (extra.length) footer = (st.todayComplete ? 'تکلیف امروز کامل شده، اما ' : '') + extra.join('، ') + ' باقی است.';
    else if (st.todayComplete) footer = 'تکلیف امروز کامل شده است.';
    else footer = st.remaining ? fa(st.remaining) + ' واحد برای جبران باقی است.' : 'تکلیف تازه‌ای نیست.';
    box.innerHTML = '';
    box.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, 'برنامهٔ سه‌دوره‌ای اختبار'),
        h('span', { class: 'badge ' + (st.behindTasks ? 'bad' : 'ok') }, badge)),
      h('div', { class: 'progress' }, h('i', { style: 'width:' + st.pct + '%' })),
      h('p', { class: 'mut' }, 'پیشرفت کل: ' + fa(st.pct) + '٪ (' + fa(st.doneCount) + ' از ' + fa(st.total) + ') · دور ' + fa(st.currentCycle) +
        (st.daysToExam >= 0 ? ' · ' + fa(st.daysToExam) + ' روز تا آزمون تقریبی (' + App.jal(state.exam, true) + ')' : ' · تاریخ آزمون گذشته است')),
      h('b', null, focusTitle),
      ...(st.phase === 'before' && st.focusItems.length ? [h('p', { class: 'mut' }, 'پیش‌نمایش اولین تکلیف · ' + App.jal(st.focusDate, true))] : []),
      ...(st.focusItems.length ? groupedItems(st.focusItems, st, rerender)
        : [h('p', { class: 'mut' }, st.remaining ? 'عقب‌مانده‌ها، مرورها و آزمون‌ها را در صفحهٔ برنامه ببین.' : 'هر سه دور تمام شده است.')]),
      h('p', { class: 'mut' }, footer),
      h('a', { class: 'btn pri sm', href: '#/plan' }, 'برنامهٔ کامل و پیشرفت')));
  };

  App.view.plan = async function (el) {
    const state = await App.loadPlan();
    const today = App.today();
    const st = status(state, today, App.COURSES);
    const rerender = () => App.route(true);

    el.append(h('h1', { class: 'ph' }, 'برنامهٔ مطالعهٔ سه‌دوره‌ای'));
    const rangeText = c => { const r = cycleDailyRange(st.info, c); return r.min === r.max ? fa(r.min) : fa(r.min) + ' تا ' + fa(r.max); };
    el.append(h('p', { class: 'mut' }, 'هر هفت درس، سه دور کامل و ترکیبی: دور اول عمیق (روزی ' + rangeText(1) + ' واحد)، دور دوم تثبیت (روزی ' + rangeText(2) + ' واحد)، دور سوم آزمون و مرور (روزی ' + rangeText(3) + ' واحد از درس‌های مختلف). هیچ روزی فقط یک درس نیست. ' +
      'مطالعهٔ اختیاری همهٔ درس‌ها همیشه آزاد است؛ باز کردن اختیاری یک درس، تکلیف اجباری آن روز را انجام‌شده حساب نمی‌کند.'));

    // وضعیت کلی
    el.append(h('div', { class: 'tiles' },
      h('div', { class: 'tile' + (st.behindTasks ? ' hot' : '') }, h('b', null, fa(st.behindTasks)), h('span', null, 'کار عقب‌افتاده')),
      h('div', { class: 'tile' }, h('b', null, fa(st.pct) + '٪'), h('span', null, 'پیشرفت کل سه دور')),
      h('div', { class: 'tile' }, h('b', null, st.daysToExam >= 0 ? fa(st.daysToExam) : '—'), h('span', null, 'روز تا آزمون')),
      h('div', { class: 'tile' }, h('b', null, st.pace === null ? fa(st.remaining) : fa(String(st.pace).replace('.', '٫'))), h('span', null, st.pace === null ? 'واحد باقی‌مانده برای جبران' : 'میانگین واحد لازم در روز تا پایان برنامه'))));
    el.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, st.complete ? 'هر سه دور کامل شد' : st.phase === 'before' ? 'برنامه هنوز شروع نشده' : st.onTrack ? 'سرِ برنامه‌ای' : 'از برنامه عقبی'),
        h('span', { class: 'mut' }, (st.phase === 'before' ? 'امروز تکلیف اجباری نداری؛ ' : 'باید تا امروز ' + fa(st.expected) + ' واحد تمام می‌شد؛ ') + fa(st.doneCount) + ' واحد تمام شده' + (st.ahead ? ' (' + fa(st.ahead) + ' واحد جلوتر از برنامه)' : '') +
          (st.overdueReviews.length ? ' · ' + fa(st.overdueReviews.length) + ' مرور عقب‌افتاده' : '') + (st.overdueMocks.length ? ' · ' + fa(st.overdueMocks.length) + ' آزمون هفتگی عقب‌افتاده' : '') + '.')),
      h('p', { class: 'mut' }, 'شروع: ' + App.jal(state.start, true) + ' · پایان برنامه: ' + App.jal(st.finish, true) + ' · آزمون: ' + App.jal(state.exam, true) +
        (st.info.overflow ? ' · هشدار: فاصله تا آزمون آن‌قدر کوتاه است که پایان برنامه بعد از آزمون می‌افتد؛ هیچ واحدی حذف نشده است.' : st.info.compressed ? ' · هشدار: فاصله تا آزمون کمتر از ۱۳۳ روز است و دورها فشرده شده‌اند.' : st.info.buffer ? ' · ' + fa(st.info.buffer) + ' روز حاشیهٔ امن بعد از پایان برنامه داری.' : ''))));

    // تکلیف اجباری امروز / بعدی، گروه‌بندی‌شده بر اساس درس
    const focusIsToday = st.todayItems.length > 0;
    el.append(h('h2', { class: 'gh' }, st.phase === 'before' ? 'امروز تکلیف اجباری ندارید · شروع ' + App.jal(state.start, true)
      : focusIsToday ? 'تکلیف اجباری امروز · ' + App.jal(today, true) : 'تکلیف اجباری'));
    const cyc = CYCLES[(st.focusItems[0] || {}).cycle - 1] || CYCLES[st.currentCycle - 1];
    if (cyc) el.append(h('p', { class: 'mut' }, cyc.label + ' — ' + cycleHint(cyc.n, st.info)));
    if (st.phase === 'before' && st.focusItems.length) el.append(h('p', { class: 'mut' },
      'پیش‌نمایش اولین تکلیف · ' + App.jal(st.focusDate, true) + '؛ مطالعهٔ اختیاری آزاد است، اما تیک اجباری از روز شروع فعال می‌شود.'));
    if (st.focusItems.length) groupedItems(st.focusItems, st, rerender).forEach(n => el.append(n));
    else el.append(h('div', { class: 'empty' }, st.remaining ? 'واحد تازه‌ای نمانده؛ عقب‌مانده‌ها و مرورها را انجام بده.' : 'هر سه دور کامل شده است.'));
    if (focusIsToday && st.todayComplete && st.nextItems.length) {
      el.append(h('h3', { class: 'gh2' }, 'پیش‌نمایش فردا · ' + App.jal(st.nextDate, true)));
      groupedItems(st.nextItems, st, rerender).forEach(n => el.append(n));
    }

    // روز حداقلی و بازگشت پس از وقفه: بدون تغییر تاریخ/تیک و بدون بدهی دوبرابری
    const minPlan = window.LearningPure ? window.LearningPure.minimumPlan({ overdue: st.overdue, perDay: 1 }) : null;
    if (minPlan) {
      const L = App.learningState ? App.learningState() : null;
      const minDone = L && L.minimumDays[today];
      el.append(h('div', { class: 'card learning-minimum' },
        h('div', { class: 'rowline' }, h('b', null, 'نسخهٔ حداقلی امروز · حدود ' + fa(minPlan.minutes) + ' دقیقه'),
          h('span', { class: 'badge ' + (minDone ? 'ok' : '') }, minDone ? 'ثبت شده' : 'برای روز بیماری/کاری سنگین')),
        h('p', { class: 'mut' }, minPlan.tasks.join('؛ ') + '. ' + minPlan.rule),
        st.overdue.length ? h('p', { class: 'mut' }, 'پخش شفاف عقب‌مانده‌ها: ' + minPlan.spread.slice(0, 7).map(x => courseName(x.unit) + ' روز ' + fa(x.unit) + ' ← ' + (x.suggestedOffset ? fa(x.suggestedOffset) + ' روز بعد' : 'امروز')).join('، ') + (st.overdue.length > 7 ? ' و بقیه با همین ریتم' : '') + '. تاریخ و تیک برنامه خودکار عوض نمی‌شود.') : null,
        h('div', { class: 'row' }, h('a', { class: 'btn sm', href: '#/review' }, 'مرور امروز'),
          h('a', { class: 'btn sm', href: '#/tests?mixed=1' }, 'مسئله‌های مخلوط'),
          h('button', { class: 'btn sm' + (minDone ? ' good' : ''), type: 'button', onclick: () => {
            if (!L) return;
            if (L.minimumDays[today]) delete L.minimumDays[today]; else L.minimumDays[today] = Date.now();
            App.save(); rerender();
          } }, minDone ? '✓ روز حداقلی انجام شد' : 'ثبت روز حداقلی'))));
    }

    // عقب‌مانده‌ها
    if (st.overdue.length) {
      el.append(h('h2', { class: 'gh' }, 'عقب‌مانده‌ها · ' + fa(st.overdue.length) + ' واحد'));
      st.overdue.slice(0, 30).forEach(it => el.append(itemRow(it, st, rerender)));
      if (st.overdue.length > 30) {
        const rest = h('details', { class: 'wd' }, h('summary', null, 'نمایش ' + fa(st.overdue.length - 30) + ' واحد عقب‌ماندهٔ دیگر'));
        st.overdue.slice(30).forEach(it => rest.append(itemRow(it, st, rerender)));
        el.append(rest, h('p', { class: 'mut' }, 'اول قدیمی‌ترین‌ها را تمام کن.'));
      }
    }

    // مرور فاصله‌دار و آزمون هفتگی: انجام‌نشده‌ها تا انجام باقی می‌مانند
    el.append(h('h2', { class: 'gh' }, 'مرور و آزمون'));
    if (!st.reviews.length && !st.mocks.length) el.append(h('p', { class: 'mut' }, 'امروز مرور فاصله‌دار یا آزمون هفتگی نداری.'));
    st.reviews.forEach(r => {
      el.append(h('div', { class: 'card' },
        h('div', { class: 'rowline' }, h('b', null, 'بازگشت ' + fa(r.back) + ' روزه · ' + r.task + (r.overdue ? ' · عقب‌افتاده' : '')),
          h('span', { class: 'mut' }, 'موعد: ' + App.jal(r.dueDate, true) + ' · واحدهای ' + App.jal(r.date, true))),
        h('p', { class: 'mut' }, 'بدون خواندن دوبارهٔ کل واحد انجامش بده: ' + r.units.map(it => courseName(it.unit) + ' روز ' + fa(it.unit)).join('، ') + (r.mandatoryDone < r.units.length ? ' · توجه: تکلیف اجباری ' + fa(r.units.length - r.mandatoryDone) + ' واحد از این‌ها هنوز تیک نخورده است.' : '')),
        h('div', { class: 'row' },
          h('a', { class: 'btn sm', href: '#/review' }, 'مرور امروز'),
          r.back === 10 ? h('a', { class: 'btn sm', href: '#/tests?mixed=1' }, 'مسئله‌های مخلوط') : null,
          r.back === 21 ? h('a', { class: 'btn sm', href: '#/exam/oral' }, 'شفاهی کوتاه') : null,
          ...r.units.map(it => h('a', { class: 'btn sm ghost', href: '#/day/' + it.unit + '?cycle=' + it.cycle }, courseName(it.unit) + ' · روز ' + fa(it.unit))),
          h('button', { class: 'btn sm good', type: 'button', disabled: r.done ? true : null, title: 'بازیابی موفق بود؛ این بازگشت بسته می‌شود', onclick: async () => { if (r.done) return; cache.reviewDone[r.key] = Date.now(); if (App.recordReturnResult) App.recordReturnResult(r.units, r.back, 'pass'); await App.savePlan(); rerender(); } }, 'عبور کرد'),
          h('button', { class: 'btn sm bad', type: 'button', disabled: r.done ? true : null, title: 'بازیابی موفق نبود؛ برای بازگشت کوتاه‌تر ثبت می‌شود و این موعد بسته می‌شود', onclick: async () => { if (r.done) return; cache.reviewDone[r.key] = Date.now(); if (App.recordReturnResult) App.recordReturnResult(r.units, r.back, 'retry'); await App.savePlan(); rerender(); } }, 'نیاز به بازگشت'),
          h('button', { class: 'btn sm' + (r.done ? ' good' : ''), type: 'button', onclick: async () => {
            if (cache.reviewDone[r.key] || cache.reviewDone[r.legacyKey]) { delete cache.reviewDone[r.key]; delete cache.reviewDone[r.legacyKey]; }
            else cache.reviewDone[r.key] = Date.now();
            await App.savePlan(); rerender();
          } }, r.done ? 'برداشتن تیک مرور' : 'فقط تیک مرور'))));
    });
    st.mocks.forEach(m => el.append(h('div', { class: 'card' },
      h('b', null, 'جلسهٔ نوشتاری هفتگی ' + fa(m.week) + (m.overdue ? ' · عقب‌افتاده از ' + App.jal(m.date, true) : ' · ' + App.jal(m.date, true))),
      h('p', { class: 'mut' }, 'یک جلسهٔ نوشتاری واقعی از یک درس در هر هفته، روی کاغذ و داخل کادر، فقط با مجموعهٔ تمیز کانون؛ درس‌ها را هفته به هفته بچرخان تا هر هفت درس نوبتشان برسد. دستورالعمل کانون تعداد سؤال و مدت جلسه را مشخص نکرده و عددهای برنامه تمرینی‌اند، نه رسمی.'),
      h('div', { class: 'row' },
        h('a', { class: 'btn pri sm', href: '#/exam/written' }, 'تنظیم جلسهٔ نوشتاری واقعی'),
        h('button', { class: 'btn sm' + (m.done ? ' good' : ''), type: 'button', onclick: async () => {
          if (cache.mockDone[m.key] || cache.mockDone[m.legacyKey]) { delete cache.mockDone[m.key]; delete cache.mockDone[m.legacyKey]; }
          else cache.mockDone[m.key] = Date.now();
          await App.savePlan(); rerender();
        } }, m.done ? '✓ آزمون داده شد' : 'آزمون داده شد')))));

    // پیشرفت دورها و درس‌ها
    el.append(h('h2', { class: 'gh' }, 'پیشرفت دورها'));
    st.byCycle.forEach(c => el.append(h('div', { class: 'cp' },
      h('div', { class: 'rowline' }, h('span', null, c.label), h('span', { class: 'mut' }, fa(c.done) + ' از ' + fa(c.total) + ' · ' + fa(c.pct) + '٪')),
      h('div', { class: 'progress' }, h('i', { style: 'width:' + c.pct + '%' })))));
    el.append(h('h2', { class: 'gh' }, 'پیشرفت درس‌ها در هر سه دور'));
    st.byLesson.forEach(c => el.append(h('a', { class: 'cp', href: '#/lib/' + c.id },
      h('div', { class: 'rowline' }, h('span', null, h('span', { class: 'dot', style: 'background:' + c.color }), c.name),
        h('span', { class: 'mut' }, fa(c.done) + ' از ' + fa(c.total) + ' · ' + fa(c.pct) + '٪')),
      h('div', { class: 'progress' }, h('i', { style: 'width:' + c.pct + '%;background:' + c.color })))));

    // مطالعهٔ اختیاری
    el.append(h('h2', { class: 'gh' }, 'مطالعهٔ اختیاری'));
    el.append(h('div', { class: 'card' },
      h('p', { class: 'mut' }, 'هر درسی را هر وقت خواستی آزادانه باز کن؛ هیچ قفلی نیست و مطالعهٔ اختیاری جای تکلیف اجباری امروز را نمی‌گیرد.'),
      h('div', { class: 'quick' }, h('a', { class: 'btn', href: '#/lib' }, 'همهٔ درس‌ها'),
        ...App.COURSES.filter(c => c.from).map(c => h('a', { class: 'btn ghost', href: '#/lib/' + c.id }, c.name)))));

    // تنظیم تاریخ‌ها
    const startLab = h('span', { class: 'mut' }, App.jal(state.start, true));
    const examLab = h('span', { class: 'mut' }, App.jal(state.exam, true));
    const startIn = h('input', { type: 'date', value: state.start, onchange: () => { if (isDate(startIn.value)) startLab.textContent = App.jal(startIn.value, true); } });
    const examIn = h('input', { type: 'date', value: state.exam, onchange: () => { if (isDate(examIn.value)) examLab.textContent = App.jal(examIn.value, true); } });
    el.append(h('h2', { class: 'gh' }, 'تنظیم برنامه'));
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'تاریخ شروع (میلادی در ورودی) · ', startLab, startIn),
      h('label', { class: 'fld' }, 'تاریخ تقریبی آزمون (میلادی در ورودی) · ', examLab, examIn),
      h('p', { class: 'mut' }, 'تاریخ آزمون شنیده‌هاست و رسمی نیست؛ هر وقت قطعی شد اینجا اصلاحش کن. «ذخیرهٔ تاریخ‌ها» فقط موعدها را جابه‌جا می‌کند و تیک‌ها و صف مرور را حفظ می‌کند. «شروع تازه» تیک‌های برنامه، کل صف فعال مرور و وضعیت جلسه/بازگشت یادگیری را بایگانی می‌کند (حذف نمی‌شوند)، واحدهای روز شروع انجام‌نشده دیده می‌شوند و نشان مرور صفر می‌شود؛ خوانده‌شده‌ها، پاسخ تست‌ها، یادداشت‌ها، نوشتنی‌ها و پیشرفت مباحث می‌مانند.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', type: 'button', onclick: async () => {
          if (!validateDates(startIn.value, examIn.value)) { App.toast('تاریخ‌ها معتبر نیستند؛ آزمون باید بعد از شروع باشد'); return; }
          if (!await App.setPlanDates(startIn.value, examIn.value)) { App.toast('تاریخ‌ها معتبر نیستند'); return; }
          App.toast('برنامه به‌روز شد'); rerender();
        } }, 'ذخیرهٔ تاریخ‌ها (حفظ تیک‌ها)'),
        h('button', { class: 'btn bad', type: 'button', onclick: async () => {
          if (!validateDates(startIn.value, examIn.value)) { App.toast('تاریخ‌ها معتبر نیستند؛ آزمون باید بعد از شروع باشد'); return; }
          if (!confirm('شروع تازه از ' + App.jal(startIn.value, true) + '؟ تیک‌های فعلی برنامه، کل صف فعال مرور و وضعیت جلسه/بازگشت یادگیری بایگانی می‌شوند، واحدهای شروع انجام‌نشده خواهند بود و نشان مرور صفر می‌شود. خوانده‌شده‌ها، پاسخ تست‌ها، یادداشت‌ها، نوشتنی‌ها و پیشرفت مباحث دست نمی‌خورد.')) return;
          if (!await App.freshRestartPlan(startIn.value, examIn.value)) { App.toast('ذخیره‌سازی شروع تازه کامل نشد؛ پشتیبان بگیر و دوباره تلاش کن', 5000); return; }
          App.toast('شروع تازه ثبت شد'); rerender();
        } }, 'شروع تازه از تاریخ شروع'))));
  };
})(typeof window !== 'undefined' ? window : globalThis);
