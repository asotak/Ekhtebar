/* quiz.js — آزمون تستی، دفتر اشتباهات و مرور فاصله‌دار */
(function () {
  'use strict';
  const { h, $, $$, fa } = App;
  const LETTER = ['الف', 'ب', 'ج', 'د'];
  const STEPS = [1, 3, 7, 30, 60, 120];
  App.STEPS = STEPS;

  /* ================= مرور فاصله‌دار ================= */
  App.addReview = function (key, item, due) {
    if (App.S.rev[key]) return false;
    App.S.rev[key] = Object.assign({ due: due || App.addDays(App.today(), 1), step: -1, lapses: 0 }, item);
    return true;
  };
  App.archiveReview = function (key) {
    const it = App.S.rev[key]; if (!it) return;
    if (window.HistoryPure && window.HistoryPure.ensureArchive) window.HistoryPure.ensureArchive(App.S);
    if (!App.S.archive) App.S.archive = { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] };
    if (!App.S.archive.rev) App.S.archive.rev = {};
    let archiveKey = key;
    if (App.S.archive.rev[archiveKey]) archiveKey = key + ':archived:' + Date.now();
    let n = 2;
    while (App.S.archive.rev[archiveKey]) archiveKey = key + ':archived:' + Date.now() + ':' + (n++);
    App.S.archive.rev[archiveKey] = it; delete App.S.rev[key]; App.save();
  };
  App.addDayCards = function (day, parsed, now, all) {
    let n = 0; const due = now ? App.today() : App.addDays(App.today(), 1);
    const selected = all || !window.LearningPure
      ? (parsed.cards || []).filter(c => c && c.back && String(c.back).trim()).map(c => ({ key: 'c:' + c.stableId, item: c, t: 'c' }))
          .concat((parsed.goldItems || []).map(g => ({ key: 'n:' + g.stableId, item: g, t: 'n' })))
      : window.LearningPure.selectAutoCards(parsed, App.S.rev, 5);
    selected.forEach(x => {
      if (App.addReview(x.key, { t: x.t, day, ref: x.item.stableId, legacyRef: x.item.legacyIndex }, due)) n++;
    });
    if (n) App.save();
    return n;
  };
  function rate(key, g) {
    const it = App.S.rev[key]; if (!it) return;
    const t = App.today();
    if (g === 'again') { it.lapses = (it.lapses || 0) + 1; it.step = -1; it.relearn = true; it.due = t; }
    else {
      if (it.relearn) { it.relearn = false; it.step = 0; }
      else it.step = Math.min(STEPS.length - 1, (it.step < 0 ? -1 : it.step) + (g === 'easy' ? 2 : 1));
      if (it.step < 0) it.step = 0;
      it.due = App.addDays(t, STEPS[it.step]);
    }
    if (App.recordReviewOutcome) App.recordReviewOutcome(key, it, g);
    App.bump('v'); App.save();
  }
  App.rateReview = rate;
  function reviewedToday() {
    const today = App.today();
    const a = App.S.act[today];
    const actual = a ? (a.v || 0) : 0;
    const baseline = App.S.reviewCapBaseline;
    // بعد از شروع تازه، مرورهای همان روزِ پیش از شروع نباید سقف صف تازه را مصرف کنند.
    return baseline && baseline.date === today ? Math.max(0, actual - (+baseline.count || 0)) : actual;
  }
  App.dueList = function () {
    if (App.S.holiday) return [];
    const t = App.today();
    const keys = Object.keys(App.S.rev).filter(k => App.S.rev[k].due <= t);
    return window.LearningPure ? window.LearningPure.sortReviewKeys(App.S.rev, keys, t)
      : keys.sort((a, b) => App.S.rev[a].due.localeCompare(App.S.rev[b].due));
  };
  App.selectedDueList = function () {
    const due = App.dueList();
    if (!window.LearningPure) return due.slice(0, Math.max(0, App.S.settings.cap - reviewedToday()));
    const minutes = App.S.settings.reviewMinutes == null ? 20 : App.S.settings.reviewMinutes;
    return window.LearningPure.selectDueReviews(App.S.rev, due, {
      today: App.today(), minutes, maxItems: App.S.settings.cap, spentMinutes: reviewedToday(),
    });
  };
  App.dueCount = function () { return App.selectedDueList().length; };
  // کارت‌های بدون پاسخی که پیش‌تر وارد صف شده‌اند بایگانی می‌شوند؛ سابقه حذف نمی‌شود و نمره‌ای ثبت نمی‌شود.
  App.pruneAnswerlessCards = async function () {
    const keys = Object.keys(App.S.rev).filter(k => App.S.rev[k] && App.S.rev[k].t === 'c');
    if (!keys.length) return 0;
    const byDay = {};
    keys.forEach(k => { const d = App.S.rev[k].day; (byDay[d] = byDay[d] || []).push(k); });
    let n = 0;
    for (const d of Object.keys(byDay)) {
      let parsed = null;
      try { parsed = await App.getParsed(+d); } catch (e) { continue; }
      const answerless = new Set((parsed.cards || []).filter(c => !c.back || !String(c.back).trim()).map(c => c.stableId));
      byDay[d].forEach(k => { if (App.S.rev[k] && answerless.has(App.S.rev[k].ref)) { App.archiveReview(k); n++; } });
    }
    if (n) App.save();
    return n;
  };
  App.setHoliday = function (on) {
    if (on && !App.S.holiday) { App.S.holiday = { start: App.today() }; }
    else if (!on && App.S.holiday) {
      const sh = Math.max(0, App.diffDays(App.S.holiday.start, App.today()));
      if (sh) Object.values(App.S.rev).forEach(it => { it.due = App.addDays(it.due, sh); });
      App.S.holiday = null;
    }
    App.save();
  };

  App.view.review = async function (el, params) {
    const routeVersion = App.routeVersion || 0;
    if (App.pruneAnswerlessCards) await App.pruneAnswerlessCards();
    if (routeVersion !== (App.routeVersion || 0)) return;
    if (!App._reviewSession && App.S.reviewSession && Array.isArray(App.S.reviewSession.queue) && App.S.reviewSession.queue.length) {
      App._reviewSession = App.S.reviewSession;
    }
    if (App._reviewSession && App._reviewSession.queue.length) { runReview(el, null, true); return; }
    const all = Object.keys(App.S.rev).length; const due = App.dueList(); const selected = App.selectedDueList(); const cap = App.S.settings.cap;
    const n = selected.length;
    el.append(h('h1', { class: 'ph' }, 'مرور'));
    const hol = App.S.holiday;
    el.append(h('div', { class: 'card big' },
      hol ? h('div', null, h('b', null, 'حالت تعطیلی روشن است'), h('p', { class: 'mut' }, 'از ' + App.jal(hol.start, true) + '. هنگام خاموش کردن، موعد همهٔ موارد به‌اندازهٔ روزهای تعطیلی جلو می‌رود تا چیزی انباشته نشود.'),
        h('button', { class: 'btn pri', onclick: () => { App.setHoliday(false); App.route(true); } }, 'پایان تعطیلی'))
        : h('div', null,
          h('div', { class: 'stat' }, h('b', null, fa(n)), h('span', null, 'مورد برای امروز')),
          h('p', { class: 'mut' }, 'سقف زمانی امروز ' + fa(App.S.settings.reviewMinutes == null ? 20 : App.S.settings.reviewMinutes) + ' دقیقه و حداکثر ' + fa(cap) + ' مورد · خطا و بازگشت سررسیدشده اول‌اند · امروز مرور شده ' + fa(reviewedToday()) + ' · موعدگذشتهٔ کل ' + fa(due.length) + ' · کل صف ' + fa(all)),
          n ? h('button', { class: 'btn pri lg', onclick: () => runReview(el, selected) }, 'شروع مرور') : h('p', null, all ? 'برای امروز کاری نمانده است.' : 'صف مرور خالی است. با علامت‌گذاری «خوانده شد» یا پاسخ غلط به تست‌ها، موارد خودکار اضافه می‌شوند.'),
          h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { App.setHoliday(true); App.route(true); } }, 'حالت تعطیلی')))));
    // پیش‌بینی ۷ روز آینده
    const fc = []; for (let i = 0; i < 7; i++) { const d = App.addDays(App.today(), i); fc.push(Object.values(App.S.rev).filter(x => i === 0 ? x.due <= d : x.due === d).length); }
    const mx = Math.max(1, ...fc);
    el.append(h('div', { class: 'card' }, h('b', null, 'بار مرور هفتهٔ آینده'),
      h('div', { class: 'bars' }, fc.map((v, i) => h('div', { class: 'bar' }, h('i', { style: 'height:' + Math.round(v / mx * 70) + 'px' }), h('span', null, fa(v)), h('small', null, i === 0 ? 'امروز' : i === 1 ? 'فردا' : fa(i)))))));
    const types = { c: 'فلش‌کارت', n: 'نکتهٔ طلایی', q: 'تست اشتباه/مردد', s: 'بخش علامت‌خورده', w: 'نوشتن' };
    const cnt = {}; Object.values(App.S.rev).forEach(x => cnt[x.t] = (cnt[x.t] || 0) + 1);
    if (all) el.append(h('p', { class: 'mut' }, 'ترکیب صف: ' + Object.keys(cnt).map(k => (types[k] || 'مورد مرور') + ' ' + fa(cnt[k])).join(' · ')));
  };

  async function runReview(el, keys, resume) {
    if (!resume || !App._reviewSession) {
      App._reviewSession = { queue: keys.slice(), again: {}, done: 0, total: keys.length, revealed: false, answered: null, date: App.today() };
    }
    const session = App._reviewSession;
    const persistReview = () => { App.S.reviewSession = session.queue.length ? session : null; App.save(); };
    persistReview();
    const renderVersion = App.routeVersion || 0;
    const stale = () => renderVersion !== (App.routeVersion || 0) || App._reviewSession !== session;
    let queue = session.queue; const again = session.again; let done = session.done; const total = session.total;
    const root = el;
    async function step() {
      root.innerHTML = '';
      if (!queue.length) { App._reviewSession = null; App.S.reviewSession = null; App.save();
        root.append(h('div', { class: 'card big c' }, h('div', { class: 'stat' }, h('b', null, '✓'), h('span', null, 'مرور امروز تمام شد')), h('p', { class: 'mut' }, fa(done) + ' مورد مرور شد.'), h('a', { class: 'btn pri', href: '#/' }, '⌂ خانه'), h('a', { class: 'btn', href: '#/review' }, 'صفحهٔ مرور')));
        return;
      }
      const key = queue[0]; const it = App.S.rev[key];
      if (!it) { queue.shift(); return step(); }
      const head = h('div', { class: 'rv-h' }, h('span', null, fa(done + 1) + ' از ' + fa(total)), h('button', { type: 'button', class: 'x', onclick: () => { App._reviewSession = null; App.S.reviewSession = null; App.save(); App.route(true); } }, 'خروج از مرور (پیشرفت ثبت‌شده می‌ماند)'));
      const card = h('div', { class: 'card rv' });
      root.append(head, h('div', { class: 'progress' }, h('i', { style: 'width:' + Math.round(done / total * 100) + '%' })), card);
      const m = App.metaOf(it.day) || {};
      const src = h('div', { class: 'src' }, h('a', { href: '#/day/' + it.day }, 'درس روز ' + fa(it.day) + ' · ' + (m.title || '')), ' · ', h('a', { href: '#/' }, '⌂ خانه'));
      const btns = (extra) => h('div', { class: 'row rate' },
        h('button', { class: 'btn bad', type: 'button', title: 'همین نوبت دوباره و موعد امروز', onclick: () => grade('again') }, 'دوباره'),
        h('button', { class: 'btn pri', type: 'button', title: 'فاصلهٔ بعدی طبق گام مرور', onclick: () => grade('good') }, 'خوب'),
        h('button', { class: 'btn good', type: 'button', title: 'دو گام جلوتر و فاصلهٔ بیشتر', onclick: () => grade('easy') }, 'آسان'));
      function grade(g) {
        rate(key, g); session.revealed = false; session.answered = null;
        queue.shift();
        if (g === 'again') { again[key] = (again[key] || 0) + 1; if (again[key] <= 2) queue.push(key); }
        else done++;
        if (g === 'again' && again[key] > 2) done++;
        session.done = done;
        persistReview();
        step(); scrollTo(0, 0);
      }
      if (it.t === 'c' || it.t === 'n') {
        const p = await App.getParsed(it.day); if (stale()) return;
        const c = it.t === 'c' ? p.cards.find(x => x.stableId === it.ref) : (() => { const g = (p.goldItems || []).find(x => x.stableId === it.ref); return g ? { front: g.text, back: '' } : null; })();
        if (!c || (it.t === 'c' && (!c.back || !String(c.back).trim()))) { App.archiveReview(key); queue.shift(); session.done = done; return step(); }
        if (it.t === 'n') {
          const goldBack = h('div', { class: 'back' });
          const revealGold = () => { session.revealed = true; persistReview(); goldBack.append(src, h('p', { class: 'mut' }, 'با پاسخ خودت مقایسه کن و نمره بده.'), btns()); };
          const showGold = h('button', { class: 'btn pri lg', type: 'button', onclick: () => { showGold.replaceWith(goldBack); revealGold(); } }, 'از حفظ گفتم؛ نشان بده');
          card.append(h('div', { class: 'tag' }, 'نکتهٔ طلایی'), h('p', { class: 'mut' }, 'اول نکته را از حفظ بگو، بعد متن را ببین.'), session.revealed ? goldBack : showGold);
          if (session.revealed) revealGold();
        } else {
          const back = h('div', { class: 'back' });
          const reveal = () => { session.revealed = true; persistReview(); back.append(h('div', null, c.back), src, btns()); };
          const show = h('button', { class: 'btn pri lg', onclick: () => { show.replaceWith(back); reveal(); } }, 'نمایش پاسخ');
          card.append(h('div', { class: 'tag' }, 'فلش‌کارت'), h('div', { class: 'front' }, c.front), session.revealed ? back : show);
          if (session.revealed) reveal();
        }
      } else if (it.t === 'q') {
        const p = await App.getParsed(it.day); if (stale()) return; const t = p.tests.find(x => x.stableId === it.ref);
        if (!t) { App.archiveReview(key); queue.shift(); return step(); }
        card.append(h('div', { class: 'tag' }, 'تست اشتباه'), h('div', { class: 'front' }, t.q));
        let answered = false; const box = h('div', { class: 'opts' });
        const showAnswer = chosen => {
          $$('.opt', box).forEach((b, j) => { b.disabled = true; if (j + 1 === t.ans) { b.classList.add('ok'); b.setAttribute('aria-label', LETTER[j] + '، پاسخ درست'); } if (j + 1 === chosen && chosen !== t.ans) { b.classList.add('no'); b.setAttribute('aria-label', LETTER[j] + '، انتخاب تو، نادرست'); } });
          card.append(h('div', { class: 'fb ' + (chosen === t.ans ? 'ok' : 'no'), role: 'status' }, chosen === t.ans ? 'درست ✓' : 'نادرست؛ پاسخ درست: ' + LETTER[t.ans - 1]));
          if (t.expl) card.append(h('p', { class: 'expl' }, t.expl));
          card.append(
            h('button', { class: 'btn sm', onclick: async () => App.copyVerdict(await App.makeWrongVerdict(it.day, t, chosen)) }, 'کپی برای محک در چت'),
            src, btns());
        };
        t.opts.forEach((o, i) => box.append(h('button', { class: 'opt', onclick: () => {
          if (answered) return; answered = true; session.answered = { key, chosen: i + 1 }; persistReview();
          showAnswer(i + 1);
          recordAttempt(it.day, t, i + 1, false, true);
        } }, h('b', null, LETTER[i]), h('span', null, o))));
        card.append(box);
        if (session.answered && session.answered.key === key) { answered = true; showAnswer(session.answered.chosen); }
      } else {
        const lnk = it.t === 'w' ? '#/write/item/' + encodeURIComponent(it.legacyRef || it.ref) : '#/day/' + it.day + '?j=' + encodeURIComponent(it.ref);
        card.append(h('div', { class: 'tag' }, it.t === 'w' ? 'تمرین نوشتن' : 'بخش علامت‌خورده'), h('div', { class: 'front' }, it.t === 'w' ? ((await writtenTitle(it.ref)) || it.ref) : it.ref), src,
          h('p', { class: 'mut' }, 'اول از حفظ بگو یا بنویس، بعد متن را ببین.'), h('a', { class: 'btn', href: lnk }, 'باز کردن'), btns());
      }
    }
    step();
  }
  async function writtenTitle(id) { const m = /^wv1-(\d{3})-/.exec(id || ''); const day = m ? +m[1] : +String(id).split(':')[0]; if (!day) return ''; const p = await App.getParsed(day); const w = p.written.find(x => x.stableId === id || x.id === id); return w ? w.title : ''; }

  /* ================= ثبت پاسخ ================= */
  function refsOf(t) {
    const s = window.Parser.digits(t.q + ' ' + (t.expl || '')); const set = new Set(); let m;
    const re = /ماده\s*(\d{1,4})/g; while ((m = re.exec(s))) set.add(m[1]);
    const e = window.Parser.digits(t.expl || '');
    if (/^[\d\s و،\-–]+$/.test(e)) (e.match(/\d{1,4}/g) || []).forEach(x => set.add(x));
    return Array.from(set).slice(0, 4);
  }
  function recordAttempt(day, t, chosen, confidence, fromReview, topicId) {
    const conf = window.LearningPure ? window.LearningPure.normalizeConfidence(confidence) : (confidence ? 'hesitant' : 'confident');
    const hes = conf !== 'confident';
    const A = App.S.att[day] || (App.S.att[day] = {});
    const ok = chosen === t.ans; let r = A[t.stableId];
    if (r && r.keyAns != null && r.keyAns !== t.ans) {
      // کلید عوض شده: سابقهٔ کلید قبلی بایگانیِ داخل رکورد و شمارش از نو شروع می‌شود.
      r.epochs = (r.epochs || []).concat([{ keyAns: r.keyAns, f: r.f, n: r.n, w: r.w, s: r.s, archivedAt: Date.now() }]);
      r.f = { c: ok ? 1 : 0, ts: Date.now(), h: hes ? 1 : 0, conf }; r.n = 0; r.w = 0; r.s = 0; r.u = 0; r.us = 0; r.refs = refsOf(t);
    }
    if (!r) r = A[t.stableId] = { f: { c: ok ? 1 : 0, ts: Date.now(), h: hes ? 1 : 0, conf }, n: 0, w: 0, s: 0, u: 0, us: 0, refs: refsOf(t), legacyId: t.id };
    r.keyAns = t.ans; r.legacyId = t.id;
    r.n++; if (ok) r.s++; else { r.w++; r.s = 0; }
    r.lastConf = conf; r.lastTs = Date.now();
    if (ok && hes) { r.u = (r.u || 0) + 1; r.us = 0; }
    else if (ok && !hes) r.us = (r.us || 0) + 1;
    else r.us = 0;
    if (!fromReview) App.bump('q');
    const key = 'q:' + t.stableId;
    if (!ok) { const it = App.S.rev[key]; if (it) { it.step = -1; it.relearn = true; it.due = App.addDays(App.today(), 1); it.lapses = (it.lapses || 0) + 1; } else App.addReview(key, { t: 'q', day, ref: t.stableId, legacyRef: t.id }); }
    else if (hes) {
      const due = App.addDays(App.today(), conf === 'guess' ? 1 : 3);
      if (!App.addReview(key, { t: 'q', day, ref: t.stableId, legacyRef: t.id, step: 0, confidence: conf }, due) && App.S.rev[key]) {
        App.S.rev[key].due = due; App.S.rev[key].confidence = conf;
      }
    }
    if (topicId) {
      const ts = App.topicState || (App.topicState = { schemaVersion: 1, topics: {} });
      const tp = ts.topics[topicId] || (ts.topics[topicId] = { attempts: 0, correct: 0 });
      tp.attempts = (tp.attempts || 0) + 1; if (ok) tp.correct = (tp.correct || 0) + 1;
      tp.lastAttemptAt = Date.now(); App.saveTopicState && App.saveTopicState();
    }
    App.save(); return ok;
  }
  App.recordAttempt = recordAttempt;

  /* ================= جمع‌آوری سؤال‌ها ================= */
  async function questionsOf(day) {
    const p = await App.getParsed(day);
    return p.tests.filter(t => t.ans).map(t => Object.assign({ day }, t));
  }
  const accOf = day => {
    const A = App.S.att[day] || {}; const ids = Object.keys(A).filter(i => /^qv1-/.test(i) && A[i] && A[i].f);
    if (!ids.length) return null; const ok = ids.filter(i => A[i].f.c).length;
    return { n: ids.length, ok, pct: Math.round(ok / ids.length * 100) };
  };
  App.accOf = accOf;

  /* ================= آزمون یک روز ================= */
  App.view.quizDay = async function (el, params) {
    const day = +params[0]; if (!Number.isInteger(day) || day < 1 || day > 178) { el.append(h('div', { class: 'empty' }, 'روز آزمون معتبر نیست.', h('a', { href: '#/tests' }, ' بازگشت به آزمون‌ها'))); return; } const allQs = await questionsOf(day); const m = App.metaOf(day) || {};
    const query = new URLSearchParams(params.q || '');
    const split = window.LearningPure ? window.LearningPure.splitCoreReserve(allQs, day, 'test') : { core: allQs, reserve: [] };
    let scope = ['core', 'reserve', 'all'].includes(query.get('scope')) ? query.get('scope') : 'core';
    if (scope !== 'core' && App.learningState && !App.learningState().reserveOverrides['day:' + day + ':' + scope]) {
      if (!confirm('ذخیره برای سنجش واقعی چرخهٔ دوم نگه داشته شده است. آگاهانه مصرفش می‌کنی؟')) scope = 'core';
      else { App.learningState().reserveOverrides['day:' + day + ':' + scope] = Date.now(); App.save(); }
    }
    el.append(App.contextNav([
      { href: '#/', label: '⌂ خانه' },
      { href: '#/day/' + day, label: 'درس روز ' + fa(day) },
      { href: '#/quiz/day/' + day, label: 'تست‌های روز ' + fa(day), current: true },
      { href: '#/write?day=' + day + '&scope=core', label: 'پرونده‌های روز ' + fa(day) },
    ], 'مقصدهای آزمون روز ' + fa(day)));
    el.append(h('h1', { class: 'ph' }, 'آزمون روز ' + fa(day)), h('p', { class: 'mut' }, m.title || ''));
    if (!allQs.length) { el.append(h('div', { class: 'empty' }, 'برای این روز تستی شناسایی نشد.', h('a', { href: '#/day/' + day }, ' بازگشت به درس'))); return; }
    const a = accOf(day);
    const scopeBox = h('div', { class: 'seg' });
    const body = h('div');
    function drawScope() {
      scopeBox.innerHTML = ''; body.innerHTML = '';
      [['core', 'هستهٔ چرخهٔ اول · ' + fa(split.core.length)], ['reserve', 'ذخیرهٔ چرخهٔ دوم · ' + fa(split.reserve.length)], ['all', 'همه · ' + fa(allQs.length)]].forEach(([id, label]) => {
        scopeBox.append(h('button', { class: 'segb' + (scope === id ? ' on' : ''), type: 'button', onclick: () => {
          if (id !== 'core' && scope === 'core' && !confirm('ذخیره برای سنجش واقعی چرخهٔ دوم نگه داشته شده است. آگاهانه مصرفش می‌کنی؟')) return;
          if (id !== 'core' && App.learningState) { App.learningState().reserveOverrides['day:' + day + ':' + id] = Date.now(); App.save(); }
          scope = id; drawScope();
        } }, label));
      });
      const qs = scope === 'core' ? split.core : scope === 'reserve' ? split.reserve : allQs;
      if (!qs.length) body.append(h('div', { class: 'empty' }, 'در این بخش تستی نیست.'));
      else configPanel(body, { qs, kind: 'day', scope, day, title: 'روز ' + fa(day) + (scope === 'core' ? ' · هسته' : scope === 'reserve' ? ' · ذخیره' : ''), minutes: Math.max(5, Math.round(qs.length * 1.25)), info: a ? 'دفعهٔ اول: ' + fa(a.ok) + ' درست از ' + fa(a.n) + ' · ' + fa(a.pct) + '٪' : 'هنوز به این آزمون پاسخ نداده‌ای.' });
    }
    const resume = App.quizResumeCard && App.quizResumeCard(); if (resume) el.append(resume);
    el.append(h('div', { class: 'card' }, h('b', null, 'هسته و ذخیره'), h('p', { class: 'mut' }, 'در چرخهٔ اول فقط هسته را مصرف کن تا ذخیره برای سنجش بدون آشنایی در چرخهٔ دوم بماند.'), scopeBox), body);
    drawScope();
  };
  function configPanel(el, cfg) {
    let mode = 'practice'; let min = cfg.minutes; let shuffle = false; let produceFirst = !!(App.S.settings && App.S.settings.produceFirst);
    const mBox = h('div', { class: 'seg' });
    const mk = (id, lab) => h('button', { class: 'segb' + (mode === id ? ' on' : ''), onclick: ev => { mode = id; $$('.segb', mBox).forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); timeRow.style.display = id === 'exam' ? '' : 'none'; } }, lab);
    mBox.append(mk('practice', 'تمرین با پاسخ فوری'), mk('exam', 'آزمون زمان‌دار'));
    const mi = h('input', { type: 'number', min: 1, max: 180, value: min, oninput: () => { min = +mi.value || 1; } });
    const timeRow = h('label', { class: 'fld', style: 'display:none' }, 'مدت (دقیقه)', mi);
    const sh = h('label', { class: 'chk' }, h('input', { type: 'checkbox', onchange: ev => { shuffle = ev.target.checked; } }), ' ترتیب سؤال‌ها تصادفی');
    const pf = h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: produceFirst ? true : null, onchange: ev => { produceFirst = ev.target.checked; } }), ' اول پاسخ خودم را تولید کنم، بعد گزینه‌ها را ببینم');
    el.append(h('div', { class: 'card' }, h('p', null, h('b', null, fa(cfg.qs.length) + ' سؤال'), ' · ', cfg.info || ''), mBox, timeRow, sh, pf,
      h('button', { class: 'btn pri lg', onclick: () => { let q = cfg.qs.slice(); if (shuffle) q.sort(() => Math.random() - 0.5); runQuiz(el, q, { mode, minutes: min, title: cfg.title, produceFirst, unlabeled: cfg.unlabeled, kind: cfg.kind, scope: cfg.scope, day: cfg.day }); } }, 'شروع')));
  }

  /* ================= آزمون ترکیبی ================= */
  App.view.tests = async function (el, params) {
    const query = new URLSearchParams((params && params.q) || '');
    el.append(h('h1', { class: 'ph' }, 'آزمون‌ها'));
    const resume = App.quizResumeCard && App.quizResumeCard(); if (resume) el.append(resume);
    const days = App.days();
    const wrongN = wrongList().length;
    const cSel = h('select', null, h('option', { value: '' }, 'همهٔ دروس'), App.COURSES.filter(c => days.some(d => App.courseOf(d) === c.id)).map(c => h('option', { value: c.id }, c.name)));
    const from = h('input', { type: 'number', min: 1, value: days[0] }), to = h('input', { type: 'number', min: 1, value: days[days.length - 1] });
    if (query.get('course')) {
      cSel.value = query.get('course');
      const selectedDays = days.filter(d => App.courseOf(d) === cSel.value);
      if (selectedDays.length) { from.value = selectedDays[0]; to.value = selectedDays[selectedDays.length - 1]; }
    }
    cSel.addEventListener('change', () => {
      const selectedDays = cSel.value ? days.filter(d => App.courseOf(d) === cSel.value) : days;
      if (selectedDays.length) { from.value = selectedDays[0]; to.value = selectedDays[selectedDays.length - 1]; }
    });
    const src = h('select', null, h('option', { value: 'all' }, 'همهٔ تست‌ها'), h('option', { value: 'new' }, 'فقط پاسخ‌نداده‌ها'), h('option', { value: 'wrong' }, 'فقط اشتباه‌ها (' + fa(wrongN) + ')'));
    const cnt = h('input', { type: 'number', min: 5, max: 200, value: 30 });
    const mode = h('select', null, h('option', { value: 'practice' }, 'تمرین با پاسخ فوری'), h('option', { value: 'exam' }, 'آزمون زمان‌دار'));
    const mins = h('input', { type: 'number', min: 1, max: 240, value: 40 });
    cnt.oninput = () => { mins.value = Math.max(5, Math.round((+cnt.value || 0) * 1.25)); };
    el.append(h('div', { class: 'card learning-mixed' }, h('b', null, 'مسئلهٔ مخلوط بدون برچسب'),
      h('p', { class: 'mut' }, 'درس و مبحث تا پس از پاسخ پنهان است؛ هدف انتخاب قاعده میان نهادهای مشابه است، نه اجرای قاعده‌ای که از قبل معلوم است. در چرخه‌های دوم و سوم وزن اصلی تمرین تستی همین باشد.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', type: 'button', onclick: async () => {
          const pool = [];
          for (const d of days) pool.push(...await questionsOf(d));
          const byCourse = {};
          pool.forEach(q => { const c = App.courseOf(q.day); (byCourse[c] = byCourse[c] || []).push(q); });
          Object.values(byCourse).forEach(list => list.sort((a, b) => {
            const ra = App.S.att[a.day] && App.S.att[a.day][a.stableId], rb = App.S.att[b.day] && App.S.att[b.day][b.stableId];
            const sa = ra ? (ra.w || 0) + (ra.u || 0) : 0.5, sb = rb ? (rb.w || 0) + (rb.u || 0) : 0.5;
            return sb - sa || Math.random() - 0.5;
          }));
          const qs = []; let round = 0;
          while (qs.length < 12 && Object.values(byCourse).some(list => list[round])) {
            Object.values(byCourse).forEach(list => { if (list[round] && qs.length < 12) qs.push(list[round]); });
            round++;
          }
          qs.sort(() => Math.random() - 0.5);
          if (!qs.length) { App.toast('سؤالی پیدا نشد'); return; }
          if (App.learningState) { App.learningState().mixed.push({ ts: Date.now(), count: qs.length }); App.save(); }
          runQuiz(el, qs, { mode: 'practice', title: 'مسئلهٔ مخلوط بدون برچسب', unlabeled: true, produceFirst: true, kind: 'mixed' });
        } }, 'شروع ۱۲ مسئلهٔ مخلوط'),
        h('a', { class: 'btn', href: '#/write?mixed=1' }, 'مسئلهٔ نوشتنی مخلوط'))));
    if (query.get('mixed') === '1') setTimeout(() => { const b = el.querySelector('.learning-mixed .btn.pri'); if (b) b.scrollIntoView({ block: 'center' }); }, 50);
    el.append(h('div', { class: 'card' },
      h('label', { class: 'fld' }, 'درس', cSel),
      h('div', { class: 'two' }, h('label', { class: 'fld' }, 'از روز', from), h('label', { class: 'fld' }, 'تا روز', to)),
      h('label', { class: 'fld' }, 'منبع', src),
      h('label', { class: 'fld' }, 'تعداد سؤال', cnt),
      h('label', { class: 'fld' }, 'نوع', mode),
      h('label', { class: 'fld' }, 'مدت برای آزمون زمان‌دار (دقیقه)', mins),
      h('button', { class: 'btn pri lg', onclick: async () => {
        const ds = days.filter(d => d >= +from.value && d <= +to.value && (!cSel.value || App.courseOf(d) === cSel.value));
        if (!ds.length) { App.toast('روزی در این بازه نیست'); return; }
        const lo = h('div', { class: 'loading' }, 'در حال آماده‌سازی…'); el.append(lo);
        let qs = []; for (const d of ds) qs = qs.concat(await questionsOf(d));
        if (src.value === 'new') qs = qs.filter(q => !(App.S.att[q.day] && App.S.att[q.day][q.stableId]));
        if (src.value === 'wrong') qs = qs.filter(q => { const r = App.S.att[q.day] && App.S.att[q.day][q.stableId]; return r && ((r.w > 0 && r.s < 2) || (r.u > 0 && (r.us || 0) < 2)); });
        qs.sort(() => Math.random() - 0.5); qs = qs.slice(0, Math.max(1, +cnt.value || 30));
        if (!qs.length) { lo.remove(); App.toast('سؤالی با این شرایط پیدا نشد'); return; }
        runQuiz(el, qs, { mode: mode.value, minutes: +mins.value || 30, title: cSel.value ? 'آزمون درس · ' + App.course(cSel.value).name : 'آزمون ترکیبی', kind: 'combined' });
      } }, 'شروع')));
    // دفتر اشتباهات
    const wl = wrongList();
    const errHead = h('h2', { class: 'gh', id: 'wrong-book' }, 'دفتر اشتباهات تست‌ها'); el.append(errHead);
    if (query.get('errors') === '1') setTimeout(() => errHead.scrollIntoView({ block: 'start' }), 50);
    if (!wl.length) el.append(h('p', { class: 'mut' }, 'اشتباه فعالی نداری. تستی که غلط بزنی تا دو بار پشت‌سرهم درست نزنی در این دفتر می‌ماند.'));
    else {
      el.append(h('button', { class: 'btn', onclick: async () => { const qs = []; for (const w of wl) { const p = await App.getParsed(w.day); const t = p.tests.find(x => x.stableId === w.id); if (t) qs.push(Object.assign({ day: w.day }, t)); } runQuiz(el, qs.sort(() => Math.random() - 0.5), { mode: 'practice', title: 'دفتر اشتباهات', kind: 'errors' }); } }, 'حل همهٔ اشتباه‌ها · ' + fa(wl.length)));
      const byDay = {}; wl.forEach(w => (byDay[w.day] = byDay[w.day] || []).push(w));
      for (const d of Object.keys(byDay).sort((a, b) => a - b)) {
        const m = App.metaOf(+d) || {}, p = await App.getParsed(+d);
        const card = h('div', { class: 'card sm' },
          h('div', { class: 'rowline' }, h('a', { href: '#/day/' + d }, 'روز ' + fa(d) + ' · ' + (m.title || '')), h('span', { class: 'badge bad' }, fa(byDay[d].length) + ' اشتباه')));
        for (const w of byDay[d]) {
          const q = p.tests.find(x => x.stableId === w.id);
          card.append(h('div', { class: 'rowline' }, h('span', null, 'تست ' + fa((q && q.id) || (w.r && w.r.legacyId) || '')),
            q ? h('button', { class: 'btn sm', onclick: async () => App.copyVerdict(await App.makeWrongVerdict(+d, q, null)) }, 'کپی برای محک در چت') : null));
        }
        card.append(h('a', { class: 'btn sm', href: '#/quiz/day/' + d }, 'آزمون این روز'));
        el.append(card);
      }
    }
  };
  function wrongList() {
    const out = [];
    Object.keys(App.S.att).forEach(d => { const A = App.S.att[d]; Object.keys(A).forEach(id => { const r = A[id]; if (/^qv1-/.test(id) && r && ((r.w > 0 && r.s < 2) || (r.u > 0 && (r.us || 0) < 2))) out.push({ day: +d, id, r }); }); });
    return out;
  }
  App.wrongList = wrongList;

  /* ================= جلسهٔ ماندگار آزمون ================= */
  const QS = () => window.QuizSessionPure;
  function persistQuiz(session) {
    if (!session) return;
    QS().touch(session);
    App.S.quizSession = session;
    App.save();
  }
  App.quizResumeCard = function () {
    if (!QS()) return null;
    const s = QS().activeSession(App.S);
    if (!s) return null;
    const answered = s.ans.filter(Boolean).length;
    return h('div', { class: 'card big' },
      h('b', null, 'آزمون نیمه‌کاره داری'),
      h('p', { class: 'mut' }, s.cfg.title + ' · سؤال ' + fa(s.i + 1) + ' از ' + fa(s.items.length) + ' · پاسخ‌داده‌شده ' + fa(answered) +
        (s.cfg.mode === 'exam' ? ' · زمان باقی‌مانده ' + fa(Math.ceil((s.leftSec || 0) / 60)) + ' دقیقه (هنگام خروج متوقف می‌شود)' : '')),
      h('div', { class: 'row' },
        h('a', { class: 'btn pri', href: '#/quiz/session' }, 'ادامهٔ همان آزمون'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => {
          if (answered && !confirm('آزمون نیمه‌کاره رها شود؟ پاسخ‌های تمرین که ثبت شده‌اند در سابقه می‌مانند؛ پاسخ ثبت‌نشدهٔ آزمون زمان‌دار حذف می‌شود.')) return;
          QS().clearSession(App.S); App.save(); App.route(true);
        } }, 'رها کردن')));
  };
  App.view.quizSession = async function (el) {
    const s = QS() && QS().ensureSession(App.S);
    if (!s) { el.append(h('div', { class: 'empty' }, 'آزمون نیمه‌کاره‌ای نیست.', h('a', { href: '#/tests' }, ' بازگشت به آزمون‌ها'))); return; }
    const qs = [];
    for (const item of s.items) {
      const p = await App.getParsed(item.day);
      const t = p.tests.find(x => x.stableId === item.stableId);
      if (!t || !t.ans) {
        el.append(h('div', { class: 'empty' }, 'یکی از سؤال‌های جلسهٔ ذخیره‌شده در محتوای فعلی پیدا نشد؛ جلسه دست‌نخورده ماند تا سابقه‌ای گم نشود.',
          h('button', { class: 'btn bad', type: 'button', onclick: () => { if (confirm('جلسهٔ ذخیره‌شده پاک شود؟')) { QS().clearSession(App.S); App.save(); location.hash = '#/tests'; } } }, 'پاک‌کردن جلسه')));
        return;
      }
      qs.push(Object.assign({ day: item.day }, t));
    }
    runQuiz(el, qs, s.cfg, { session: s });
  };

  /* ================= اجرای آزمون ================= */
  function runQuiz(el, qs, cfg, opts) {
    opts = opts || {};
    cfg = QS().cleanCfg(cfg);
    const exam = cfg.mode === 'exam';
    let session = opts.session ? QS().normalizeSession(opts.session) : null;
    if (!session) {
      const active = QS().activeSession(App.S);
      if (active && !opts.forceNew) {
        if (!confirm('یک آزمون نیمه‌کاره داری (' + active.cfg.title + '). شروع آزمون تازه آن را رها می‌کند. ادامه می‌دهی؟')) {
          const card = App.quizResumeCard(); if (card) el.append(card);
          return;
        }
      }
      session = QS().createSession(qs, cfg);
      if (!session) { App.toast('سؤالی برای شروع نیست'); return; }
      persistQuiz(session);
    }
    let i = session.i; const ans = session.ans; const conf = session.conf;
    const produced = session.produced; const revealed = session.revealed; const locked = session.locked;
    let left = exam ? session.leftSec : 0; let tm = null; let finished = false;
    const persist = () => { session.i = i; if (exam) session.leftSec = Math.max(0, left); persistQuiz(session); };
    const timer = h('span', { class: 'timer' });
    const fmt = s => fa(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
    const onHide = () => { persist(); if (App.flush) App.flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    const cleanup = () => {
      persist(); clearInterval(tm);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
    App.cleanup = cleanup;
    if (exam && session.status === 'active') {
      timer.textContent = fmt(left);
      tm = setInterval(() => { left--; session.leftSec = Math.max(0, left); timer.textContent = fmt(Math.max(0, left)); if (left % 5 === 0) persist(); if (left <= 0) finish(); }, 1000);
    }
    el.innerHTML = '';
    const top = h('div', { class: 'qtop' },
      h('div', { class: 'qtitle' }, h('b', null, cfg.title || 'آزمون'), exam ? timer : null),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { persist(); location.hash = cfg.day ? '#/day/' + cfg.day : '#/tests'; } }, cfg.day ? 'خروج به درس روز ' + fa(cfg.day) : 'خروج و ادامه بعداً'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => {
        if (ans.some(Boolean) && !confirm('همین آزمون از اول شروع شود؟ جلسهٔ نیمه‌کاره پاک می‌شود؛ سابقهٔ پاسخ‌های ثبت‌شده می‌ماند.')) return;
        cleanup(); QS().clearSession(App.S); App.save(); el.innerHTML = ''; runQuiz(el, qs, cfg, { forceNew: true });
      } }, 'شروع دوبارهٔ آزمون'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => { if (!exam || confirm('آزمون همین‌جا تمام شود؟')) finish(); } }, exam ? 'پایان آزمون' : 'پایان و دیدن نتیجه'));
    const bar = h('div', { class: 'progress' }, h('i'));
    const area = h('div');
    el.append(top, bar, area);
    function draw() {
      area.innerHTML = ''; const q = qs[i];
      bar.firstChild.style.width = Math.round((i + 1) / qs.length * 100) + '%';
      const card = h('div', { class: 'card q' });
      const m = App.metaOf(q.day) || {};
      card.append(h('div', { class: 'qn' }, 'سؤال ' + fa(i + 1) + ' از ' + fa(qs.length), cfg.unlabeled && !locked[i] ? h('span', { class: 'mut' }, ' · بدون برچسب درس/مبحث') : h('span', { class: 'mut' }, ' · روز ' + fa(q.day))), h('div', { class: 'front' }, q.q));
      const confBox = h('div', { class: 'seg confidence' });
      [['confident', 'مطمئن'], ['hesitant', 'مردد'], ['guess', 'حدس']].forEach(([id, label]) => {
        confBox.append(h('button', { class: 'segb' + (conf[i] === id ? ' on' : ''), type: 'button', disabled: locked[i] ? true : null, onclick: () => { conf[i] = id; persist(); draw(); } }, label));
      });
      card.append(h('p', { class: 'mut' }, conf[i] ? 'اعتماد مشخص شد؛ درستِ مردد یا حدسی هم وارد مرور می‌شود.' : 'پیش از پاسخ اعتماد را مشخص کن؛ اگر مشخص نکنی، مردد حساب می‌شود و وارد مرور می‌شود.'), confBox);
      const dayOfQ = cfg.day || q.day;
      const ctx = App.contextNav([
        { href: '#/', label: '⌂ خانه' },
        { href: '#/day/' + dayOfQ, label: 'درس روز ' + fa(dayOfQ) },
        { href: '#/quiz/day/' + dayOfQ, label: 'تست ' + fa(i + 1) + ' از ' + fa(qs.length), current: true },
        { href: '#/write?day=' + dayOfQ + '&scope=core', label: 'پرونده‌های روز ' + fa(dayOfQ) },
      ], 'مقصدهای این تست');
      const qnav = () => h('div', { class: 'qnav' },
        h('button', { class: 'btn ghost', type: 'button', disabled: i === 0 ? true : null, onclick: () => { i--; persist(); draw(); scrollTo(0, 0); } }, '→ تست قبلی'),
        i === qs.length - 1
          ? h('button', { class: 'btn pri', type: 'button', onclick: () => { if (!exam && locked[i]) finish(); else if (exam) finish(true); else App.toast('اول پاسخ بده'); } }, 'پایان و دیدن نتیجه')
          : h('button', { class: 'btn pri', type: 'button', onclick: () => { if (!exam && !locked[i]) { App.toast('اول پاسخ بده'); return; } i++; persist(); draw(); scrollTo(0, 0); } }, 'تست بعدی ←'));
      if (!revealed[i]) {
        const ta = h('textarea', { rows: 3, placeholder: 'پاسخ خودت را پیش از دیدن گزینه‌ها بنویس یا با صدای بلند بگو…', oninput: () => { produced[i] = ta.value; persist(); } }, produced[i]);
        card.append(ta, h('button', { class: 'btn pri', type: 'button', onclick: () => { revealed[i] = true; persist(); draw(); } }, 'پاسخم را تولید کردم؛ گزینه‌ها را نشان بده'));
        area.append(ctx, card, h('p', { class: 'mut c' }, 'اول تولید، بعد بازشناسی'), qnav()); return;
      }
      const box = h('div', { class: 'opts' });
      q.opts.forEach((o, k) => {
        const b = h('button', { class: 'opt' + (ans[i] === k + 1 ? ' sel' : ''), onclick: () => choose(k + 1) }, h('b', null, LETTER[k]), h('span', null, o));
        box.append(b);
      });
      card.append(box);
      if (!exam && locked[i]) {
        $$('.opt', box).forEach((b, k) => { b.disabled = true; b.classList.remove('sel'); if (k + 1 === q.ans) b.classList.add('ok'); else if (k + 1 === ans[i]) b.classList.add('no'); });
        card.append(h('div', { class: 'fb ' + (ans[i] === q.ans ? 'ok' : 'no') }, ans[i] === q.ans ? 'درست ✓' : 'نادرست؛ پاسخ درست: ' + LETTER[q.ans - 1]));
        if (q.expl) card.append(h('p', { class: 'expl' }, q.expl));
        card.append(h('div', { class: 'row' },
          h('a', { class: 'btn sm', href: '#/day/' + q.day }, 'درس روز ' + fa(q.day)),
          h('a', { class: 'btn sm', href: '#/write?day=' + q.day + '&scope=core' }, 'پرونده‌های روز ' + fa(q.day)),
          h('a', { class: 'btn sm', href: '#/' }, '⌂ خانه')));
      }
      area.append(ctx, card, qnav());
      if (exam) {
        const pal = h('div', { class: 'pal', role: 'group', 'aria-label': 'پالت شماره سؤال‌ها' }); qs.forEach((_, k) => pal.append(h('button', { class: 'pb' + (ans[k] ? ' dn' : '') + (k === i ? ' cur' : ''), 'aria-label': 'سؤال ' + fa(k + 1) + (ans[k] ? '، پاسخ داده شده' : '، بی‌پاسخ') + (k === i ? '، سؤال جاری' : ''), 'aria-current': k === i ? 'true' : null, onclick: () => { i = k; persist(); draw(); } }, fa(k + 1))));
        area.append(pal);
      }
    }
    async function choose(k) {
      if (locked[i] || finished || session.status !== 'active') return;
      ans[i] = k;
      if (!exam) {
        locked[i] = true;
        recordAttempt(qs[i].day, qs[i], k, conf[i] || 'hesitant', false, cfg.topicId);
        session.recorded[i] = true;
        if (cfg.topicId && App.topicSavePromise) await App.topicSavePromise;
      }
      persist(); draw();
    }
    async function finish(ask) {
      if (finished) return;
      if (ask && exam && session.status === 'active') { const un = ans.filter(a => !a).length; if (un && !confirm(fa(un) + ' سؤال بی‌پاسخ مانده. تمام شود؟')) return; }
      finished = true; clearInterval(tm);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      App.cleanup = null;
      const result = QS().finishSession(session, (item, k) => {
        recordAttempt(qs[k].day, qs[k], ans[k], conf[k] || 'hesitant', false, cfg.topicId);
      });
      session = result.session;
      App.S.quizSession = session; App.save();
      if (cfg.topicId && App.topicSavePromise) await App.topicSavePromise;
      if (App.flush) await App.flush();
      const answered = ans.filter(Boolean).length; const ok = qs.filter((q, k) => ans[k] === q.ans).length;
      const wrong = qs.map((q, k) => ({ q, k })).filter(x => ans[x.k] !== x.q.ans);
      const uncertainRight = qs.filter((q, k) => ans[k] === q.ans && conf[k] !== 'confident').length;
      el.innerHTML = '';
      el.append(h('h1', { class: 'ph' }, 'نتیجه'), h('div', { class: 'card big c' }, h('div', { class: 'stat' }, h('b', null, fa(ok) + ' / ' + fa(qs.length)), h('span', null, fa(qs.length ? Math.round(ok / qs.length * 100) : 0) + '٪ درست')),
        h('p', { class: 'mut' }, 'پاسخ‌داده‌شده ' + fa(answered) + (uncertainRight ? ' · ' + fa(uncertainRight) + ' درستِ مردد/حدسی هم به بازگشت رفت' : '') + (exam ? ' · زمان مصرف‌شده ' + fmt(cfg.minutes * 60 - Math.max(0, left)) : ''))),
        h('div', { class: 'row c' }, wrong.length ? h('button', { class: 'btn pri', onclick: () => { runQuiz(el, wrong.map(x => x.q), { mode: 'practice', title: 'مرور اشتباه‌های همین آزمون', topicId: cfg.topicId, kind: 'retry' }); } }, 'حل دوبارهٔ اشتباه‌ها · ' + fa(wrong.length)) : null,
          cfg.day ? h('a', { class: 'btn', href: '#/day/' + cfg.day }, 'برگشت به درس روز ' + fa(cfg.day)) : null,
          cfg.day ? h('a', { class: 'btn', href: '#/write?day=' + cfg.day + '&scope=core' }, 'پرونده‌های روز ' + fa(cfg.day)) : null,
          h('a', { class: 'btn', href: '#/tests' }, 'همهٔ آزمون‌ها'), h('a', { class: 'btn', href: '#/' }, '⌂ خانه')));
      if (wrong.length) {
        el.append(h('h2', { class: 'gh' }, 'اشتباه‌ها و بی‌پاسخ‌ها'));
        wrong.forEach(({ q, k }) => el.append(h('div', { class: 'card sm' }, h('div', { class: 'front' }, q.q),
          h('p', null, ans[k] ? 'پاسخ تو: ' + LETTER[ans[k] - 1] + ') ' + q.opts[ans[k] - 1] : 'بی‌پاسخ'), h('p', { class: 'okt' }, 'پاسخ درست: ' + LETTER[q.ans - 1] + ') ' + q.opts[q.ans - 1]),
          q.expl ? h('p', { class: 'expl' }, q.expl) : null,
          h('button', { class: 'btn sm', onclick: async () => App.copyVerdict(await App.makeWrongVerdict(q.day, q, ans[k])) }, 'کپی برای محک در چت'),
          h('a', { class: 'mut', href: '#/day/' + q.day }, 'روز ' + fa(q.day)),
          App.errorCausePicker ? App.errorCausePicker({ source: 'quiz', course: App.courseOf(q.day), day: q.day, ref: q.stableId, legacyRef: q.id, title: q.q }) : null)));
      }
    }
    if (session.status === 'finished') finish();
    else draw();
  }
  App.runQuiz = runQuiz;
})();
