/* study-plan.js — برنامهٔ مطالعهٔ سه‌دوره‌ای اختبار
   منطق خالص زمان‌بندی (قابل تست در Node) + رابط کاربری فارسی.
   مطالعهٔ اختیاری هر درس همیشه آزاد است و باز کردن آن، تکلیف اجباری را انجام‌شده نمی‌کند؛
   تکمیل اجباری فقط با تیک صریح «انجام شد» ثبت می‌شود. */
(function (root) {
  'use strict';

  /* ---------- منطق خالص ---------- */
  const UNITS = 178;
  const CYCLES = [
    { n: 1, label: 'دور اول · عمیق', days: 60, per: 3, hint: 'روش ترکیبی: هر روز ۳ درس متفاوت. هر واحد را عمیق بخوان، بعد تست و یک پروندهٔ فرضی؛ آخر هر واحد ۷ نکتهٔ طلایی را بدون نگاه کردن بازگو کن.' },
    { n: 2, label: 'دور دوم · تثبیت', days: 45, per: 4, hint: 'روش ترکیبی و بازیابی: هر روز ۴ درس متفاوت؛ اول تست و سؤال واقعی، بعد فقط جاهایی را بخوان که غلط زدی یا شک داشتی؛ علت هر غلط را یادداشت کن.' },
    { n: 3, label: 'دور سوم · آزمون و مرور', days: 28, per: 7, hint: 'روش ترکیبی آزمونی: هر روز ۶ تا ۷ واحد از درس‌های مختلف؛ فقط نکته‌های طلایی، فلش‌کارت، غلط‌های قبلی و پاسخ نوشتاری زمان‌دار به سؤال‌های واقعی.' },
  ];
  const TOTAL_DAYS = CYCLES.reduce((s, c) => s + c.days, 0); // 133
  const DEFAULTS = { v: 1, start: '2026-12-09', exam: '2027-04-21', done: {}, reviewDone: {}, mockDone: {} };

  const pad = n => String(n).padStart(2, '0');
  function parseD(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
  function fmtD(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function addDays(s, n) { const d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return fmtD(d); }
  function diffDays(a, b) { return Math.round((parseD(b) - parseD(a)) / 86400000); }
  function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && fmtD(parseD(s)) === s; }

  function normalizeState(raw) {
    const s = Object.assign({}, DEFAULTS, raw && typeof raw === 'object' ? raw : {});
    if (!isDate(s.start)) s.start = DEFAULTS.start;
    if (!isDate(s.exam)) s.exam = DEFAULTS.exam;
    for (const k of ['done', 'reviewDone', 'mockDone']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    // مهاجرت حالت دست‌نخوردهٔ نسخهٔ قبلی (شروع فردا) به شروع امروز؛ پیشرفت موجود هرگز جابه‌جا نمی‌شود.
    const untouched = !Object.keys(s.done).length && !Object.keys(s.reviewDone).length && !Object.keys(s.mockDone).length;
    if (untouched && s.start === '2026-12-10' && (s.exam === '2027-04-22' || s.exam === '2027-03-20')) { s.start = DEFAULTS.start; s.exam = DEFAULTS.exam; }
    if (diffDays(s.start, s.exam) <= 0) s.exam = addDays(s.start, TOTAL_DAYS);
    s.v = 1;
    return s;
  }

  /* مدت هر دور: اگر فاصلهٔ شروع تا آزمون کمتر از ۱۳۳ روز باشد، دورها متناسب فشرده می‌شوند؛
     اگر بیشتر باشد، برنامهٔ استاندارد حفظ و روزهای اضافه حاشیهٔ امن‌اند. */
  function cycleDurations(start, exam) {
    const available = diffDays(start, exam);
    if (available <= 0) return { ok: false, available, durations: CYCLES.map(c => c.days), compressed: false, buffer: 0 };
    if (available >= TOTAL_DAYS) return { ok: true, available, durations: CYCLES.map(c => c.days), compressed: false, buffer: available - TOTAL_DAYS };
    const raw = CYCLES.map(c => Math.max(1, Math.round(c.days * available / TOTAL_DAYS)));
    let sum = raw.reduce((a, b) => a + b, 0);
    while (sum > available) { const i = raw.indexOf(Math.max(...raw)); raw[i]--; sum--; }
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

  function status(state, today, courses) {
    const s = normalizeState(state);
    const { items, info, finish } = buildSchedule(s.start, s.exam);
    const done = items.filter(it => s.done[it.id]);
    const todayItems = items.filter(it => it.date === today);
    const overdue = items.filter(it => it.date < today && !s.done[it.id]);
    const aheadItems = done.filter(it => it.date > today);
    const expected = items.filter(it => it.date <= today).length;
    const remaining = items.length - done.length;
    const daysToExam = diffDays(today, s.exam);
    const daysToFinish = diffDays(today, finish);
    const paceDays = today < s.start ? info.durations.reduce((a, b) => a + b, 0) : Math.max(1, daysToFinish + 1);
    const pace = remaining === 0 ? 0 : Math.round(remaining / paceDays * 10) / 10;
    const phase = today < s.start ? 'before' : today > finish ? (today < s.exam ? 'buffer' : 'after') : 'active';
    const nextDate = (items.find(it => it.date > today) || {}).date || null;
    const nextItems = nextDate ? items.filter(it => it.date === nextDate) : [];
    const focusDate = todayItems.length ? today : nextDate;
    const focusItems = todayItems.length ? todayItems : nextItems;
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
    // مرور فاصله‌دار: واحدهای اجباریِ برنامه‌ریزی‌شده برای ۱ و ۳ روز پیش
    const reviews = [1, 3].map(back => {
      const date = addDays(today, -back);
      const units = items.filter(it => it.date === date);
      return { back, date, units, key: 'rev:' + date, done: !!s.reviewDone['rev:' + date], mandatoryDone: units.filter(it => s.done[it.id]).length };
    }).filter(r => r.units.length);
    // آزمون جامع هفتگی: هر هفتمین روز برنامه
    const planDay = diffDays(s.start, today);
    let mock = null;
    if (planDay >= 6) {
      const mockDate = addDays(s.start, Math.floor((planDay + 1) / 7) * 7 - 1);
      const mockDone = !!s.mockDone['mock:' + mockDate];
      if (mockDate === today || !mockDone) mock = { date: mockDate, key: 'mock:' + mockDate, done: mockDone, overdue: mockDate < today };
    }
    return {
      state: s, items, info, finish, todayItems, nextDate, nextItems, focusDate, focusItems, phase, overdue, aheadItems, reviews, mock,
      doneCount: done.length, total: items.length, pct: pct(done.length, items.length),
      expected, behind: overdue.length, ahead: aheadItems.length, daysToFinish,
      onTrack: overdue.length === 0, remaining, daysToExam, pace, byCycle, byLesson,
      currentCycle: (todayItems[0] || overdue[0] || items.find(it => !s.done[it.id]) || {}).cycle || 3,
    };
  }

  /* باز کردن اختیاری یک درس هیچ اثری بر تکالیف اجباری ندارد. */
  function openOptional(state, unit) { void unit; return normalizeState(state); }
  function toggleDone(state, itemId, ts) {
    const s = normalizeState(state);
    s.done = Object.assign({}, s.done);
    if (s.done[itemId]) delete s.done[itemId]; else s.done[itemId] = ts || Date.now();
    return s;
  }

  const Pure = { UNITS, CYCLES, LESSONS, TOTAL_DAYS, DEFAULTS, addDays, diffDays, isDate, normalizeState, cycleDurations, distribute, interleavedUnits, buildSchedule, status, openOptional, toggleDone };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pure;
  root.StudyPlan = Pure;

  /* ---------- رابط کاربری ---------- */
  if (typeof window === 'undefined' || !window.App) return;
  const App = window.App;
  const { h, fa } = App;
  let cache = null, saveQueue = Promise.resolve();

  App.loadPlan = async function () {
    if (!cache) cache = normalizeState(await App.idb.get('studyPlan'));
    return cache;
  };
  App.savePlan = function () {
    const snapshot = JSON.parse(JSON.stringify(cache));
    saveQueue = saveQueue.catch(() => {}).then(() => App.idb.set('studyPlan', snapshot));
    return saveQueue;
  };
  App.planSnapshot = async function () { await App.loadPlan(); await saveQueue; return JSON.parse(JSON.stringify(cache)); };
  App.restorePlan = async function (raw) { cache = normalizeState(raw); await App.savePlan(); };
  App.clearPlan = async function () { cache = normalizeState(null); await App.savePlan(); };

  const unitTitle = it => (App.metaOf(it.unit) || {}).title || '';
  const courseName = unit => App.course(App.courseOf(unit)).name;
  const unitLabel = it => courseName(it.unit) + ' · روز ' + fa(it.unit) + (unitTitle(it) ? ' · ' + unitTitle(it) : '');

  function itemRow(it, st, rerender) {
    const isDone = !!st.state.done[it.id];
    return h('div', { class: 'li big' },
      h('a', { class: 'lt', href: '#/day/' + it.unit, style: 'text-decoration:none' },
        h('b', null, courseName(it.unit) + ' · روز ' + fa(it.unit)),
        h('small', null, (unitTitle(it) ? unitTitle(it) + ' · ' : '') + 'دور ' + fa(it.cycle) + ' · ' + App.jal(it.date, true))),
      h('button', {
        class: 'btn sm' + (isDone ? ' good' : ' pri'), type: 'button',
        onclick: async () => { cache = toggleDone(cache, it.id); await App.savePlan(); rerender(); },
      }, isDone ? '✓ انجام شد' : 'انجام شد'));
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
    const badge = st.behind ? fa(st.behind) + ' واحد عقب'
      : st.phase === 'before' ? 'شروع: ' + App.jal(state.start, true)
      : st.remaining === 0 ? 'هر سه دور کامل شد' : 'سرِ برنامه';
    const focusTitle = st.todayItems.length ? 'تکلیف اجباری امروز · ' + App.jal(today, true)
      : st.focusItems.length ? 'تکلیف اجباری بعدی · ' + App.jal(st.focusDate, true) : 'تکلیف اجباری تازه‌ای نیست';
    box.innerHTML = '';
    box.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, 'برنامهٔ سه‌دوره‌ای اختبار'),
        h('span', { class: 'badge ' + (st.behind ? 'bad' : 'ok') }, badge)),
      h('div', { class: 'progress' }, h('i', { style: 'width:' + st.pct + '%' })),
      h('p', { class: 'mut' }, 'پیشرفت کل: ' + fa(st.pct) + '٪ (' + fa(st.doneCount) + ' از ' + fa(st.total) + ') · دور ' + fa(st.currentCycle) +
        (st.daysToExam >= 0 ? ' · ' + fa(st.daysToExam) + ' روز تا آزمون تقریبی (' + App.jal(state.exam, true) + ')' : ' · تاریخ آزمون گذشته است')),
      h('b', null, focusTitle),
      ...(st.focusItems.length ? groupedItems(st.focusItems, st, rerender)
        : [h('p', { class: 'mut' }, st.remaining ? 'عقب‌مانده‌ها را در صفحهٔ برنامه ببین.' : 'آفرین؛ هر سه دور تمام شده است.')]),
      h('p', { class: 'mut' }, focusLeft.length ? fa(focusLeft.length) + ' واحد از این تکلیف مانده است. مطالعهٔ اختیاری درس‌ها آزاد است و جای این تکلیف را نمی‌گیرد.' : 'تکلیف این روز کامل شده است.'),
      h('a', { class: 'btn pri sm', href: '#/plan' }, 'برنامهٔ کامل و پیشرفت')));
  };

  App.view.plan = async function (el) {
    const state = await App.loadPlan();
    const today = App.today();
    const st = status(state, today, App.COURSES);
    const rerender = () => App.route(true);

    el.append(h('h1', { class: 'ph' }, 'برنامهٔ مطالعهٔ سه‌دوره‌ای'));
    el.append(h('p', { class: 'mut' }, 'هر هفت درس، سه دور کامل و ترکیبی: دور اول عمیق (روزی ۳ واحد از ۳ درس متفاوت)، دور دوم تثبیت (روزی ۴ واحد از ۴ درس متفاوت)، دور سوم آزمون و مرور (روزی ۶ تا ۷ واحد از درس‌های مختلف). هیچ روزی فقط یک درس نیست. ' +
      'مطالعهٔ اختیاری همهٔ درس‌ها همیشه آزاد است؛ باز کردن اختیاری یک درس، تکلیف اجباری آن روز را انجام‌شده حساب نمی‌کند.'));

    // وضعیت کلی
    el.append(h('div', { class: 'tiles' },
      h('div', { class: 'tile' + (st.behind ? ' hot' : '') }, h('b', null, fa(st.behind)), h('span', null, 'واحد عقب‌مانده')),
      h('div', { class: 'tile' }, h('b', null, fa(st.pct) + '٪'), h('span', null, 'پیشرفت کل سه دور')),
      h('div', { class: 'tile' }, h('b', null, st.daysToExam >= 0 ? fa(st.daysToExam) : '—'), h('span', null, 'روز تا آزمون')),
      h('div', { class: 'tile' }, h('b', null, fa(String(st.pace).replace('.', '٫'))), h('span', null, 'میانگین واحد لازم در روز تا پایان برنامه'))));
    el.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, st.onTrack ? 'سرِ برنامه‌ای' : 'از برنامه عقبی'),
        h('span', { class: 'mut' }, 'باید تا امروز ' + fa(st.expected) + ' واحد تمام می‌شد؛ ' + fa(st.doneCount) + ' واحد تمام شده' + (st.ahead ? ' (' + fa(st.ahead) + ' واحد جلوتر از برنامه)' : '') + '.')),
      h('p', { class: 'mut' }, 'شروع: ' + App.jal(state.start, true) + ' · پایان برنامه: ' + App.jal(st.finish, true) + ' · آزمون: ' + App.jal(state.exam, true) +
        (st.info.compressed ? ' · هشدار: فاصله تا آزمون کمتر از ۱۳۳ روز است و دورها فشرده شده‌اند.' : st.info.buffer ? ' · ' + fa(st.info.buffer) + ' روز حاشیهٔ امن بعد از پایان برنامه داری.' : ''))));

    // تکلیف اجباری امروز / بعدی، گروه‌بندی‌شده بر اساس درس
    const focusIsToday = st.todayItems.length > 0;
    el.append(h('h2', { class: 'gh' }, focusIsToday ? 'تکلیف اجباری امروز · ' + App.jal(today, true)
      : st.focusItems.length ? 'تکلیف اجباری بعدی · ' + App.jal(st.focusDate, true) : 'تکلیف اجباری'));
    const cyc = CYCLES[(st.focusItems[0] || {}).cycle - 1] || CYCLES[st.currentCycle - 1];
    if (cyc) el.append(h('p', { class: 'mut' }, cyc.label + ' — ' + cyc.hint));
    if (!focusIsToday && st.focusItems.length) el.append(h('p', { class: 'mut' },
      st.phase === 'before' ? 'برنامه از ' + App.jal(state.start, true) + ' شروع می‌شود؛ این‌ها واحدهای اولین روزند و از همین حالا می‌توانی بخوانی و تیک بزنی.'
        : 'امروز واحد تازه‌ای در برنامه نیست؛ این‌ها واحدهای روز بعدی‌اند.'));
    if (st.focusItems.length) groupedItems(st.focusItems, st, rerender).forEach(n => el.append(n));
    else el.append(h('div', { class: 'empty' }, st.remaining ? 'واحد تازه‌ای نمانده؛ عقب‌مانده‌ها و مرورها را انجام بده.' : 'هر سه دور کامل شده است.'));
    if (focusIsToday && st.todayItems.every(it => st.state.done[it.id]) && st.nextItems.length) {
      el.append(h('h3', { class: 'gh2' }, 'پیش‌نمایش فردا · ' + App.jal(st.nextDate, true)));
      groupedItems(st.nextItems, st, rerender).forEach(n => el.append(n));
    }

    // عقب‌مانده‌ها
    if (st.overdue.length) {
      el.append(h('h2', { class: 'gh' }, 'عقب‌مانده‌ها · ' + fa(st.overdue.length) + ' واحد'));
      groupedItems(st.overdue.slice(0, 30), st, rerender).forEach(n => el.append(n));
      if (st.overdue.length > 30) el.append(h('p', { class: 'mut' }, 'و ' + fa(st.overdue.length - 30) + ' واحد دیگر؛ اول قدیمی‌ترین‌ها را تمام کن.'));
    }

    // مرور فاصله‌دار و آزمون هفتگی
    el.append(h('h2', { class: 'gh' }, 'مرور و آزمون'));
    if (!st.reviews.length && !st.mock) el.append(h('p', { class: 'mut' }, 'امروز مرور فاصله‌دار یا آزمون هفتگی نداری.'));
    st.reviews.forEach(r => {
      el.append(h('div', { class: 'card' },
        h('div', { class: 'rowline' }, h('b', null, 'مرور واحدهای ' + fa(r.back) + ' روز پیش'), h('span', { class: 'mut' }, App.jal(r.date, true))),
        h('p', { class: 'mut' }, 'نکته‌های طلایی و فلش‌کارت این واحدها را مرور کن: ' + r.units.map(it => courseName(it.unit) + ' روز ' + fa(it.unit)).join('، ') + (r.mandatoryDone < r.units.length ? ' · توجه: تکلیف اجباری ' + fa(r.units.length - r.mandatoryDone) + ' واحد از این‌ها هنوز تیک نخورده است.' : '')),
        h('div', { class: 'row' },
          h('a', { class: 'btn sm', href: '#/review' }, 'صف مرور فلش‌کارت'),
          ...r.units.map(it => h('a', { class: 'btn sm ghost', href: '#/day/' + it.unit }, courseName(it.unit) + ' · روز ' + fa(it.unit))),
          h('button', { class: 'btn sm' + (r.done ? ' good' : ''), type: 'button', onclick: async () => {
            if (cache.reviewDone[r.key]) delete cache.reviewDone[r.key]; else cache.reviewDone[r.key] = Date.now();
            await App.savePlan(); rerender();
          } }, r.done ? '✓ مرور شد' : 'مرور شد'))));
    });
    if (st.mock) el.append(h('div', { class: 'card' },
      h('b', null, 'آزمون جامع هفتگی' + (st.mock.overdue ? ' · عقب‌افتاده از ' + App.jal(st.mock.date, true) : '')),
      h('p', { class: 'mut' }, 'شبیه‌سازی نوشتاری ۹۰ دقیقه‌ای از هر هفت درس؛ پاسخ‌ها را زمان‌دار بنویس.'),
      h('div', { class: 'row' },
        h('a', { class: 'btn pri sm', href: '#/write/exam' }, 'شروع شبیه‌سازی'),
        h('button', { class: 'btn sm' + (st.mock.done ? ' good' : ''), type: 'button', onclick: async () => {
          if (cache.mockDone[st.mock.key]) delete cache.mockDone[st.mock.key]; else cache.mockDone[st.mock.key] = Date.now();
          await App.savePlan(); rerender();
        } }, st.mock.done ? '✓ آزمون داده شد' : 'آزمون داده شد'))));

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
      h('p', { class: 'mut' }, 'تاریخ آزمون شنیده‌هاست و رسمی نیست؛ هر وقت قطعی شد اینجا اصلاحش کن. اگر فاصله کمتر از ۱۳۳ روز شود، دورها خودکار فشرده می‌شوند و هشدار می‌بینی. تیک‌های انجام‌شده با تغییر تاریخ حفظ می‌شوند.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', type: 'button', onclick: async () => {
          if (!isDate(startIn.value) || !isDate(examIn.value) || diffDays(startIn.value, examIn.value) <= 0) { App.toast('تاریخ‌ها معتبر نیستند'); return; }
          cache.start = startIn.value; cache.exam = examIn.value;
          App.S.settings.goal = examIn.value; App.save();
          await App.savePlan(); App.toast('برنامه به‌روز شد'); rerender();
        } }, 'ذخیرهٔ تاریخ‌ها'),
        h('button', { class: 'btn bad', type: 'button', onclick: async () => {
          if (!confirm('همهٔ تیک‌های برنامهٔ سه‌دوره‌ای پاک شود؟ پیشرفت مطالعه و تست‌ها دست نمی‌خورد.')) return;
          await App.clearPlan(); rerender();
        } }, 'شروع دوبارهٔ برنامه'))));
  };
})(typeof window !== 'undefined' ? window : globalThis);
