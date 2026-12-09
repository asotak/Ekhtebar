/* study-plan.js — برنامهٔ مطالعهٔ سه‌دوره‌ای اختبار
   منطق خالص زمان‌بندی (قابل تست در Node) + رابط کاربری فارسی.
   مطالعهٔ اختیاری هر درس همیشه آزاد است و باز کردن آن، تکلیف اجباری را انجام‌شده نمی‌کند؛
   تکمیل اجباری فقط با تیک صریح «انجام شد» ثبت می‌شود. */
(function (root) {
  'use strict';

  /* ---------- منطق خالص ---------- */
  const UNITS = 178;
  const CYCLES = [
    { n: 1, label: 'دور اول · عمیق', days: 60, per: 3, hint: 'متن و جدول‌ها و دام‌ها، بعد تست و یک پروندهٔ فرضی؛ آخر هر واحد ۷ نکتهٔ طلایی را بدون نگاه کردن بازگو کن.' },
    { n: 2, label: 'دور دوم · تثبیت', days: 45, per: 4, hint: 'اول تست و سؤال واقعی، بعد فقط جاهایی را بخوان که غلط زدی یا شک داشتی؛ علت هر غلط را یادداشت کن.' },
    { n: 3, label: 'دور سوم · آزمون و مرور', days: 28, per: 7, hint: 'فقط نکته‌های طلایی، فلش‌کارت، غلط‌های قبلی و پاسخ نوشتاری زمان‌دار به سؤال‌های واقعی.' },
  ];
  const TOTAL_DAYS = CYCLES.reduce((s, c) => s + c.days, 0); // 133
  const DEFAULTS = { v: 1, start: '2026-12-10', exam: '2027-04-22', done: {}, reviewDone: {}, mockDone: {} };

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

  /* توزیع واحدها در روزهای یک دور: سقف روزانهٔ دور رعایت می‌شود و واحدها از اول پر می‌شوند؛
     در دور سوم (۲۸ روز) توزیع متعادل ۷/۶ است تا هیچ روزی خالی نماند. */
  function distribute(days, per) {
    const out = new Array(days).fill(0);
    if (per >= 7 || days * per < UNITS) { // دور سوم و حالت‌های فشرده: متعادل
      const base = Math.floor(UNITS / days), rem = UNITS - base * days;
      for (let i = 0; i < days; i++) out[i] = base + (i >= days - rem ? 1 : 0);
    } else {
      let left = UNITS;
      for (let i = 0; i < days && left > 0; i++) { out[i] = Math.min(per, left); left -= out[i]; }
    }
    return out;
  }

  function buildSchedule(start, exam) {
    const info = cycleDurations(start, exam);
    const items = [];
    let offset = 0;
    CYCLES.forEach((c, ci) => {
      const days = info.durations[ci];
      const counts = distribute(days, c.per);
      let unit = 1;
      counts.forEach((count, di) => {
        for (let k = 0; k < count; k++, unit++) {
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
    const pace = remaining === 0 ? 0 : (daysToExam > 0 ? Math.ceil(remaining / daysToExam * 10) / 10 : remaining);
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
      return { back, date, units, key: 'rev:' + date, done: !!s.reviewDone['rev:' + date] };
    }).filter(r => r.units.length);
    // آزمون جامع هفتگی: هر هفتمین روز برنامه
    const planDay = diffDays(s.start, today);
    const mock = planDay >= 0 && (planDay + 1) % 7 === 0
      ? { date: today, key: 'mock:' + today, done: !!s.mockDone['mock:' + today] } : null;
    return {
      state: s, items, info, finish, todayItems, overdue, aheadItems, reviews, mock,
      doneCount: done.length, total: items.length, pct: pct(done.length, items.length),
      expected, behind: overdue.length, ahead: aheadItems.length,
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

  const Pure = { UNITS, CYCLES, TOTAL_DAYS, DEFAULTS, addDays, diffDays, isDate, normalizeState, cycleDurations, distribute, buildSchedule, status, openOptional, toggleDone };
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

  const unitLabel = it => 'روز ' + fa(it.unit) + ' · ' + ((App.metaOf(it.unit) || {}).title || '');
  const courseName = unit => App.course(App.courseOf(unit)).name;

  function itemRow(it, st, rerender) {
    const isDone = !!st.state.done[it.id];
    return h('div', { class: 'li big' },
      h('a', { class: 'lt', href: '#/day/' + it.unit, style: 'text-decoration:none' },
        h('b', null, unitLabel(it)),
        h('small', null, courseName(it.unit) + ' · دور ' + fa(it.cycle) + ' · ' + App.jal(it.date, true))),
      h('button', {
        class: 'btn sm' + (isDone ? ' good' : ' pri'), type: 'button',
        onclick: async () => { cache = toggleDone(cache, it.id); await App.savePlan(); rerender(); },
      }, isDone ? '✓ انجام شد' : 'انجام شد'));
  }

  App.renderPlanCard = async function (box) {
    const state = await App.loadPlan();
    const st = status(state, App.today(), App.COURSES);
    box.innerHTML = '';
    box.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, 'برنامهٔ سه‌دوره‌ای اختبار'),
        h('span', { class: 'badge ' + (st.onTrack ? 'ok' : 'bad') }, st.onTrack ? 'سرِ برنامه' : fa(st.behind) + ' واحد عقب')),
      h('div', { class: 'progress' }, h('i', { style: 'width:' + st.pct + '%' })),
      h('p', { class: 'mut' }, 'پیشرفت کل: ' + fa(st.pct) + '٪ (' + fa(st.doneCount) + ' از ' + fa(st.total) + ') · دور ' + fa(st.currentCycle) +
        ' · تکلیف اجباری امروز: ' + fa(st.todayItems.filter(it => !st.state.done[it.id]).length) + ' واحد' +
        (st.daysToExam >= 0 ? ' · ' + fa(st.daysToExam) + ' روز تا آزمون' : '')),
      h('a', { class: 'btn pri sm', href: '#/plan' }, 'برنامهٔ امروز و پیشرفت')));
  };

  App.view.plan = async function (el) {
    const state = await App.loadPlan();
    const today = App.today();
    const st = status(state, today, App.COURSES);
    const rerender = () => App.route(true);

    el.append(h('h1', { class: 'ph' }, 'برنامهٔ مطالعهٔ سه‌دوره‌ای'));
    el.append(h('p', { class: 'mut' }, 'هر هفت درس، سه دور کامل: دور اول عمیق (روزی ۳ واحد)، دور دوم تثبیت (روزی ۴ واحد)، دور سوم آزمون و مرور (روزی ۶ تا ۷ واحد). ' +
      'مطالعهٔ اختیاری همهٔ درس‌ها همیشه آزاد است؛ باز کردن اختیاری یک درس، تکلیف اجباری آن روز را انجام‌شده حساب نمی‌کند.'));

    // وضعیت کلی
    el.append(h('div', { class: 'tiles' },
      h('div', { class: 'tile' + (st.behind ? ' hot' : '') }, h('b', null, fa(st.behind)), h('span', null, 'واحد عقب‌مانده')),
      h('div', { class: 'tile' }, h('b', null, fa(st.pct) + '٪'), h('span', null, 'پیشرفت کل سه دور')),
      h('div', { class: 'tile' }, h('b', null, st.daysToExam >= 0 ? fa(st.daysToExam) : '—'), h('span', null, 'روز تا آزمون')),
      h('div', { class: 'tile' }, h('b', null, fa(String(st.pace).replace('.', '٫'))), h('span', null, 'واحد در روز لازم تا آزمون'))));
    el.append(h('div', { class: 'card' },
      h('div', { class: 'rowline' }, h('b', null, st.onTrack ? 'سرِ برنامه‌ای' : 'از برنامه عقبی'),
        h('span', { class: 'mut' }, 'باید تا امروز ' + fa(st.expected) + ' واحد تمام می‌شد؛ ' + fa(st.doneCount) + ' واحد تمام شده' + (st.ahead ? ' (' + fa(st.ahead) + ' واحد جلوتر از برنامه)' : '') + '.')),
      h('p', { class: 'mut' }, 'شروع: ' + App.jal(state.start, true) + ' · پایان برنامه: ' + App.jal(st.finish, true) + ' · آزمون: ' + App.jal(state.exam, true) +
        (st.info.compressed ? ' · هشدار: فاصله تا آزمون کمتر از ۱۳۳ روز است و دورها فشرده شده‌اند.' : st.info.buffer ? ' · ' + fa(st.info.buffer) + ' روز حاشیهٔ امن بعد از پایان برنامه داری.' : ''))));

    // تکلیف اجباری امروز
    el.append(h('h2', { class: 'gh' }, 'تکلیف اجباری امروز'));
    const cyc = CYCLES[st.currentCycle - 1];
    if (cyc) el.append(h('p', { class: 'mut' }, cyc.label + ' — ' + cyc.hint));
    if (st.todayItems.length) st.todayItems.forEach(it => el.append(itemRow(it, st, rerender)));
    else el.append(h('div', { class: 'empty' }, today < state.start ? 'برنامه هنوز شروع نشده است.' : 'برای امروز تکلیف اجباری تازه‌ای نیست؛ عقب‌مانده‌ها و مرورها را انجام بده.'));

    // عقب‌مانده‌ها
    if (st.overdue.length) {
      el.append(h('h2', { class: 'gh' }, 'عقب‌مانده‌ها · ' + fa(st.overdue.length) + ' واحد'));
      st.overdue.slice(0, 30).forEach(it => el.append(itemRow(it, st, rerender)));
      if (st.overdue.length > 30) el.append(h('p', { class: 'mut' }, 'و ' + fa(st.overdue.length - 30) + ' واحد دیگر؛ اول قدیمی‌ترین‌ها را تمام کن.'));
    }

    // مرور فاصله‌دار و آزمون هفتگی
    el.append(h('h2', { class: 'gh' }, 'مرور و آزمون'));
    if (!st.reviews.length && !st.mock) el.append(h('p', { class: 'mut' }, 'امروز مرور فاصله‌دار یا آزمون هفتگی نداری.'));
    st.reviews.forEach(r => {
      el.append(h('div', { class: 'card' },
        h('div', { class: 'rowline' }, h('b', null, 'مرور واحدهای ' + fa(r.back) + ' روز پیش'), h('span', { class: 'mut' }, App.jal(r.date, true))),
        h('p', { class: 'mut' }, 'نکته‌های طلایی و فلش‌کارت این واحدها را مرور کن: ' + r.units.map(it => 'روز ' + fa(it.unit)).join('، ')),
        h('div', { class: 'row' },
          h('a', { class: 'btn sm', href: '#/review' }, 'صف مرور فلش‌کارت'),
          ...r.units.slice(0, 3).map(it => h('a', { class: 'btn sm ghost', href: '#/day/' + it.unit }, 'روز ' + fa(it.unit))),
          h('button', { class: 'btn sm' + (r.done ? ' good' : ''), type: 'button', onclick: async () => {
            if (cache.reviewDone[r.key]) delete cache.reviewDone[r.key]; else cache.reviewDone[r.key] = Date.now();
            await App.savePlan(); rerender();
          } }, r.done ? '✓ مرور شد' : 'مرور شد'))));
    });
    if (st.mock) el.append(h('div', { class: 'card' },
      h('b', null, 'آزمون جامع هفتگی'),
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
    const startIn = h('input', { type: 'date', value: state.start });
    const examIn = h('input', { type: 'date', value: state.exam });
    el.append(h('h2', { class: 'gh' }, 'تنظیم برنامه'));
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'تاریخ شروع (میلادی در ورودی) · ' + App.jal(state.start, true), startIn),
      h('label', { class: 'fld' }, 'تاریخ تقریبی آزمون (میلادی در ورودی) · ' + App.jal(state.exam, true), examIn),
      h('p', { class: 'mut' }, 'تاریخ آزمون شنیده‌هاست و رسمی نیست؛ هر وقت قطعی شد اینجا اصلاحش کن. اگر فاصله کمتر از ۱۳۳ روز شود، دورها خودکار فشرده می‌شوند و هشدار می‌بینی. تیک‌های انجام‌شده با تغییر تاریخ حفظ می‌شوند.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', type: 'button', onclick: async () => {
          if (!isDate(startIn.value) || !isDate(examIn.value) || diffDays(startIn.value, examIn.value) <= 0) { App.toast('تاریخ‌ها معتبر نیستند'); return; }
          cache.start = startIn.value; cache.exam = examIn.value;
          await App.savePlan(); App.toast('برنامه به‌روز شد'); rerender();
        } }, 'ذخیرهٔ تاریخ‌ها'),
        h('button', { class: 'btn bad', type: 'button', onclick: async () => {
          if (!confirm('همهٔ تیک‌های برنامهٔ سه‌دوره‌ای پاک شود؟ پیشرفت مطالعه و تست‌ها دست نمی‌خورد.')) return;
          await App.clearPlan(); rerender();
        } }, 'شروع دوبارهٔ برنامه'))));
  };
})(typeof window !== 'undefined' ? window : globalThis);
