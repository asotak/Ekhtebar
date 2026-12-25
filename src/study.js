/* study.js — تمرین نوشتن، آمار، مرور نهایی */
(function () {
  'use strict';
  const { h, $, $$, fa } = App;
  const KIND = { real: 'سؤال واقعی', case: 'پرونده', analytic: 'تمرین تحلیلی' };

  /* ================= تمرین نوشتن ================= */
  function allWritten() {
    const out = [];
    App.idx.forEach(m => (m.written || []).forEach(w => out.push(Object.assign({ day: m.day, dayTitle: m.title }, w))));
    return out;
  }
  const lastGrade = id => { const w = App.S.wr[id]; return w && w.hist && w.hist.length ? w.hist[w.hist.length - 1].g : null; };
  const GL = { full: 'کامل', part: 'ناقص', weak: 'ضعیف' };

  App.view.write = async function (el, params) {
    const q = new URLSearchParams(params.q || ''); const onlyDay = q.get('day') ? +q.get('day') : null; const scope = q.get('scope'); const mixed = q.get('mixed') === '1';
    const sub = params[0];
    if (sub === 'item') { let id=''; try { id = decodeURIComponent(params[1] || ''); } catch (e) { id=''; } return writeItem(el, id, mixed, q); }
    if (sub === 'exam') return App.view.exam(el, ['written']); // مسیر کهنهٔ شبیه‌سازی تایپی، حالا همان جلسهٔ واقعی روی کاغذ
    if (sub) {
      el.append(h('div', { class: 'empty' }, 'این بخش تمرین نوشتن پیدا نشد.',
        h('a', { class: 'btn sm', href: '#/write' }, 'همهٔ تمرین‌های نوشتن'),
        h('a', { class: 'btn sm', href: '#/' }, '⌂ خانه')));
      return;
    }
    if (onlyDay) el.append(App.contextNav([
      { href: '#/', label: '⌂ خانه' },
      { href: '#/day/' + onlyDay, label: 'درس روز ' + fa(onlyDay) },
      { href: '#/quiz/day/' + onlyDay + '?scope=core', label: 'تست‌های روز ' + fa(onlyDay) },
      { href: '#/write?day=' + onlyDay + '&scope=core', label: 'پرونده‌های روز ' + fa(onlyDay), current: true },
    ], 'مقصدهای پرونده‌های روز ' + fa(onlyDay)));
    el.append(h('h1', { class: 'ph' }, onlyDay ? 'پرونده‌های روز ' + fa(onlyDay) : 'تمرین نوشتن'));
    el.append(h('p', { class: 'mut' }, 'تمرین تایپی تک‌سؤالی برای ساختن پاسخ است؛ جلسهٔ واقعی روی کاغذ و داخل کادر در بخش «تمرین آزمون واقعی» برگزار می‌شود. دستورالعمل کانون تعداد سؤال، مدت جلسه و اندازهٔ کادر را مشخص نکرده است.'));
    el.append(h('div', { class: 'card' }, h('b', null, 'جلسهٔ نوشتاری واقعی'), h('p', { class: 'mut' }, 'یک درس در هر جلسه، سؤال واقعی اگر باشد، پاسخ دست‌نویس داخل کادر و فقط مجموعهٔ تمیز کانون؛ پاسخ نمونه پس از پایان جلسه. عددهای پیش‌فرض تمرینی‌اند، نه رسمی.'), h('a', { class: 'btn pri', href: '#/exam/written' }, 'شروع جلسهٔ واقعی')));
    let list = allWritten(); if (onlyDay) list = list.filter(x => x.day === onlyDay);
    const hasReal = list.some(x => x.kind === 'real');
    if (onlyDay && scope && window.LearningPure) {
      const split = window.LearningPure.splitCoreReserve(list, onlyDay, 'written');
      list = scope === 'reserve' ? split.reserve : scope === 'real' ? split.real : scope === 'all' ? list : split.core;
    }
    if (mixed) {
      const byId = new Map(list.map(w => [w.id, w]));
      if (Array.isArray(App._mixedWriteIds) && App._mixedWriteIds.length && App._mixedWriteIds.every(id => byId.has(id))) {
        list = App._mixedWriteIds.map(id => byId.get(id));
      } else {
        const byCourse = {};
        list.forEach(w => { const c = App.courseOf(w.day); (byCourse[c] = byCourse[c] || []).push(w); });
        list = Object.values(byCourse).map(xs => xs[Math.floor(Math.random() * xs.length)]).filter(Boolean).sort(() => Math.random() - 0.5).slice(0, 5);
        App._mixedWriteIds = list.map(w => w.id);
      }
    }
    if (!list.length) {
      el.append(h('div', { class: 'empty' }, 'در این دامنه تمرین نوشتنی پیدا نشد.',
        onlyDay ? h('a', { class: 'btn sm', href: '#/write?day=' + onlyDay }, 'همهٔ پرونده‌های روز ' + fa(onlyDay)) : null,
        h('a', { class: 'btn sm', href: '#/write' }, 'همهٔ تمرین‌ها'),
        onlyDay ? h('a', { class: 'btn sm', href: '#/day/' + onlyDay }, 'درس روز ' + fa(onlyDay)) : null));
      return;
    }
    if (mixed) el.append(h('div', { class: 'row' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { App._mixedWriteIds = null; App.route(true); } }, 'مجموعهٔ مخلوط تازه')));
    el.append(h('h2', { class: 'gh' }, mixed ? 'مسئلهٔ نوشتنی مخلوط · برچسب درس در صورت سؤال نیست' : onlyDay ? 'تمرین‌های روز ' + fa(onlyDay) + (scope === 'core' ? ' · هسته' : scope === 'reserve' ? ' · ذخیره' : scope === 'real' ? ' · سؤال واقعی' : '') : 'همهٔ تمرین‌ها'));
    if (onlyDay) el.append(h('div', { class: 'row' }, h('a', { class: 'btn sm' + (scope === 'core' ? ' pri' : ''), href: '#/write?day=' + onlyDay + '&scope=core' }, 'هسته'), h('a', { class: 'btn sm' + (scope === 'reserve' ? ' pri' : ''), href: '#/write?day=' + onlyDay + '&scope=reserve', onclick: ev => { if (scope !== 'reserve' && !confirm('ذخیره برای چرخهٔ دوم نگه داشته شده است. آگاهانه مصرفش می‌کنی؟')) ev.preventDefault(); } }, 'ذخیرهٔ چرخهٔ دوم'), hasReal ? h('a', { class: 'btn sm' + (scope === 'real' ? ' pri' : ''), href: '#/write?day=' + onlyDay + '&scope=real' }, 'سؤال واقعی') : null, h('a', { class: 'btn sm' + (!scope ? ' pri' : ''), href: '#/write?day=' + onlyDay }, 'همه')));
    if (onlyDay) el.append(h('p', null, h('a', { href: '#/write' }, 'نمایش همهٔ روزها')));
    let cur = null;
    list.forEach((w, idx) => {
      if (!mixed && w.day !== cur) { cur = w.day; el.append(h('h3', { class: 'gh2' }, 'روز ' + fa(w.day) + ' · ' + (w.dayTitle || ''))); }
      const g = lastGrade(w.stableId || w.id);
      el.append(h('a', { class: 'li', href: '#/write/item/' + encodeURIComponent(w.id) + '?' + new URLSearchParams(Object.assign(mixed ? {mixed:'1'} : {}, onlyDay ? {day:String(onlyDay)} : {}, scope ? {scope} : {})).toString() }, h('span', { class: 'kd k-' + w.kind }, KIND[w.kind] || 'تمرین'), h('span', { class: 'lt' }, mixed ? 'مسئلهٔ بدون برچسب ' + fa(idx + 1) : (w.title || '—')), g ? h('span', { class: 'badge g-' + g }, GL[g]) : null));
    });
  };

  async function writeItem(el, id, mixed, q) { q = q || new URLSearchParams(); const listHash = '#/write' + (mixed ? '?mixed=1' : q.get('day') ? '?day=' + encodeURIComponent(q.get('day')) + (q.get('scope') ? '&scope=' + encodeURIComponent(q.get('scope')) : '') : '');
    const stableMatch = /^wv1-(\d{3})-/.exec(id || '');
    const day = stableMatch ? +stableMatch[1] : +id.split(':')[0];
    const p = day ? await App.getParsed(day) : { written: [] };
    const it = p.written.find(x => x.id === id || x.stableId === id);
    if (!it) { el.append(h('div', { class: 'empty' }, 'این تمرین پیدا نشد.', h('a', { class: 'btn sm', href: listHash }, 'فهرست پرونده‌ها'), day ? h('a', { class: 'btn sm', href: '#/day/' + day }, 'درس روز ' + fa(day)) : null, h('a', { class: 'btn sm', href: '#/' }, '⌂ خانه'))); return; }
    const m = App.metaOf(day) || {};
    el.append(h('div', { class: 'rbar' }, h('button', { class: 'backbtn', type: 'button', 'aria-label': 'بازگشت به فهرست پرونده‌ها', onclick: () => App.navBack(listHash) }, '› بازگشت'), h('div', { class: 'rtitle' }, h('span', { class: 'dn' }, mixed ? 'بدون برچسب' : 'روز ' + fa(day)), h('span', { class: 't' }, mixed ? (KIND[it.kind] || 'تمرین') + ' · درس و مبحث پس از پاسخ' : (KIND[it.kind] || 'تمرین') + ' · ' + (it.title || '')))));
    if (!mixed) el.append(App.contextNav([
      { href: '#/', label: '⌂ خانه' },
      { href: '#/day/' + day, label: 'درس روز ' + fa(day) },
      { href: '#/quiz/day/' + day + '?scope=core', label: 'تست‌های روز ' + fa(day) },
      { href: listHash, label: 'فهرست پرونده‌ها', current: true },
    ], 'مقصدهای این پرونده'));
    el.append(h('article', { class: 'md card', html: App.mdToHtml(it.prompt) }));
    const st = App.S.wr[it.stableId] || (App.S.wr[it.stableId] = { draft: '', hist: [], legacyId: id });
    const savedNote = h('span', { class: 'mut' }, st.draft ? 'پیش‌نویس ذخیره‌شده داری' : ''); const ta = h('textarea', { rows: 9, placeholder: 'پاسخت را بنویس (حدود پنج خط)…', oninput: () => { st.draft = ta.value; savedNote.textContent = 'در حال ذخیرهٔ پیش‌نویس…'; App.save(); setTimeout(() => { savedNote.textContent = 'پیش‌نویس ذخیره شد'; }, 250); } }, st.draft || '');
    let tleft = 18 * 60, tm = null; const tEl = h('span', { class: 'timer' }, fa('18:00'));
    const fmt = s => fa(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.abs(s) % 60).padStart(2, '0'));
    const tb = h('button', { class: 'btn sm', onclick: () => { if (tm) { clearInterval(tm); tm = null; tb.textContent = 'ادامهٔ ساعت‌شمار'; } else { tm = setInterval(() => { tleft--; tEl.textContent = (tleft < 0 ? '−' : '') + fmt(tleft); tEl.classList.toggle('late', tleft < 0); }, 1000); tb.textContent = 'توقف'; } } }, 'شروع ساعت‌شمار');
    let gradeTimer = null; App.cleanup = () => { clearInterval(tm); clearTimeout(gradeTimer); };
    el.append(h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('b', null, 'پاسخ تو'), h('span', null, tEl, ' ', tb)), ta, savedNote));
    const ansBox = h('div');
    el.append(ansBox);
    const reveal = h('button', { class: 'btn pri lg', onclick: () => {
      reveal.remove();
      if (it.answer) ansBox.append(h('div', { class: 'card ans' }, h('b', null, 'پاسخ نمونهٔ تحلیلی'), App.realAnswerDisclaimer(), h('article', { class: 'md', html: App.mdToHtml(it.answer) })));
      else ansBox.append(h('div', { class: 'card ans' }, App.realAnswerDisclaimer(), h('p', null, 'پاسخ این مورد در بخش دیگری از همین روز است.'), h('a', { class: 'btn', href: '#/day/' + day + '?j=' + encodeURIComponent(it.answerHead || it.title) }, it.answerHead ? 'رفتن به «' + it.answerHead.slice(0, 40) + '»' : 'باز کردن روز')));
      ansBox.append(h('div', { class: 'card' }, h('b', null, 'خودارزیابی'), h('div', { class: 'row rate' },
        ['weak', 'part', 'full'].map(g => h('button', { class: 'btn ' + (g === 'weak' ? 'bad' : g === 'full' ? 'good' : ''), onclick: () => grade(g) }, GL[g])))));
    } }, 'نمایش پاسخ نمونه');
    el.append(reveal, h('button', { class: 'btn sm', onclick: async () => {
      await App.copyVerdict(await App.makeWrittenVerdict(day, it));
    } }, 'کپی پاسخ برای محک در چت'));
    function grade(g) {
      st.hist.push({ ts: Date.now(), g }); const key = 'w:' + it.stableId;
      if (g === 'full') { if (App.S.rev[key]) App.rateReview(key, 'good'); }
      else if (!App.S.rev[key]) App.addReview(key, { t: 'w', day, ref: it.stableId, legacyRef: id }, App.addDays(App.today(), g === 'weak' ? 1 : 3));
      else { App.S.rev[key].due = App.addDays(App.today(), g === 'weak' ? 1 : 3); }
      App.save(); App.toast(g === 'full' ? 'ثبت شد' : 'به صف مرور اضافه شد'); clearTimeout(gradeTimer); gradeTimer = setTimeout(() => { try { location.replace(listHash); } catch (e) { location.hash = listHash; } }, 600);
    }
  }

  /* ================= آمار ================= */
  App.view.stats = async function (el) {
    el.append(h('h1', { class: 'ph' }, 'آمار و نقاط قوت و ضعف'));
    if (window.LearningPure && App.learningState) {
      const L = App.learningState();
      const weekAgo = Date.now() - 7 * 86400000;
      const sessions = Object.values(L.sessions || {});
      const complete = sessions.filter(x => window.LearningPure.sessionComplete(x)).length;
      const delayedPass = sessions.filter(x => window.LearningPure.delayedPassed(x)).length;
      const delayed = window.LearningPure.delayedAccuracy(L.reviewLog, weekAgo);
      const repeated = window.LearningPure.repeatedErrors((App.S.exam && App.S.exam.errors) || [], weekAgo);
      const formatIds = ['cross-out', 'outside-box', 'uncertain-answer', 'illegible', 'presentation'];
      const formatErrors = ((App.S.exam && App.S.exam.errors) || []).filter(e => e.ts >= weekAgo && formatIds.includes(e.cause)).length;
      const drills = ((App.S.exam && App.S.exam.drills) || []).filter(d => d.ts >= weekAgo);
      const found = drills.filter(d => d.found);
      const writtenByLesson = App.COURSES.filter(c => c.from).map(c => {
        const rows = ((App.S.exam && App.S.exam.sessions) || []).filter(x => x.course === c.id && x.ts >= weekAgo);
        return { name: c.name, score: rows.length ? rows.reduce((sum, x) => sum + x.score, 0) / rows.length : null };
      });
      const weak = writtenByLesson.filter(x => x.score != null && x.score < 10).sort((a, b) => a.score - b.score)[0];
      const wellbeing = Object.entries(L.wellbeing || {}).filter(([d]) => d >= App.addDays(App.today(), -7)).map(([, v]) => v);
      const sleepAvg = wellbeing.length ? wellbeing.reduce((sum, v) => sum + (+v.sleep || 0), 0) / wellbeing.length : null;
      const energyAvg = wellbeing.length ? wellbeing.reduce((sum, v) => sum + (+v.energy || 0), 0) / wellbeing.length : null;
      const overdueReturns = App.dueList ? App.dueList().filter(k => App.S.rev[k].due < App.today()).length : 0;
      const decision = window.LearningPure.dashboardDecision({
        sleepAvg, energyAvg, overdueReturns, delayedPct: delayed.pct, delayedN: delayed.n,
        formatErrors, topErrorCount: repeated[0] ? repeated[0].count : 0, weakLesson: weak && weak.name,
      });
      const causeLabel = id => ((window.ExamPure && window.ExamPure.CAUSES.find(c => c.id === id)) || {}).label || id;
      const todayWell = L.wellbeing[App.today()] || {};
      const sleepIn = h('input', { type: 'number', min: 0, max: 16, step: 0.5, value: todayWell.sleep == null ? '' : todayWell.sleep });
      const energyIn = h('input', { type: 'number', min: 1, max: 5, step: 1, value: todayWell.energy == null ? '' : todayWell.energy });
      el.append(h('div', { class: 'card learning-dashboard' },
        h('div', { class: 'rowline' }, h('b', null, 'داشبورد تصمیم هفتگی'), h('span', { class: 'badge mid' }, 'یک تصمیم، نه عدد نمایشی')),
        h('div', { class: 'tiles' },
          h('div', { class: 'tile' }, h('b', null, fa(complete)), h('span', null, 'جلسهٔ کامل')),
          h('div', { class: 'tile' }, h('b', null, fa(delayedPass)), h('span', null, 'عبور تأخیری')),
          h('div', { class: 'tile' }, h('b', null, delayed.pct == null ? '—' : fa(delayed.pct) + '٪'), h('span', null, 'دقت بازگشت تأخیری · ' + fa(delayed.n) + ' مورد')),
          h('div', { class: 'tile' + (overdueReturns ? ' hot' : '') }, h('b', null, fa(overdueReturns)), h('span', null, 'بازگشت معوق'))),
        h('p', null, h('b', null, 'تصمیم این هفته: '), decision.text),
        h('p', { class: 'mut' }, 'خطای تکراری: ' + (repeated.length ? repeated.slice(0, 3).map(x => causeLabel(x.cause) + ' (' + fa(x.count) + ')').join('، ') : 'داده‌ای نیست') +
          ' · خطای قالبی: ' + fa(formatErrors) +
          ' · یافتن ماده: ' + (drills.length ? fa(found.length) + ' از ' + fa(drills.length) + (found.length ? '، میانگین ' + fa(Math.round(found.reduce((sum, d) => sum + d.elapsedMs, 0) / found.length / 1000)) + ' ثانیه' : '') : 'داده‌ای نیست') +
          ' · نوشتاری زمان‌دار: ' + (writtenByLesson.some(x => x.score != null) ? writtenByLesson.filter(x => x.score != null).map(x => x.name + ' ' + fa(x.score.toFixed(1))).join('، ') : 'داده‌ای نیست')),
        delayed.pct != null && delayed.pct < 60 ? h('p', { class: 'mut' }, 'هشدار عملی: دقت زیر ۶۰٪ یعنی مثال حل‌شده و فاصلهٔ کوتاه‌تر لازم است.') : null,
        delayed.pct != null && delayed.pct > 90 && delayed.n >= 10 ? h('p', { class: 'mut' }, 'دقت بالای ۹۰٪ مداوم یعنی تمرین احتمالاً آسان شده؛ فاصله یا تازگی مسئله را بیشتر کن.') : null,
        h('div', { class: 'two' },
          h('label', { class: 'fld' }, 'خواب دیشب (ساعت، اختیاری)', sleepIn),
          h('label', { class: 'fld' }, 'انرژی امروز ۱ تا ۵ (اختیاری)', energyIn)),
        h('button', { class: 'btn sm', type: 'button', onclick: () => {
          const sleep = sleepIn.value === '' ? null : Math.max(0, Math.min(16, +sleepIn.value || 0));
          const energy = energyIn.value === '' ? null : Math.max(1, Math.min(5, Math.round(+energyIn.value || 1)));
          sleepIn.value = sleep == null ? '' : sleep; energyIn.value = energy == null ? '' : energy;
          L.wellbeing[App.today()] = { sleep, energy, ts: Date.now() };
          App.save(); App.toast('خواب و انرژی ثبت شد'); App.route(true);
        } }, 'ثبت خواب و انرژی برای تنظیم بار')));
    }
    const days = App.days();
    // به تفکیک درس
    const rows = App.COURSES.map(c => {
      const ds = days.filter(d => App.courseOf(d) === c.id); if (!ds.length) return null;
      const rd = ds.filter(d => App.S.read[d]).length; let n = 0, ok = 0;
      ds.forEach(d => { const A = App.S.att[d] || {}; Object.keys(A).forEach(i => { if (/^qv1-/.test(i) && A[i] && A[i].f) { n++; if (A[i].f.c) ok++; } }); });
      return { c, total: ds.length, rd, n, ok };
    }).filter(Boolean);
    const tbl = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['درس', 'روز خوانده‌شده', 'تست پاسخ‌داده', 'درستی بار اول'].map(t => h('th', null, t)))));
    const tb = h('tbody');
    rows.forEach(r => tb.append(h('tr', null, h('td', null, h('span', { class: 'dot', style: 'background:' + r.c.c }), r.c.name), h('td', null, fa(r.rd) + ' از ' + fa(r.total)), h('td', null, fa(r.n)), h('td', null, r.n ? fa(Math.round(r.ok / r.n * 100)) + '٪' : '—'))));
    tbl.append(tb); el.append(h('div', { class: 'card tw' }, tbl));

    // روزهای ضعیف
    const weakDays = days.map(d => { const a = App.accOf(d); return a && a.n >= 3 ? { d, a } : null; }).filter(Boolean).sort((x, y) => x.a.pct - y.a.pct).slice(0, 10);
    el.append(h('h2', { class: 'gh' }, 'ضعیف‌ترین روزها'), weakDays.length ? weakDays.map(w => h('a', { class: 'li', href: '#/day/' + w.d }, h('span', { class: 'lt' }, 'روز ' + fa(w.d) + ' · ' + ((App.metaOf(w.d) || {}).title || '')), h('span', { class: 'badge ' + (w.a.pct < 50 ? 'bad' : w.a.pct < 75 ? 'mid' : 'ok') }, fa(w.a.pct) + '٪ از ' + fa(w.a.n))))
      : h('p', { class: 'mut' }, 'هنوز دست‌کم ۳ تست از هیچ روزی حل نکرده‌ای.'));

    // مواد ضعیف
    const cnt = {};
    Object.keys(App.S.att).forEach(d => { const c = App.courseOf(+d); const A = App.S.att[d]; Object.keys(A).forEach(i => { const r = A[i]; if (/^qv1-/.test(i) && r && r.w > 0) (r.refs || []).forEach(x => { const k = c + '|' + x; cnt[k] = cnt[k] || { c, x, w: 0, days: new Set() }; cnt[k].w += r.w; cnt[k].days.add(+d); }); }); });
    const arts = Object.values(cnt).sort((a, b) => b.w - a.w).slice(0, 12);
    el.append(h('h2', { class: 'gh' }, 'موادی که بیشتر در آن‌ها اشتباه کرده‌ای'));
    el.append(arts.length ? h('div', { class: 'card' }, arts.map(a => h('div', { class: 'rowline' }, h('span', null, 'ماده ' + fa(a.x) + ' · ' + App.course(a.c).name), h('span', { class: 'badge bad' }, fa(a.w) + ' اشتباه'), h('a', { class: 'btn sm', href: '#/search?q=' + encodeURIComponent('ماده ' + a.x) + '&c=' + a.c }, 'جست‌وجو'))))
      : h('p', { class: 'mut' }, 'بعد از حل چند تست، اینجا مواد پراشتباه نشان داده می‌شود. شمارهٔ ماده از متن سؤال و توضیح پاسخ برداشته می‌شود و ممکن است برای بعضی تست‌ها خالی باشد.'));

    // فعالیت ۱۴ روز
    const act = []; for (let i = 13; i >= 0; i--) { const d = App.addDays(App.today(), -i); const raw = App.S.act[d] || {}; act.push({ d, a: { r: +raw.r || 0, q: +raw.q || 0, v: +raw.v || 0 } }); }
    const mx = Math.max(1, ...act.map(x => x.a.q + x.a.v * 1));
    el.append(h('h2', { class: 'gh' }, 'فعالیت ۱۴ روز اخیر'), h('div', { class: 'card' }, h('div', { class: 'bars sm' }, act.map(x => h('div', { class: 'bar' }, h('i', { style: 'height:' + Math.round((x.a.q + x.a.v) / mx * 60) + 'px' }), h('span', null, fa(x.a.q + x.a.v)), h('small', null, fa(App.jal(x.d).slice(-2)))))),
      h('p', { class: 'mut' }, 'تعداد تست و مرور هر روز. روزهای خوانده‌شده در این دو هفته: ' + fa(act.reduce((s, x) => s + x.a.r, 0)))));
  };

  /* ================= مرور نهایی ================= */
  App.view.final = async function (el) {
    el.append(h('h1', { class: 'ph' }, 'مرور نهایی'), h('p', { class: 'mut' }, 'بستهٔ مرور از چیزهایی که هنوز محکم نیستند: اشتباه‌ها، بخش‌های علامت‌خورده، نوشتن‌های ضعیف و مطالب تأییدنشده.'));
    const wl = App.wrongList();
    el.append(h('div', { class: 'card' }, h('b', null, 'اشتباه‌های فعال · ' + fa(wl.length)), h('p', { class: 'mut' }, 'تست‌هایی که غلط زده‌ای و هنوز دو بار پشت‌سرهم درست نزده‌ای.'), wl.length ? h('a', { class: 'btn pri', href: '#/tests?errors=1' }, 'دفتر اشتباهات تست‌ها') : null));
    const marks = []; Object.keys(App.S.marks).forEach(d => App.S.marks[d].forEach(t => marks.push({ d: +d, t })));
    const marksCard = h('div', { class: 'card' }, h('b', null, 'بخش‌های علامت‌خورده · ' + fa(marks.length)),
      marks.slice(0, 40).map(m => h('a', { class: 'li', href: '#/day/' + m.d + '?j=' + encodeURIComponent(m.t) }, h('span', { class: 'lt' }, m.t), h('span', { class: 'mut' }, 'روز ' + fa(m.d)))));
    if (marks.length > 40) {
      const rest = h('details', { class: 'wd' }, h('summary', null, 'نمایش ' + fa(marks.length - 40) + ' نشان دیگر'));
      marks.slice(40).forEach(m => rest.append(h('a', { class: 'li', href: '#/day/' + m.d + '?j=' + encodeURIComponent(m.t) }, h('span', { class: 'lt' }, m.t), h('span', { class: 'mut' }, 'روز ' + fa(m.d)))));
      marksCard.append(rest);
    }
    el.append(marksCard);
    const weakW = allWritten().filter(w => { const g = lastGrade(w.stableId || w.id); return g === 'weak' || g === 'part'; });
    el.append(h('div', { class: 'card' }, h('b', null, 'نوشتن‌های ضعیف یا ناقص · ' + fa(weakW.length)), weakW.map(w => h('a', { class: 'li', href: '#/write/item/' + encodeURIComponent(w.id) }, h('span', { class: 'lt' }, 'روز ' + fa(w.day) + ' · ' + (w.title || '')), h('span', { class: 'badge g-' + lastGrade(w.id) }, GL[lastGrade(w.stableId || w.id)])))));
    // مطالب تأییدنشده
    const box = h('div', { class: 'card' }, h('b', null, 'مطالب تأییدنشده و اجتهادی'), h('p', { class: 'mut' }, 'جمله‌هایی که در فایل‌ها با [اجتهادی] یا [تأییدنشده] علامت خورده‌اند. هر کدام را با متن رسمی تطبیق بده و تیک بزن.'), h('div', { class: 'loading' }, 'در حال آماده‌سازی…'));
    el.append(box);
    const blocks = await App.buildSearch();
    const warn = blocks.filter(b => b.warn && !b.h);
    const byDay = {}; warn.forEach((b, i) => { b.fid = b.day + ':' + b.text.slice(0, 40); (byDay[b.day] = byDay[b.day] || []).push(b); });
    box.lastChild.remove();
    const done = warn.filter(b => App.S.final[b.fid]).length;
    const sum = h('p', { class: 'mut' }, fa(done) + ' از ' + fa(warn.length) + ' بررسی شده');
    box.append(sum);
    Object.keys(byDay).map(Number).sort((a, b) => a - b).forEach(d => {
      const arr = byDay[d]; const left = arr.filter(b => !App.S.final[b.fid]).length;
      const det = h('details', { class: 'wd' }, h('summary', null, 'روز ' + fa(d) + ' · ' + ((App.metaOf(d) || {}).title || '').slice(0, 40), h('span', { class: 'badge ' + (left ? 'mid' : 'ok') }, fa(left) + ' مانده')));
      let drawn = false;
      det.addEventListener('toggle', () => {
        if (!det.open || drawn) return; drawn = true;
        arr.forEach(b => {
          const cb = h('input', { type: 'checkbox', checked: App.S.final[b.fid] ? true : null, onchange: ev => { if (ev.target.checked) App.S.final[b.fid] = 1; else delete App.S.final[b.fid]; App.save(); const dNow = warn.filter(x => App.S.final[x.fid]).length; sum.textContent = fa(dNow) + ' از ' + fa(warn.length) + ' بررسی شده'; const leftNow = arr.filter(x => !App.S.final[x.fid]).length; const badge = det.querySelector('.badge'); if (badge) { badge.textContent = fa(leftNow) + ' مانده'; badge.className = 'badge ' + (leftNow ? 'mid' : 'ok'); } } });
          det.append(h('div', { class: 'wi' }, cb, h('a', { href: '#/day/' + d + '?j=' + encodeURIComponent(b.text.slice(0, 80)) }, b.text.length > 170 ? b.text.slice(0, 170) + '…' : b.text)));
        });
      });
      box.append(det);
    });
  };
})();
