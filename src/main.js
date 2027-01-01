/* main.js — مسیریابی، خانه، کتابخانه، جست‌وجو، تنظیمات و ورود فایل */
(function () {
  'use strict';
  const { h, $, $$, fa } = App;
  const view = () => $('#view');
  let curCleanup = null;

  /* ---------- متن‌ساز آفلاین «محک»؛ بدون API و بدون تغییر ساختار ذخیره‌سازی ---------- */
  App.verdictSource = async function (day, query) {
    const md = await App.getMd(day);
    const lines = md.split('\n');
    const q = window.Parser.norm(query || '');
    const refs = [...q.matchAll(/ماده\s*(\d{1,4})/g)].map(m => m[1]);
    let hits = [];
    if (refs.length) {
      lines.forEach((line, i) => {
        const n = window.Parser.digits(line);
        if (refs.some(ref => new RegExp('ماده\\s*' + ref + '(?!\\d)').test(n))) hits.push(i);
      });
    }
    if (!hits.length) {
      const stop = new Set(['طبق','برای','اگر','است','شود','باشد','کدام','چه','این','آن','از','به','در','با','را','که','و','یا','بر','می']);
      const words = q.split(/\s+/).filter(w => w.length > 3 && !stop.has(w)).slice(0, 12);
      const scored = lines.map((line, i) => ({ i, score: words.reduce((n, w) => n + (window.Parser.norm(line).includes(w) ? 1 : 0), 0) }))
        .filter(x => x.score >= 2).sort((a, b) => b.score - a.score).slice(0, 12);
      hits = scored.map(x => x.i);
    }
    const selected = new Set();
    hits.forEach(i => { for (let j = Math.max(0, i - 1); j <= Math.min(lines.length - 1, i + 2); j++) selected.add(j); });
    const text = [...selected].sort((a, b) => a - b).map(i => lines[i]).join('\n').trim();
    return text ? text.slice(0, 6000) : 'بخش مرتبط با این سؤال در متن روز پیدا نشد؛ در متن روز صریحاً موجود نیست.';
  };
  App.copyVerdict = async function (text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        App.toast('کپی شد، در چت بچسبان');
        return true;
      }
    } catch (e) { /* fallback below */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.focus(); ta.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
    ta.remove();
    if (copied) { App.toast('کپی شد، در چت بچسبان'); return true; }
    const box = h('div', null, h('p', { class: 'mut' }, 'کپی خودکار ممکن نشد؛ متن را انتخاب و کپی کن.'), h('textarea', { rows: 10, readonly: true }, text));
    App.sheet('متن آمادهٔ محک', box);
    const visible = box.querySelector('textarea'); if (visible) { visible.focus(); visible.select(); }
    return false;
  };
  App.makeWrongVerdict = async function (day, q, chosen) {
    const source = await App.verdictSource(day, [q.q, ...(q.opts || [])].join(' '));
    const letters = ['الف','ب','ج','د'];
    const chosenLabel = chosen == null ? 'در سابقه ذخیره نشده' : chosen ? letters[chosen-1] : 'بی‌پاسخ';
    return 'تو مربی آزمون اختبار وکالت هستی. فقط بر پایهٔ متن مواد و درس زیر پاسخ بده و اگر در متن نبود بگو در متن نیست.\n' +
      'سؤال: ' + q.q + '\nگزینه‌ها: ' + (q.opts || []).map((x,i) => letters[i] + ') ' + x).join('؛ ') +
      '\nگزینهٔ من: ' + chosenLabel +
      '   گزینهٔ درست طبق کلید: ' + (q.ans ? letters[q.ans-1] : 'کلید ندارد') +
      '\nمتن مرتبط روز ' + day + ':\n' + source +
      '\nبخواه: ۱) چرا گزینهٔ من غلط بود ۲) دام سؤال چه بود ۳) قاعدهٔ درست را در سه خط بگو ۴) یک تست مشابه با کلید بساز.';
  };
  App.makeWrittenVerdict = async function (day, item) {
    const state = App.S.wr[item.stableId] || App.S.wr[item.id] || {};
    const source = await App.verdictSource(day, item.prompt || item.title);
    return 'تو مصحح تمرین آزمون اختبار وکالت هستی. پاسخ باید کوتاه، مستدل، مشخص و داخل کادر همان سؤال جا شود؛ دستورالعمل کانون تعداد سؤال، مدت جلسه و اندازهٔ کادر را مشخص نکرده است.\n' +
      'سؤال: ' + item.prompt + '\nپاسخ من: ' + (state.draft || 'پاسخی نوشته نشده است') +
      '\nپاسخ نمونهٔ تحلیلی (کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست): ' + (item.answer || 'در متن روز پاسخ نمونهٔ مستقیمی ثبت نشده است') +
      '\nمتن مرتبط روز ' + day + ':\n' + source +
      '\nاز ۲۰ نمره بده، ماده‌ها و نکته‌های جاافتاده را فهرست کن و یک نسخهٔ بهتر و کوتاهِ جاشونده در کادر بنویس.';
  };
  App.makeSelectionVerdict = selected =>
    'تو دستیار آموزشی حقوق هستی. فقط بر پایهٔ این متن توضیح بده.\nمتن: ' + selected + '\nسؤال من: ';

  /* ---------- مسیریاب ---------- */
  function parseHash() {
    const raw = (location.hash || '#/').slice(1);
    const [p, q] = raw.split('?');
    const parts = p.split('/').filter(Boolean);
    return { name: parts[0] || 'home', params: Object.assign(parts.slice(1), { q: q || '' }) };
  }
  // پشتهٔ ناوبری داخل برنامه: هر ورودی تاریخچه شناسهٔ خودش را دارد تا حرکت
  // روبه‌جلو A←B←A با Back اشتباه گرفته نشود و اسکرول هر ورودی جدا بماند.
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { }
  App._navStack = []; // [{id, hash, y}]
  App._navIndex = -1;
  App._navSeq = 0;
  App._pendingTraversal = null;
  const navEntryId = () => { try { const st = history.state; return st && st.ekEntry ? st.ekEntry : null; } catch (e) { return null; } };
  const stampEntry = id => { try { history.replaceState({ ekEntry: id }, '', location.href); } catch (e) { } };
  App.replaceHash = function (hash) {
    try { history.replaceState(history.state, '', hash); } catch (e) { }
    const cur = App._navStack[App._navIndex]; if (cur) cur.hash = hash;
  };
  App.navBack = function (fallback) {
    if (App._navIndex > 0) { history.back(); return true; }
    // ورودی قبلی داخل برنامه نداریم (reload/deep link): مقصد جای همین ورودی
    // می‌نشیند تا Back بعدی چرخهٔ درس↔فهرست نسازد.
    try { location.replace(fallback || '#/'); } catch (e) { location.hash = fallback || '#/'; }
    return false;
  };
  // نوار مقصدهای روشن: کاربر از هر جلسه‌ای بداند خانه، درس، تست و پرونده کجاست.
  App.contextNav = function (items, label) {
    return h('nav', { class: 'ctxnav', 'aria-label': label || 'مقصدهای این بخش' },
      items.filter(Boolean).map(x => h('a', {
        class: 'ctxnav-i' + (x.current ? ' on' : ''), href: x.href,
        'aria-current': x.current ? 'page' : null,
      }, x.label)));
  };
  // لایه‌های روی صفحه (برگه، فهرست مطالب، منو) ورودی تاریخچه می‌گیرند تا Back
  // اندروید/مرورگر اول همان لایه را ببندد، نه اینکه کاربر را از صفحه بیرون ببرد.
  App._overlays = [];
  App.overlayOpened = function (close) {
    if (App._overlays.includes(close)) return;
    App._overlays.push(close);
    try { history.pushState({ ekOverlay: App._overlays.length, ekEntry: navEntryId() }, '', location.href); } catch (e) { }
  };
  App.overlayClosed = function (close, fromPop) {
    const i = App._overlays.lastIndexOf(close);
    if (i < 0) return;
    App._overlays.splice(i, 1);
    if (!fromPop && !App._overlayRouteClear) { try { history.back(); } catch (e) { } }
  };
  addEventListener('popstate', ev => {
    const st = ev.state || {};
    if (st.ekOverlay) {
      // جلو رفتن به ورودی لایهٔ بسته‌شده یا برگشت روی آن از صفحهٔ بعد:
      // لایه‌ای برای بازکردن نیست؛ یک قدم دیگر عقب می‌رویم تا تله ساخته نشود.
      if (!App._overlays.length) { try { history.back(); } catch (e) { } }
      return;
    }
    const close = App._overlays[App._overlays.length - 1];
    if (close) { close(true); return; }
    App._pendingTraversal = st.ekEntry || null;
  });
  App.route = async function (keepScroll) {
    // جلسهٔ نوشتاری یا شفاهی در جریان: هیچ مسیر دیگری داخل برنامه باز نمی‌شود تا جلسه تمام یا لغو شود.
    if (App.examLocked) {
      if (location.hash !== App.examLockedHash) history.replaceState({ ekEntry: navEntryId() }, '', App.examLockedHash);
      return;
    }
    // هر ناوبری شناسهٔ تازه می‌گیرد تا پاسخ async مسیر قبلی نتواند نمای جدید را بازنویسی کند.
    App.routeVersion = (App.routeVersion || 0) + 1;
    const version = App.routeVersion;
    const host = view(); const { name, params } = parseHash();
    // پس از بازبارگذاری هم جلسهٔ تمام‌نشده اول برمی‌گردد تا جست‌وجو و یادداشت وسط جلسه باز نشود.
    // replace است، نه push، تا Back تلهٔ خانه↔جلسه نسازد.
    const activeExam = App.S && App.S.exam && App.S.exam.activeWritten;
    if (activeExam && Date.now() < activeExam.endsAt && !(name === 'exam' && params[0] === 'written') && !(name === 'write' && params[0] === 'exam')) {
      try { location.replace('#/exam/written'); } catch (e) { location.hash = '#/exam/written'; }
      return;
    }
    const activeOral = App.S && App.S.exam && App.S.exam.activeOral && window.ExamPure
      ? window.ExamPure.oralStatus(App.S.exam.activeOral, Date.now()) : null;
    if (activeOral && activeOral.phase !== 'ended' && !(name === 'exam' && params[0] === 'oral')) {
      try { location.replace('#/exam/oral'); } catch (e) { location.hash = '#/exam/oral'; }
      return;
    }
    const y = scrollY;
    const curHash = location.hash || '#/';
    const stack = App._navStack;
    let restoreY = null;
    const traversalId = App._pendingTraversal; App._pendingTraversal = null;
    const current = stack[App._navIndex];
    if (current && current.hash === curHash && !traversalId) {
      // همان ورودی (route(true) یا تازه‌سازی نما): اسکرول فعلی حفظ می‌شود.
      current.y = y;
    } else if (traversalId && stack.some(e => e.id === traversalId)) {
      if (current) current.y = y;
      App._navIndex = stack.findIndex(e => e.id === traversalId);
      const dest = stack[App._navIndex];
      dest.hash = curHash;
      restoreY = dest.y;
    } else if (traversalId || !stack.length) {
      // ورودی ناشناخته: reload، deep link یا تاریخچهٔ پیش از اجرای برنامه.
      const id = traversalId || navEntryId() || ('e' + (++App._navSeq));
      App._navStack = [{ id, hash: curHash, y: 0 }];
      App._navIndex = 0;
      if (!navEntryId()) stampEntry(id);
    } else {
      // حرکت روبه‌جلو با hash تازه؛ حتی اگر مقصد با صفحهٔ قبلی یکی باشد.
      if (current) current.y = y;
      stack.length = App._navIndex + 1;
      const id = 'e' + (++App._navSeq) + '-' + Date.now().toString(36);
      stack.push({ id, hash: curHash, y: 0 });
      App._navIndex = stack.length - 1;
      stampEntry(id);
    }
    App._restoreY = restoreY;
    if (curCleanup) { try { curCleanup(); } catch (e) { } curCleanup = null; }
    if (App.cleanup) { try { App.cleanup(); } catch (e) { } App.cleanup = null; }
    // ناوبری تازه لایه‌ها را می‌بندد؛ ورودی تاریخچهٔ لایه نباید Back بعدی را بخورد.
    App._overlayRouteClear = true;
    closeMenu(false, true);
    App.closeSheet && App.closeSheet();
    App._overlays.length = 0;
    App._overlayRouteClear = false;
    // هر نما در ظرف خودش ساخته می‌شود؛ پاسخ async مسیر قدیمی داخل ظرف
    // جداشده می‌نویسد و نمی‌تواند صفحهٔ تازه را آلوده کند.
    const el = h('div', { class: 'route-view' });
    host.innerHTML = '';
    host.append(el);
    document.body.dataset.page = name;
    $$('#nav a').forEach(a => {
      const on = a.dataset.n === navOf(name);
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    try {
      let r;
      if (name === 'home') r = await home(el);
      else if (name === 'lib') r = await library(el, params);
      else if (name === 'topics') r = await App.view.topicsIndex(el, params);
      else if (name === 'topic') r = await App.view.topic(el, params);
      else if (name === 'topic-quiz') r = await App.view.topicQuiz(el, params);
      else if (name === 'day') r = await App.view.day(el, params);
      else if (name === 'quiz' && params[0] === 'session') r = await App.view.quizSession(el);
      else if (name === 'quiz') { const qp = params.slice(1); qp.q = params.q; r = await App.view.quizDay(el, qp); }
      else if (name === 'tests') r = await App.view.tests(el, params);
      else if (name === 'review') r = await App.view.review(el);
      else if (name === 'write') r = await App.view.write(el, params);
      else if (name === 'exam') r = await App.view.exam(el, params);
      else if (name === 'stats') r = await App.view.stats(el);
      else if (name === 'final') r = await App.view.final(el);
      else if (name === 'notes') r = await App.view.notes(el, params);
      else if (name === 'study-history') r = await studyHistory(el);
      else if (name === 'plan') r = await App.view.plan(el);
      else if (name === 'search') r = await search(el, params);
      else if (name === 'more') r = await more(el);
      else if (name === 'settings') r = await settings(el, params);
      else el.append(h('div', { class: 'empty' }, 'صفحه پیدا نشد.', h('a', { href: '#/' }, ' خانه')));
      if (version !== App.routeVersion) {
        // مسیر قدیمی تمام شد؛ cleanup خودش را همین‌جا اجرا کن، صفحهٔ تازه را دست نزن.
        if (typeof r === 'function') { try { r(); } catch (e) { } }
        return;
      }
      if (typeof r === 'function') curCleanup = r;
    } catch (e) {
      if (version !== App.routeVersion) return;
      console.error(e);
      el.innerHTML = '';
      el.append(h('div', { class: 'empty' }, 'خطا در نمایش این صفحه.', h('br'),
        h('button', { class: 'btn', type: 'button', onclick: () => App.route(true) }, 'تلاش دوباره'), ' ',
        h('a', { href: '#/' }, 'بازگشت به خانه')));
    }
    if (version !== App.routeVersion) return;
    if (name !== 'day') scrollTo(0, keepScroll ? y : (restoreY != null ? restoreY : 0));
    const head = el.querySelector('.rtitle .t, h1, .ph');
    const pageName = head ? head.textContent.replace(/[☆★✎]/g, '').trim() : '';
    document.title = (pageName ? pageName + ' | ' : '') + 'اختبار';
    if (!keepScroll && restoreY == null && head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
    updBadge();
  };
  function navOf(n) { return ({ home: 'home', lib: 'lib', topics: 'lib', topic: 'lib', 'topic-quiz': 'lib', day: 'lib', review: 'review', tests: 'tests', quiz: 'tests' })[n] || 'more'; }
  function updBadge() {
    const n = App.dueCount(); const b = $('#nav a[data-n=review] .nb');
    if (b) { b.textContent = n ? fa(n > 99 ? '99+' : n) : ''; b.style.display = n ? '' : 'none'; }
  }
  App.updBadge = updBadge;

  /* ---------- خانه ---------- */
  async function home(el) {
    const days = App.days(); const S = App.S;
    const readN = days.filter(d => S.read[d]).length;
    el.append(h('div', { class: 'hero' }, h('div', { class: 'hd' }, App.jal(App.today(), true)), h('h1', null, 'اختبار من')));
    await App.loadPlan(); const planBox = h('div'); el.append(planBox); App.renderPlanCard(planBox);
    const quizResume = App.quizResumeCard && App.quizResumeCard(); if (quizResume) el.append(quizResume);
    if (App.renderBackupReminder) App.renderBackupReminder(el);
    // ادامه
    let next = null;
    if (S.last && App.metaOf(S.last.day)) next = { day: S.last.day, why: S.read[S.last.day] ? 'مطالعهٔ اختیاری · آخرین روز باز شده' : 'مطالعهٔ اختیاری · ادامهٔ مطالعه' };
    const firstUnread = days.find(d => !S.read[d]);
    if (next && S.read[next.day] && firstUnread) next = { day: firstUnread, why: 'مطالعهٔ اختیاری · روز بعدی' };
    if (!next && firstUnread) next = { day: firstUnread, why: 'مطالعهٔ اختیاری · شروع مطالعه' };
    if (next) {
      const m = App.metaOf(next.day); const c = App.course(App.courseOf(next.day));
      el.append(h('a', { class: 'card cont', href: '#/day/' + next.day }, h('span', { class: 'tag' }, next.why), h('b', { class: 'big' }, 'روز ' + fa(next.day) + ' · ' + (m.title || '')), h('span', { class: 'mut' }, c.name + ' · ادامه ←')));
    }
    const due = App.dueCount();
    let n = 0, ok = 0; Object.values(S.att).forEach(A => Object.values(A).forEach(r => { n++; if (r.f.c) ok++; }));
    const left = App.diffDays(App.today(), S.settings.goal);
    el.append(h('div', { class: 'tiles' },
      h('a', { class: 'tile' + (due ? ' hot' : ''), href: '#/review' }, h('b', null, fa(due)), h('span', null, 'مرور امروز')),
      h('a', { class: 'tile', href: '#/lib' }, h('b', null, fa(readN) + '/' + fa(days.length)), h('span', null, 'روز خوانده‌شده')),
      h('a', { class: 'tile', href: '#/stats' }, h('b', null, n ? fa(Math.round(ok / n * 100)) + '٪' : '—'), h('span', null, 'درستی تست‌ها، بار اول')),
      h('a', { class: 'tile', href: '#/plan' }, h('b', null, left >= 0 ? fa(left) : '—'), h('span', null, left >= 0 ? 'روز تا آزمون تقریبی' : 'آزمون گذشته'))));
    // سرعت
    const act14 = []; for (let i = 0; i < 14; i++) act14.push((S.act[App.addDays(App.today(), -i)] || {}).r || 0);
    const rd14 = act14.reduce((a, b) => a + b, 0); const unread = days.length - readN;
    el.append(h('div', { class: 'card' }, h('div', { class: 'rowline' }, h('b', null, 'آزمون تقریبی اختبار: ' + App.jal(S.settings.goal, true)), h('span', { class: 'mut' }, left >= 0 ? fa(left) + ' روز مانده' : fa(-left) + ' روز گذشته')),
      h('p', { class: 'mut' }, 'در ۱۴ روز اخیر ' + fa(rd14) + ' روز مطالعه علامت زده‌ای (میانگین ' + fa((rd14 / 14).toFixed(1)) + ' در روز). روزهای موجود مطالعه‌نشده: ' + fa(unread) + '.' + (rd14 > 0 && unread > 0 ? ' با همین سرعت حدود ' + fa(Math.ceil(unread / (rd14 / 14))) + ' روز لازم است.' : ''))));
    // پیشرفت دروس
    el.append(h('h2', { class: 'gh' }, 'پیشرفت دروس'));
    App.COURSES.forEach(c => {
      const ds = days.filter(d => App.courseOf(d) === c.id); if (!ds.length) return;
      const r = ds.filter(d => S.read[d]).length;
      el.append(h('a', { class: 'cp', href: '#/lib/' + c.id }, h('div', { class: 'rowline' }, h('span', null, h('span', { class: 'dot', style: 'background:' + c.c }), c.name), h('span', { class: 'mut' }, fa(r) + ' از ' + fa(ds.length))), h('div', { class: 'progress' }, h('i', { style: 'width:' + Math.round(r / ds.length * 100) + '%;background:' + c.c }))));
    });
    el.append(h('h2', { class: 'gh' }, 'میان‌بُر'), h('div', { class: 'quick' },
      h('a', { class: 'btn', href: '#/search' }, 'جست‌وجو در همهٔ روزها'), h('a', { class: 'btn', href: '#/exam' }, 'تمرین آزمون واقعی'), h('a', { class: 'btn', href: '#/write' }, 'تمرین نوشتن'), h('a', { class: 'btn', href: '#/final' }, 'مرور نهایی'), h('a', { class: 'btn', href: '#/notes' }, 'یادداشت‌ها و نشان‌ها')));
  }

  /* ---------- کتابخانه ---------- */
  async function library(el, params) {
    const cid = params[0]; const days = App.days();
    el.append(h('h1', { class: 'ph' }, 'درس‌ها'));
    const chips = h('div', { class: 'chips' }, h('a', { class: 'chip' + (!cid ? ' on' : ''), href: '#/lib' }, 'همه'));
    App.COURSES.forEach(c => { if (days.some(d => App.courseOf(d) === c.id)) chips.append(h('a', { class: 'chip' + (cid === c.id ? ' on' : ''), href: '#/lib/' + c.id }, c.name)); });
    el.append(chips);
    const flt = h('input', { type: 'search', placeholder: 'فیلتر عنوان یا شمارهٔ روز…', class: 'flt', value: new URLSearchParams(params.q || '').get('f') || '' });
    el.append(flt);
    const box = h('div'); el.append(box);
    const S = App.S;
    function draw() {
      box.innerHTML = ''; const q = window.Parser.norm(flt.value);
      App.COURSES.forEach(c => {
        if (cid && cid !== c.id) return;
        const ds = days.filter(d => App.courseOf(d) === c.id && (!q || window.Parser.norm((App.metaOf(d).title || '') + ' ' + d).includes(q)));
        if (!ds.length) return;
        const r = ds.filter(d => S.read[d]).length;
        box.append(h('h2', { class: 'gh' }, h('span', { class: 'dot', style: 'background:' + c.c }), c.name, h('span', { class: 'mut' }, ' · ' + fa(r) + ' از ' + fa(ds.length))));
        ds.forEach(d => {
          const m = App.metaOf(d); const a = App.accOf(d); const mk = (S.marks[d] || []).length; const nn = S.ann.filter(x => x.day === d).length;
          box.append(h('a', { class: 'day' + (S.read[d] ? ' rd' : ''), href: '#/day/' + d },
            h('span', { class: 'dnum', style: S.read[d] ? 'background:' + c.c + ';color:#fff' : 'border-color:' + c.c + ';color:' + c.c }, S.read[d] ? '✓' : fa(d)),
            h('span', { class: 'dt' }, h('b', null, (S.read[d] ? 'روز ' + fa(d) + ' · ' : '') + (m.title || '')), h('small', null, [m.counts && m.counts.tests ? fa(m.counts.tests) + ' تست' : '', (m.counts && (m.counts.cards + m.counts.golds)) ? fa(m.counts.cards + m.counts.golds) + ' کارت' : '', m.written && m.written.length ? fa(m.written.length) + ' تمرین نوشتن' : ''].filter(Boolean).join(' · '))),
            h('span', { class: 'dbadges' }, a ? h('span', { class: 'badge ' + (a.pct < 50 ? 'bad' : a.pct < 75 ? 'mid' : 'ok') }, fa(a.pct) + '٪') : null, mk ? h('span', { class: 'badge', title: 'بخش علامت‌خورده' }, '★ ' + fa(mk)) : null, nn ? h('span', { class: 'badge', title: 'یادداشت و هایلایت' }, '✎ ' + fa(nn)) : null)));
        });
      });
      if (!box.children.length) box.append(h('div', { class: 'empty' }, cid && !App.COURSES.some(c => c.id === cid) ? 'چنین درسی نیست.' : 'موردی پیدا نشد.', flt.value ? h('button', { class: 'btn sm', type: 'button', onclick: () => { flt.value = ''; App.replaceHash('#/lib' + (cid ? '/' + cid : '')); draw(); } }, 'پاک‌کردن فیلتر') : h('a', { href: '#/lib' }, ' همهٔ درس‌ها')));
    }
    flt.addEventListener('input', () => { const base = '#/lib' + (cid ? '/' + cid : ''); App.replaceHash(base + (flt.value.trim() ? '?f=' + encodeURIComponent(flt.value.trim()) : '')); draw(); }); draw();
  }

  /* ---------- مطالعهٔ موضوعی ---------- */
  async function topics(el, params) {
    const cid = params[0]; const days = App.days();
    const courses = App.COURSES.filter(c => days.some(d => App.courseOf(d) === c.id) || c.from > 0);
    el.append(h('h1', { class: 'ph' }, 'مطالعهٔ موضوعی'),
      h('p', { class: 'mut' }, 'هر درس را مستقل دنبال کن؛ هر مبحث روزانه هم صفحهٔ مطالعه و آزمون جداگانه دارد.'));
    const chips = h('div', { class: 'chips' },
      h('a', { class: 'chip' + (!cid ? ' on' : ''), href: '#/topics' }, 'همهٔ دروس'));
    courses.forEach(c => chips.append(h('a', {
      class: 'chip' + (cid === c.id ? ' on' : ''), href: '#/topics/' + c.id
    }, c.name)));
    el.append(chips);
    const box = h('div'); el.append(box);
    courses.filter(c => !cid || c.id === cid).forEach(c => {
      const ds = days.filter(d => App.courseOf(d) === c.id);
      if (!ds.length) {
        if (c.from > 0) box.append(h('div', { class: 'card' },
          h('b', null, c.name),
          h('p', { class: 'mut' }, 'محدودهٔ پیش‌بینی‌شده: روز ' + fa(c.from) + ' تا ' + fa(c.to) + '. هنوز محتوایی برای این درس وارد نشده است؛ روزهای جدید پس از ورود، به‌صورت خودکار در همین درس قرار می‌گیرند.')));
        return;
      }
      const read = ds.filter(d => App.S.read[d]).length;
      box.append(h('div', { class: 'row sb' },
        h('h2', { class: 'gh' }, h('span', { class: 'dot', style: 'background:' + c.c }), c.name,
          h('span', { class: 'mut' }, ' · ' + fa(read) + '/' + fa(ds.length))),
        h('a', { class: 'btn sm', href: '#/tests?course=' + encodeURIComponent(c.id) }, 'آزمون موضوعی')));
      ds.forEach(d => {
        const m = App.metaOf(d) || {}; const a = App.accOf(d);
        const info = [m.counts && m.counts.tests ? fa(m.counts.tests) + ' تست' : 'بدون تست',
          m.counts && (m.counts.cards + m.counts.golds) ? fa(m.counts.cards + m.counts.golds) + ' کارت' : '',
          m.written && m.written.length ? fa(m.written.length) + ' تمرین' : ''].filter(Boolean).join(' · ');
        box.append(h('div', { class: 'li big' },
          h('a', { class: 'lt', href: '#/day/' + d, style: 'text-decoration:none' },
            h('b', null, 'روز ' + fa(d) + ' · ' + (m.title || '')),
            h('small', null, info)),
          h('span', { class: 'dbadges' },
            a ? h('span', { class: 'badge ' + (a.pct < 50 ? 'bad' : a.pct < 75 ? 'mid' : 'ok') }, fa(a.pct) + '٪') : null,
            h('a', { class: 'btn sm', href: '#/quiz/day/' + d }, 'آزمون'))));
      });
    });
    if (!box.children.length) box.append(h('div', { class: 'empty' }, 'برای این درس هنوز مبحثی ثبت نشده است.'));
  }

  /* ---------- جست‌وجو ---------- */
  async function search(el, params) {
    const routeVersion = App.routeVersion || 0;
    const q0 = new URLSearchParams(params.q || '');
    el.append(h('h1', { class: 'ph' }, 'جست‌وجو در روزها'), h('p', { class: 'mut' }, 'فقط متن ۱۷۸ روز جست‌وجو می‌شود؛ متن قانون و رأی داخل برگهٔ ارجاع هر روز است.'));
    const inp = h('input', { type: 'search', class: 'flt', placeholder: 'مثلاً: ماده ۱۹، تعدد، اعسار، ۴۱۲…', value: q0.get('q') || '' });
    const cs = h('select', null, h('option', { value: '' }, 'همهٔ دروس'), App.COURSES.filter(c => App.days().some(d => App.courseOf(d) === c.id)).map(c => h('option', { value: c.id, selected: q0.get('c') === c.id ? true : null }, c.name)));
    const out = h('div'); const st = h('p', { class: 'mut' });
    el.append(h('div', { class: 'two' }, inp, cs), st, out);
    if (!App.search) { st.textContent = 'در حال ساخت فهرست جست‌وجو…'; await App.buildSearch((i, n) => { st.textContent = 'در حال ساخت فهرست جست‌وجو… ' + fa(i) + ' از ' + fa(n); }); if (routeVersion !== (App.routeVersion || 0)) return; st.textContent = ''; }
    let t = null;
    function go() {
      if (routeVersion !== (App.routeVersion || 0)) return;
      out.innerHTML = ''; const q = inp.value.trim();
      App.replaceHash('#/search' + (q || cs.value ? '?q=' + encodeURIComponent(q) + (cs.value ? '&c=' + encodeURIComponent(cs.value) : '') : ''));
      if (q.length < 2) { st.textContent = 'دست‌کم دو حرف بنویس.'; return; }
      const res = App.runSearch(q, { course: cs.value }); st.textContent = fa(res.length) + ' نتیجه' + (res.length > 80 ? ' (۸۰ مورد اول)' : '');
      if (!res.length) out.append(h('div', { class: 'empty' }, 'نتیجه‌ای پیدا نشد. عبارت کوتاه‌تر یا شکل دیگری از واژه را امتحان کن؛ جست‌وجو فقط متن روزهاست.', h('button', { class: 'btn sm', type: 'button', onclick: () => { inp.value = ''; cs.value = ''; go(); inp.focus(); } }, 'پاک‌کردن جست‌وجو و صافی درس')));
      const words = window.Parser.norm(q).split(' ').filter(Boolean);
      let cur = null;
      res.slice(0, 80).forEach(b => {
        if (b.day !== cur) { cur = b.day; const m = App.metaOf(b.day) || {}; out.append(h('h3', { class: 'gh2' }, 'روز ' + fa(b.day) + ' · ' + (m.title || '') + ' · ' + App.course(App.courseOf(b.day)).name)); }
        let txt = b.text; if (txt.length > 230) { const pos = Math.max(0, txt.indexOf(q.split(' ')[0]) - 60); txt = (pos > 0 ? '…' : '') + txt.slice(pos, pos + 230) + '…'; }
        out.append(h('a', { class: 'li res', href: '#/day/' + b.day + '?j=' + encodeURIComponent(b.text.slice(0, 80)) }, h('span', { class: 'lt' }, b.h ? h('b', null, txt) : txt), b.warn ? h('span', { class: 'badge mid' }, 'تأییدنشده') : null));
      });
    }
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 220); }); cs.addEventListener('change', go);
    if (inp.value) go(); else inp.focus();
  }

  /* ---------- سابقهٔ مطالعه ---------- */
  async function studyHistory(el) {
    const rows = Object.entries(App.S.study || {}).map(([day, data]) => ({
      day: +day,
      sessions: Array.isArray(data && data.sessions) ? data.sessions : []
    })).filter(x => x.sessions.length).sort((a, b) => a.day - b.day);
    el.append(h('h1', { class: 'ph' }, 'سابقه و ادامهٔ مطالعه'),
      h('p', { class: 'mut' }, 'دفعات ورود به مطالعه، زمان فعال خواندن و آخرین محل توقف هر روز در این بخش ثبت می‌شود.'));
    if (!rows.length) {
      el.append(h('div', { class: 'empty' }, 'هنوز سابقه‌ای ثبت نشده است. با بازکردن یک روز و مطالعهٔ آن، سابقه در اینجا نمایش داده می‌شود.', h('a', { class: 'btn pri sm', href: '#/lib' }, 'رفتن به درس‌ها')));
      return;
    }
    const fmtDate = ts => ts ? new Date(ts).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
    const fmtDuration = ms => {
      const mins = Math.max(0, Math.round((ms || 0) / 60000));
      return mins < 60 ? fa(mins) + ' دقیقه' : fa(Math.floor(mins / 60)) + ' ساعت و ' + fa(mins % 60) + ' دقیقه';
    };
    rows.forEach(row => {
      const meta = App.metaOf(row.day) || {};
      const sessions = row.sessions.slice().sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
      const total = row.sessions.reduce((sum, s) => sum + (s.durationMs || 0), 0);
      const last = sessions[0];
      const card = h('div', { class: 'card study-history-card' },
        h('div', { class: 'rowline' },
          h('b', null, 'روز ' + fa(row.day) + ' · ' + (meta.title || '')),
          h('span', { class: 'badge' }, fa(row.sessions.length) + ' نوبت')),
        h('p', { class: 'mut' }, 'مجموع زمان فعال مطالعه: ' + fmtDuration(total)),
        h('p', { class: 'mut' }, 'آخرین مطالعه: ' + fmtDate(last.startedAt)),
        last.lastHeading ? h('p', { class: 'study-stop' }, 'آخرین محل توقف: ' + last.lastHeading) : null,
        h('a', { class: 'btn pri sm', href: '#/day/' + row.day }, 'ادامهٔ مطالعه از محل ذخیره‌شده'));
      const details = h('details', { class: 'study-sessions' },
        h('summary', null, 'نمایش تاریخچهٔ نوبت‌ها'),
        ...sessions.map((s, i) => h('div', { class: 'study-session-row' },
          h('b', null, 'نوبت ' + fa(sessions.length - i)),
          h('span', null, fmtDate(s.startedAt)),
          h('span', null, fmtDuration(s.durationMs)),
          s.lastHeading ? h('small', null, 'محل توقف: ' + s.lastHeading) : null)));
      card.append(details);
      el.append(card);
    });
  }

  /* ---------- بیشتر: مسیر سازگار برای پیوندهای قدیمی ---------- */
  async function more(el) {
    el.append(h('h1', { class: 'ph' }, 'دسترسی به امکانات'),
      h('div', { class: 'card menu-intro' },
        h('p', null, 'امکانات اختبار در منوی اصلی دسته‌بندی شده‌اند تا سریع‌تر به بخش موردنظر برسی.'),
        h('button', { class: 'btn pri', type: 'button', onclick: openMenu }, 'باز کردن منوی امکانات')));
  }

  /* ---------- تنظیمات ---------- */
  let deferredInstall = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });

  async function settings(el, params) {
    await App.loadPlan(); const S = App.S; const st = S.settings;
    el.append(h('h1', { class: 'ph' }, 'تنظیمات'));
    const seg = h('div', { class: 'seg' });
    [['auto', 'خودکار'], ['light', 'روشن'], ['dark', 'تیره']].forEach(([v, l]) => seg.append(h('button', { class: 'segb' + (st.theme === v ? ' on' : ''), type: 'button', 'aria-pressed': st.theme === v ? 'true' : 'false', onclick: ev => { st.theme = v; document.documentElement.dataset.theme = v; $$('.segb', seg).forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); App.save(); } }, l)));
    const fsVal = h('span', { class: 'mut' }, fa(st.fs) + ' پیکسل'); const fs = h('input', { type: 'range', min: 13, max: 26, value: st.fs, oninput: () => { st.fs = +fs.value; fsVal.textContent = fa(st.fs) + ' پیکسل'; document.documentElement.style.setProperty('--fs', st.fs + 'px'); App.save(); } });
    const goal = h('input', { type: 'date', value: st.goal, onchange: async () => { const plan = await App.loadPlan(); if (!goal.value || !await App.setPlanDates(plan.start, goal.value)) { goal.value = st.goal; App.toast('تاریخ آزمون باید بعد از شروع برنامه باشد'); return; } gl.textContent = App.jal(st.goal, true); App.toast('تاریخ آزمون و برنامه همگام شد'); } });
    const gl = h('span', { class: 'mut' }, App.jal(st.goal, true));
    const cap = h('input', { type: 'number', min: 5, max: 300, value: st.cap, onchange: () => { st.cap = Math.max(5, Math.min(300, +cap.value || 40)); cap.value = st.cap; App.save(); } });
    const ac = h('input', { type: 'checkbox', checked: st.autoCards ? true : null, onchange: () => { st.autoCards = ac.checked; App.save(); } });
    const reviewMinutes = h('input', { type: 'number', min: 5, max: 120, value: st.reviewMinutes == null ? 20 : st.reviewMinutes, onchange: () => { st.reviewMinutes = Math.max(5, Math.min(120, +reviewMinutes.value || 20)); reviewMinutes.value = st.reviewMinutes; App.save(); } });
    const produceFirst = h('input', { type: 'checkbox', checked: st.produceFirst ? true : null, onchange: () => { st.produceFirst = produceFirst.checked; App.save(); } });
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'ظاهر', seg),
      h('label', { class: 'fld' }, 'اندازهٔ متن درس و تست', fs, fsVal),
      h('label', { class: 'fld' }, 'تاریخ تقریبی آزمون اختبار (میلادی در ورودی؛ با برنامه سه‌دوره‌ای یکی است)', goal, gl),
      h('label', { class: 'fld' }, 'حداکثر مورد بازگشت روزانه', cap),
      h('label', { class: 'fld' }, 'سقف زمانی بازگشت روزانه (دقیقه)', reviewMinutes),
      h('label', { class: 'chk' }, produceFirst, ' در تمرین تستی اول پاسخم را تولید کنم، بعد گزینه‌ها را ببینم'),
      h('label', { class: 'chk' }, ac, ' با «خوانده شد» زدن یک روز، حداکثر ۵ فلش‌کارت/نکتهٔ منتخب خودکار به صف بازگشت بروند'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { App.setHoliday(!S.holiday); App.toast(S.holiday ? 'حالت تعطیلی روشن شد' : 'حالت تعطیلی خاموش شد'); App.route(true); } }, S.holiday ? 'پایان حالت تعطیلی' : 'روشن کردن حالت تعطیلی'))));

    // افزودن روز
    const file = h('input', { type: 'file', multiple: true, accept: '.md,.txt,.zip,text/markdown,text/plain,application/zip', style: 'display:none', onchange: ev => importFiles(Array.from(ev.target.files)) });
    const importedDays = Object.values(App.S.extra || {}).filter(m => m && m.imported).sort((a, b) => a.day - b.day);
    if (importedDays.length) {
      const card = h('div', { class: 'card' }, h('b', null, 'روزهای واردشده'),
        h('p', { class: 'mut' }, 'نسخهٔ واردشده روی نسخهٔ داخلی برنامه می‌نشیند و اصلاحات بعدی نسخهٔ داخلی را نمی‌گیرد؛ هر وقت خواستی به نسخهٔ داخلی برگرد. پیشرفت و یادداشت‌ها پاک نمی‌شود.'));
      importedDays.forEach(m => card.append(h('div', { class: 'rowline' },
        h('span', null, 'روز ' + fa(m.day) + ' · ' + (m.title || '')),
        h('button', { class: 'btn sm', onclick: async () => {
          if (!confirm('روز ' + fa(m.day) + ' به نسخهٔ داخلی برنامه برگردد؟ نسخهٔ واردشده حذف می‌شود؛ پیشرفت و یادداشت می‌ماند.')) return;
          if (await App.idb.del('x:' + m.day) === false) { App.toast('حذف نسخهٔ واردشده انجام نشد؛ چیزی عوض نشد'); return; }
          delete App.S.extra[m.day]; App.invalidate(m.day);
          if (!await App.flush()) { App.toast('ذخیره‌سازی انجام نشد؛ برنامه را دوباره باز کن و بررسی کن'); return; }
          await App.loadIndex(); App.toast('به نسخهٔ داخلی برگشت'); App.route(true);
        } }, 'بازگشت به نسخهٔ داخلی'))));
      el.append(card);
    }
    const arch = App.S.archive || {};
    const archCount = Object.values(arch.att || {}).reduce((s, d) => s + Object.keys(d || {}).length, 0) +
      Object.keys(arch.rev || {}).length + Object.keys(arch.wr || {}).length +
      (Array.isArray(arch.reviewQueues) ? arch.reviewQueues.reduce((s, q) => s + Object.keys((q && q.items) || {}).length, 0) : 0) +
      (Array.isArray(arch.learning) ? arch.learning.length : 0);
    if (archCount) el.append(h('div', { class: 'card' }, h('b', null, 'بایگانی سابقه'),
      h('p', { class: 'mut' }, fa(archCount) + ' سابقهٔ پاسخ/مرور/نوشتنی از نسخهٔ قبلی محتوا یا شروع تازه بایگانی شده و در آمار و صف فعلی شمرده نمی‌شود؛ حذف نشده و در فایل پشتیبان می‌آید.')));
    el.append(h('div', { class: 'card' }, h('b', null, 'افزودن یا به‌روزرسانی روز'), h('p', { class: 'mut' }, 'فایل‌های .md (یا یک ZIP از آن‌ها) را انتخاب کن. شمارهٔ روز از نام فایل یا تیتر خوانده می‌شود. اگر روزی از قبل وجود داشته باشد، نسخهٔ جدید جایگزین می‌شود و پیشرفت و یادداشت‌هایت می‌ماند.'),
      h('button', { class: 'btn pri', onclick: () => file.click() }, 'انتخاب فایل'), file));

    // پشتیبان
    const bfile = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: ev => importBackup(ev.target.files[0]) });
    const backupCard = h('div', { class: 'card', id: 'backup-card' }, h('b', null, 'پشتیبان‌گیری'), h('p', { class: 'mut' }, 'همهٔ پیشرفت، یادداشت، مرور، جلسه‌های تمرینی، کارنامه و روزهای واردشده فقط روی همین دستگاه ذخیره است. برنامه هر هفت روز یادآوری می‌کند؛ برای انتقال به دستگاه دیگر هم از همین استفاده کن.' + (App.examState().backup.lastBackupAt ? ' آخرین پشتیبان ثبت‌شده: ' + App.jal(App.dateOfTs(App.examState().backup.lastBackupAt), true) + '.' : ' هنوز پشتیبانی ثبت نشده است.')),
      h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: async () => { try { await exportBackup(); } catch (e) { App.toast('پشتیبان‌گیری انجام نشد: ' + e.message); } } }, 'دریافت فایل پشتیبان'), h('button', { class: 'btn', onclick: () => bfile.click() }, 'بازیابی از فایل'), bfile),
      h('p', { class: 'mut c' }, 'نسخه برنامه ' + ((window.AppVersion || {}).app || 'نامعلوم') + ' | قالب پشتیبان ' + fa((window.AppVersion || {}).backupFormat || 1)));
    el.append(backupCard);
    if (new URLSearchParams((params && params.q) || '').get('backup') === '1') setTimeout(() => backupCard.scrollIntoView({ block: 'start' }), 50);

    if (deferredInstall) el.append(h('div', { class: 'card' }, h('b', null, 'نصب روی صفحهٔ اصلی'), h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: async () => { deferredInstall.prompt(); deferredInstall = null; } }, 'نصب برنامه'))));
    else el.append(h('p', { class: 'mut' }, 'برای نصب: در Chrome گزینهٔ «افزودن به صفحهٔ اصلی» و در Safari گزینهٔ Share ← «Add to Home Screen».'));

    el.append(h('div', { class: 'card' }, h('b', null, 'پاک‌کردن'), h('p', { class: 'mut' }, 'پاک‌کردن پیشرفت، یادداشت، مرور و بایگانی سابقه (روزهای واردشده و تنظیمات باقی می‌ماند).'), h('button', { class: 'btn bad', onclick: async () => { if (confirm('همهٔ پیشرفت و یادداشت‌ها پاک شود؟ این کار برگشت‌پذیر نیست.') && confirm('مطمئنی؟ بهتر است اول پشتیبان بگیری.')) { const ex = App.S.extra; App.S = Object.assign({}, App.S, { read: {}, study: {}, att: {}, rev: {}, ann: [], wr: {}, marks: {}, act: {}, last: null, final: {}, holiday: null, archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [], learning: [] }, learning: { v: 1, sessions: {}, reviewLog: [], wellbeing: {}, minimumDays: {}, reserveOverrides: {}, mixed: [] }, quizSession: null, exam: window.ExamPure.emptyExam() }); App.S.extra = ex; App.topicState = { schemaVersion: 1, topics: {} }; const okClear = await Promise.all([App.flush(), App.saveTopicState(), App.clearPlan()]); for (const k of await App.idb.keys()) if (/^(pre-restore|preimport):/.test(String(k))) await App.idb.del(k); if (okClear.includes(false)) { App.toast('بخشی از پاک‌کردن ذخیره نشد؛ فضای دستگاه را بررسی کن'); return; } location.hash = '#/'; location.reload(); } } }, 'پاک‌کردن پیشرفت')));
    const tot = App.idx.reduce((s, m) => s + ((m.counts && m.counts.tests) || 0), 0);
    el.append(h('p', { class: 'mut c' }, 'نسخه برنامه ' + ((window.AppVersion || {}).app || 'نامعلوم') + ' · ' + fa(App.idx.length) + ' روز · ' + fa(tot) + ' تست'));
  }

  function download(name, blob) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function exportBackup() {
    const exam = App.examState();
    const previous = exam.backup;
    try {
      const flushed = await Promise.all([App.flush(), App.saveTopicState()]);
      if (flushed.includes(false)) throw new Error('ذخیره‌سازی روی دستگاه کامل نشد');
      const keys = (await App.idb.keys()).filter(k => String(k).startsWith('x:')); const extra = {};
      for (const k of keys) extra[k] = await App.idb.get(k);
      const payload = window.ExamPure.backupPayload({ state: App.S, topicState: App.topicState, studyPlan: await App.planSnapshot(), extra, contentVersion: (window.AppVersion || {}).cache || null });
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      download('ekhtebar-backup-' + App.today() + '.json', blob);
      // زمان پشتیبان فقط پس از ساخته شدن فایل و شروع دانلود ثبت می‌شود، نه پیش از آن.
      exam.backup = Object.assign({}, exam.backup, { lastBackupAt: Date.now(), snoozeUntil: null });
      App.save(); if (!await App.flush()) throw new Error('ثبت زمان پشتیبان ذخیره نشد؛ فایل ساخته شد ولی یادآوری خاموش نشد');
    } catch (e) { exam.backup = previous; throw e; }
    App.toast('فایل پشتیبان ساخته شد؛ ذخیره‌شدنش را در پوشهٔ دانلود بررسی کن', 4500);
  }
  async function importBackup(f) {
    if (!f) return;
    try {
      if (f.size > 64 * 1024 * 1024) throw new Error('فایل پشتیبان بیش از حد بزرگ است');
      const data = window.ExamPure.restoreBackupData(JSON.parse(await f.text()));
      const summary = 'اطلاعات فعلی با این پشتیبان جایگزین شود؟' +
        (data.at ? '\nتاریخ پشتیبان: ' + App.jal(App.dateOfTs(data.at), true) : '') +
        '\nبرنامهٔ مطالعه: ' + (data.studyPlan ? 'از پشتیبان' : 'فعلی نگه داشته می‌شود') +
        '\nپیشرفت مباحث: ' + (data.topicState ? 'از پشتیبان' : 'فعلی نگه داشته می‌شود') +
        (data.appVersion ? '\nنسخهٔ برنامهٔ پشتیبان: ' + data.appVersion : '') +
        '\nروز خوانده‌شده در پشتیبان: ' + fa(Object.keys(data.state.read || {}).length) + ' · پاسخ ثبت‌شده: ' + fa(Object.values(data.state.att || {}).reduce((s, d) => s + Object.keys(d || {}).length, 0)) +
        '\nروزهای واردشده در پشتیبان: ' + fa(Object.keys(data.extra).length) +
        '\nپیش از بازیابی، از وضعیت فعلی یک نسخهٔ داخلی نگه داشته می‌شود.';
      if (!confirm(summary)) return;
      // نسخهٔ داخلی پیش از بازیابی + مجموعهٔ دقیق روزهای واردشده (حذف غایب‌ها)
      if (!await App.flush()) throw new Error('ذخیرهٔ وضعیت فعلی کامل نشد؛ بازیابی شروع نشد');
      const curKeys = (await App.idb.keys()).filter(k => String(k).startsWith('x:'));
      const curExtra = {}; for (const k of curKeys) curExtra[k] = await App.idb.get(k);
      const snapshot = { state: App.S, topicState: App.topicState, studyPlan: await App.planSnapshot(), extra: curExtra };
      const must = async (ok, what) => { if (ok === false) throw new Error('نوشتن ' + what + ' انجام نشد'); };
      await must(await App.idb.set('pre-restore:' + Date.now(), snapshot), 'نسخهٔ داخلی پیش از بازیابی');
      // نسخه‌های داخلی قدیمی انباشته نمی‌شوند؛ فقط دو تای آخر می‌ماند.
      const olds = (await App.idb.keys()).filter(k => /^pre-restore:/.test(String(k))).sort();
      for (const k of olds.slice(0, Math.max(0, olds.length - 2))) await App.idb.del(k);
      try {
        for (const k of curKeys) if (!(k in data.extra)) await must(await App.idb.del(k), k);
        for (const k in data.extra) await must(await App.idb.set(k, data.extra[k]), k);
        await must(await App.idb.set('state', data.state), 'پیشرفت');
        if (data.topicState) await must(await App.idb.set('topicState', data.topicState), 'پیشرفت مباحث');
        if (data.studyPlan && await App.restorePlan(data.studyPlan) === false) throw new Error('نوشتن برنامهٔ مطالعه انجام نشد');
      } catch (e) {
        // تلاش برای برگرداندن وضعیت پیش از بازیابی؛ اگر آن هم نشد، صریح می‌گوییم.
        let rolled = true;
        try {
          for (const k of (await App.idb.keys()).filter(k => String(k).startsWith('x:'))) if (!(k in curExtra)) rolled = await App.idb.del(k) !== false && rolled;
          for (const k in curExtra) rolled = await App.idb.set(k, curExtra[k]) !== false && rolled;
          rolled = await App.idb.set('state', snapshot.state) !== false && rolled;
          rolled = await App.idb.set('topicState', snapshot.topicState) !== false && rolled;
          if (snapshot.studyPlan) rolled = await App.restorePlan(snapshot.studyPlan) !== false && rolled;
        } catch (_) { rolled = false; }
        throw new Error(e.message + (rolled ? '؛ وضعیت قبلی برگردانده شد' : '؛ برگرداندن وضعیت قبلی هم کامل نشد، از فایل پشتیبان دوباره بازیابی کن'));
      }
      location.reload();
    } catch (e) { alert('بازیابی انجام نشد: ' + e.message); }
  }

  /* ---------- ورود فایل ---------- */
  function guessCourse(d) { for (const c of App.COURSES) if (c.from && d >= c.from && d <= c.to) return c.id; return 'other'; }
  async function importFiles(files) {
    if (!files.length) return;
    if (files.length > 400) { App.toast('تعداد فایل‌ها بیش از حد است'); return; }
    const items = []; let totalChars = 0;
    for (const f of files) {
      if (/\.zip$/i.test(f.name)) {
        try {
          if (f.size > 30 * 1024 * 1024) { App.toast('ZIP بیش از حد بزرگ است: ' + f.name); continue; }
          const z = await JSZip.loadAsync(f);
          const names = Object.keys(z.files).filter(name => !z.files[name].dir && /\.(md|txt)$/i.test(name) && !/__MACOSX|\/\./.test(name));
          if (names.length > 400) { App.toast('تعداد فایل‌های ZIP بیش از حد است: ' + f.name); continue; }
          for (const name of names) { const e = z.files[name]; const text = await e.async('string'); if (text.length > 2 * 1024 * 1024 || totalChars + text.length > 32 * 1024 * 1024) { App.toast('فایل بیش از حد بزرگ رد شد: ' + name); continue; } totalChars += text.length; items.push({ name: name.split('/').pop(), text }); }
        } catch (e) { App.toast('ZIP خوانده نشد: ' + f.name); }
      } else { if (f.size > 2 * 1024 * 1024 || totalChars + f.size > 32 * 1024 * 1024) { App.toast('فایل بیش از حد بزرگ رد شد: ' + f.name); continue; } const text = await f.text(); totalChars += text.length; items.push({ name: f.name, text }); }
    }
    const rows = items.map(it => {
      const d = window.Parser.dayFromName(it.name) || window.Parser.dayFromText(it.text) || '';
      return Object.assign(it, { day: d, course: d ? guessCourse(+d) : 'other', on: true });
    });
    if (!rows.length) { App.toast('فایل مناسبی پیدا نشد'); return; }
    const tb = h('div', { class: 'imp' });
    rows.forEach(r => {
      const din = h('input', { type: 'number', min: 1, value: r.day, placeholder: 'روز', oninput: () => { r.day = +din.value || ''; if (r.day) { r.course = guessCourse(r.day); cs.value = r.course; } } });
      const cs = h('select', { onchange: () => { r.course = cs.value; } }, App.COURSES.map(c => h('option', { value: c.id, selected: c.id === r.course ? true : null }, c.name)));
      const ck = h('input', { type: 'checkbox', checked: true, onchange: () => { r.on = ck.checked; } });
      tb.append(h('div', { class: 'imp-r' }, ck, h('span', { class: 'fn' }, r.name), din, cs));
    });
    const go = h('button', { class: 'btn pri lg', onclick: async () => {
      go.disabled = true; const rep = [];
      const prepared = [];
      for (const r of rows) {
        if (!r.on) continue;
        const d = +r.day;
        if (!Number.isInteger(d) || d < 1 || d > 999) { rep.push({ message: r.name + ': شمارهٔ روز نامعتبر، رد شد' }); continue; }
        if (prepared.some(x => x.d === d)) { rep.push({ message: r.name + ': روز ' + fa(d) + ' در همین دسته تکراری است، رد شد' }); continue; }
        const p = window.Parser.parseDay(r.text, d), old = App.metaOf(d);
        prepared.push({ r, d, p, old });
      }
      const replacements = [];
      for (const item of prepared) if (item.old) {
        const oldMd = await App.getMd(item.d);
        const oldParsed = await App.getParsed(item.d);
        const attempts = Object.keys(App.S.att[item.d] || {}).length;
        const reviews = Object.values(App.S.rev).filter(x => x && x.day === item.d).length;
        const drafts = Object.keys(App.S.wr || {}).filter(k => (k.startsWith(item.d + ':w') || k.startsWith('wv1-' + App.pad3(item.d) + '-')) && App.S.wr[k] && App.S.wr[k].draft).length;
        item.backup = {
          day: item.d, md: oldMd, meta: item.old,
          att: App.S.att[item.d] || {},
          rev: Object.fromEntries(Object.entries(App.S.rev).filter(([,v]) => v && v.day === item.d)),
          wr: Object.fromEntries(Object.entries(App.S.wr || {}).filter(([k]) => k.startsWith(item.d + ':w') || k.startsWith('wv1-' + App.pad3(item.d) + '-'))),
          ann: (App.S.ann || []).filter(x => x.day === item.d),
          counts: { tests: oldParsed.counts.tests, attempts, reviews, drafts }
        };
        replacements.push(item);
      }
      if (replacements.length) {
        const report = replacements.map(x => {
          const n = x.backup.counts;
          return 'روز ' + fa(x.d) + ': ' + fa(n.tests) + ' تست قبلی، ' + fa(n.attempts) +
            ' سابقهٔ پاسخ، ' + fa(n.reviews) + ' مرور و ' + fa(n.drafts) + ' پیش‌نویس نوشتنی تحت‌تأثیر؛ قبل از جایگزینی پشتیبان گرفته می‌شود.';
        }).join('\n');
        if (!confirm('گزارش جایگزینی روزهای موجود:\n' + report + '\n\nادامه بدهم؟')) { go.disabled = false; return; }
        try {
          await exportBackup();
          for (const item of replacements) {
            if (await App.idb.set('preimport:' + item.d + ':' + Date.now(), item.backup) === false) throw new Error('نسخهٔ داخلی روز ' + fa(item.d) + ' ذخیره نشد');
          }
          const oldPre = (await App.idb.keys()).filter(k => /^preimport:/.test(String(k))).sort();
          for (const k of oldPre.slice(0, Math.max(0, oldPre.length - 10))) await App.idb.del(k);
        } catch (e) {
          go.disabled = false;
          App.toast('پشتیبان‌گیری انجام نشد؛ هیچ روزی جایگزین نشد: ' + e.message);
          return;
        }
      }
      for (const item of prepared) {
        const r = item.r, d = item.d, p = item.p, old = item.old;
        const linked = (window.TopicLayer && window.TopicLayer.manifest.topics || []).filter(topic =>
          (topic.sources || []).some(source => source.day === d));
        const broken = [], missingQuestions = [];
        linked.forEach(topic => {
          (topic.sources || []).filter(source => source.day === d).forEach(source => {
            const resolved = window.TopicLayer.resolveSource(r.text, d, source);
            if (!resolved.valid) broken.push(topic.title + ' (' + source.heading + ')');
          });
          (topic.questionRefs || []).filter(ref => ref && ref.day === d).forEach(ref => {
            const found = p.tests.some(q => [q.id, q.legacyId, q.stableId].some(id => id != null && String(id) === String(ref.id)));
            if (!found) missingQuestions.push(topic.title + ' (' + ref.id + ')');
          });
        });
        if (old && (broken.length || missingQuestions.length)) {
          const why = [];
          if (broken.length) why.push('تیترهای منبع پیدا نشد: ' + broken.join('، '));
          if (missingQuestions.length) why.push('شناسهٔ تست‌های ارجاع‌شده پیدا نشد: ' + missingQuestions.join('، '));
          rep.push({ message: 'روز ' + fa(d) + ': جایگزینی انجام نشد؛ ' + why.join('؛ ') });
          continue;
        }
        const meta = { day: d, title: window.Parser.shortTitle(p.title, r.name) || ('روز ' + d), subtitle: p.subtitle, size: r.text.length, counts: p.counts, warn: p.warn, issues: p.issues, course: r.course, written: p.written.map(w => ({ id: w.id, stableId: w.stableId, kind: w.kind, title: w.title, a: !!w.answer })), imported: true, importedAt: Date.now() };
        if (await App.idb.set('x:' + d, { md: r.text }) === false) { rep.push({ message: 'روز ' + fa(d) + ': متن ذخیره نشد؛ وارد نشد' }); continue; }
        App.S.extra[d] = meta; App.invalidate(d);
        rep.push({ message: 'روز ' + fa(d) + ' ' + (old ? '(جایگزین شد؛ پشتیبان ذخیره شد)' : '(جدید)') + ': ' + fa(p.counts.tests) + ' تست، ' + fa(p.counts.cards + p.counts.golds) + ' کارت، ' + fa(p.written.length) + ' تمرین نوشتن' + (p.issues.length ? ' — هشدار: ' + p.issues.join('؛ ') : '') });
      }
      if (!await App.flush()) rep.push({ message: 'ذخیرهٔ اطلاعات روزهای واردشده کامل نشد؛ فضای دستگاه را بررسی کن' }); await App.loadIndex();
      // App.sheet خودش برگهٔ تأیید را بدون history.back() با گزارش جایگزین می‌کند؛
      // بستن دستی پیش از آن، برگشتِ در صف را به بستن گزارش تازه تبدیل می‌کرد.
      App.sheet('گزارش ورود', h('div', null, rep.map(t => h('p', null, t.message)), h('button', { class: 'btn pri', onclick: () => { App._overlayRouteClear = true; App.closeSheet(); App.route(); } }, 'بستن')));
    } }, 'وارد کن');
    App.sheet('تأیید ورود فایل‌ها', h('div', null, h('p', { class: 'mut' }, 'شمارهٔ روز و درس هر فایل را بررسی کن.'), tb, go));
  }

  /* ---------- منوی اصلی ---------- */
  let menuRoot = null;
  function menuLink(href, label, icon) {
    const current = (location.hash || '#/') === href || (href !== '#/' && (location.hash || '').startsWith(href + '/'));
    return h('a', { class: 'menu-link' + (current ? ' on' : ''), href, 'aria-current': current ? 'page' : null,
      onclick: ev => {
        const same = (location.hash || '#/') === href;
        App._overlayRouteClear = true; closeMenu(false, true); App._overlayRouteClear = false;
        if (same) { ev.preventDefault(); scrollTo(0, 0); }
      } }, h('span', { class: 'menu-icon', 'aria-hidden': 'true' }, icon), h('span', null, label), current ? h('span', { class: 'badge ok' }, 'اینجا هستی') : null);
  }
  function menuGroup(label, links) {
    return h('section', { class: 'menu-group' }, h('h2', null, label), ...links.map(x => menuLink(x[0], x[1], x[2])));
  }
  function buildMenu() {
    if (menuRoot) return;
    menuRoot = h('div', { id: 'app-menu', class: 'menu-backdrop', 'aria-hidden': 'true' },
      h('aside', { class: 'menu-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'منوی اصلی', onclick: ev => ev.stopPropagation() },
        h('div', { class: 'menu-head' }, h('div', null, h('b', null, 'اختبار من'), h('small', null, 'دسترسی سریع به امکانات')), h('button', { class: 'menu-close', type: 'button', 'aria-label': 'بستن منو', onclick: closeMenu }, '×')),
        h('nav', { class: 'menu-list', 'aria-label': 'امکانات برنامه' },
          menuGroup('فضای اصلی', [['#/', 'خانه', '⌂'], ['#/plan', 'برنامهٔ سه‌دوره‌ای', '◷'], ['#/lib', 'درس‌ها', '▤'], ['#/review', 'مرور امروز', '↻'], ['#/tests', 'آزمون‌ها', '✓']]),
          menuGroup('مطالعه و تمرین', [['#/topics', 'مطالعهٔ موضوعی', '▦'], ['#/exam', 'تمرین آزمون واقعی', '◷'], ['#/write', 'تمرین نوشتن', '✎'], ['#/search', 'جست‌وجو در روزها', '⌕'], ['#/study-history', 'سابقه و ادامهٔ مطالعه', '◷']]),
          menuGroup('مرور و ارزیابی', [['#/exam/report', 'کارنامهٔ تمرینی', '▥'], ['#/exam/errors', 'دفتر خطا بر پایهٔ علت', '✎'], ['#/stats', 'آمار و نقاط قوت و ضعف', '▥'], ['#/final', 'مرور نهایی', '◉'], ['#/notes', 'یادداشت‌ها، هایلایت‌ها و نشان‌ها', '☆']]),
          menuGroup('مدیریت', [['#/settings', 'تنظیمات و پشتیبان‌گیری', '⚙']]))));
    menuRoot.addEventListener('click', ev => { if (ev.target === menuRoot) closeMenu(); });
    document.body.append(menuRoot);
  }
  function openMenu() {
    if (menuRoot && !menuRoot.classList.contains('is-open')) { menuRoot.remove(); menuRoot = null; }
    buildMenu();
    if (!menuRoot.classList.contains('is-open')) App.overlayOpened(closeMenu);
    menuRoot.classList.add('is-open');
    menuRoot.setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
    const toggle = $('#menubtn');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    const close = menuRoot.querySelector('.menu-close');
    if (close) close.focus();
  }
  function closeMenu(fromPop, navigating) {
    if (!menuRoot || !menuRoot.classList.contains('is-open')) return;
    App.overlayClosed(closeMenu, fromPop === true);
    menuRoot.classList.remove('is-open');
    menuRoot.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
    const toggle = $('#menubtn');
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); if (!navigating) toggle.focus(); }
  }

  /* ---------- راه‌اندازی ---------- */
  async function start() {
    await App.boot();
    $('#nav').append(
      navItem('home', '#/', 'خانه', 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
      navItem('lib', '#/lib', 'درس‌ها', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h7'),
      navItem('review', '#/review', 'مرور', 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2', true),
      navItem('tests', '#/tests', 'آزمون‌ها', 'M9 11l3 3 8-8M5 5h9M5 10h2M5 15h9M5 20h14'));
    $('#menubtn').addEventListener('click', openMenu);
    $('#sbtn').addEventListener('click', () => { location.hash = '#/search'; });
    addEventListener('keydown', ev => {
      if (!menuRoot || !menuRoot.classList.contains('is-open')) return;
      if (ev.key === 'Escape') { if (App._overlays[App._overlays.length - 1] === closeMenu) closeMenu(); return; }
      if (ev.key === 'Tab') {
        const focusable = Array.from(menuRoot.querySelectorAll('a[href],button:not([disabled])'));
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });
    addEventListener('hashchange', () => { App.route(); });
    addEventListener('pagehide', () => App.flush());
    document.addEventListener('visibilitychange', () => { if (document.hidden) App.flush(); });
    await App.route();
    if (App.pruneAnswerlessCards) App.pruneAnswerlessCards().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      // به‌روزرسانی خودکار: نسخهٔ جدید خودش فعال می‌شود و صفحه فقط یک بار بازبارگذاری می‌شود؛
      // در نصب اول (بدون کنترل‌کنندهٔ قبلی) بازبارگذاری نداریم تا حلقه ساخته نشود.
      const hadController = !!navigator.serviceWorker.controller;
      let reloadingForUpdate = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloadingForUpdate) return;
        const ex = (App.S && App.S.exam) || {};
        const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName || '');
        const busy = App.examLocked || App._overlays.length || typing ||
          (App.S && App.S.quizSession) || (App.S && App.S.reviewSession) ||
          (ex.activeWritten && Date.now() < ex.activeWritten.endsAt) ||
          (ex.activeOral && ['thinking', 'speaking'].includes(ex.activeOral.phase));
        if (busy) { App.toast('نسخهٔ جدید آماده است؛ پس از پایان این کار برنامه را ببند و باز کن', 6000); return; }
        reloadingForUpdate = true;
        Promise.resolve(App.flush && App.flush()).catch(() => {}).then(() => location.reload());
      });
      navigator.serviceWorker.addEventListener('message', event => {
        const data = event.data || {};
        if (data.type === 'EK_UPDATE_DOWNLOADING' && (data.done === 0 || data.done === data.total || data.done % 10 === 0)) {
          App.toast('به‌روزرسانی در حال آماده‌شدن است… ' + fa(data.done || 0) + ' از ' + fa(data.total || 0) + ' فایل', 4000);
        } else if (data.type === 'EK_UPDATE_READY') {
          App.toast('به‌روزرسانی آماده است', 4000);
        } else if (data.type === 'EK_UPDATE_FAILED') {
          App.toast('به‌روزرسانی کامل نشد؛ نسخهٔ فعلی سالم ماند و بعداً دوباره تلاش می‌شود', 6000);
        }
      });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then(reg => {
          reg.addEventListener('updatefound', () => App.toast('به‌روزرسانی در حال آماده‌شدن است…', 4000));
          return reg.update();
        })
        .catch(() => { App.toast('بررسی به‌روزرسانی انجام نشد؛ نسخهٔ فعلی و داده‌ات سر جایش است', 6000); });
    }
  }
  function navItem(n, href, label, path, badge) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '24'); svg.setAttribute('height', '24');
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', path); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); svg.append(p);
    return h('a', { href, 'data-n': n, onclick: ev => { if ((location.hash || '#/') === href) { ev.preventDefault(); scrollTo(0, 0); } } }, svg, h('span', null, label), badge ? h('i', { class: 'nb', style: 'display:none' }) : null);
  }
  start().catch(e => {
    console.error(e);
    const host = view();
    if (host) {
      host.innerHTML = '';
      host.append(h('div', { class: 'empty', role: 'alert' }, 'برنامه باز نشد. داده‌ات پاک نشده است؛ دوباره تلاش کن.',
        h('br'), h('button', { class: 'btn pri', type: 'button', onclick: () => location.reload() }, 'تلاش دوباره')));
    }
  });
})();
