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
    const q = new URLSearchParams(params.q || ''); const onlyDay = q.get('day') ? +q.get('day') : null;
    const sub = params[0];
    if (sub === 'item') return writeItem(el, decodeURIComponent(params[1]));
    if (sub === 'exam') return writeExam(el);
    el.append(h('h1', { class: 'ph' }, 'تمرین نوشتن'));
    el.append(h('p', { class: 'mut' }, 'در آزمون واقعی باید پاسخ پنج‌خطی بنویسی. اینجا بدون نگاه به پاسخ بنویس، بعد پاسخ نمونه را ببین و خودت نمره بده.'));
    el.append(h('div', { class: 'card' }, h('b', null, 'شبیه‌سازی آزمون ۹۰ دقیقه‌ای'), h('p', { class: 'mut' }, 'پنج سؤال تصادفی از پرونده‌ها و سؤال‌های واقعی، با یک ساعت‌شمار.'), h('a', { class: 'btn pri', href: '#/write/exam' }, 'شروع شبیه‌سازی')));
    let list = allWritten(); if (onlyDay) list = list.filter(x => x.day === onlyDay);
    if (!list.length) { el.append(h('div', { class: 'empty' }, 'تمرین نوشتنی پیدا نشد.')); return; }
    el.append(h('h2', { class: 'gh' }, onlyDay ? 'تمرین‌های روز ' + fa(onlyDay) : 'همهٔ تمرین‌ها'));
    if (onlyDay) el.append(h('p', null, h('a', { href: '#/write' }, 'نمایش همهٔ روزها')));
    let cur = null;
    list.forEach(w => {
      if (w.day !== cur) { cur = w.day; el.append(h('h3', { class: 'gh2' }, 'روز ' + fa(w.day) + ' · ' + (w.dayTitle || ''))); }
      const g = lastGrade(w.id);
      el.append(h('a', { class: 'li', href: '#/write/item/' + encodeURIComponent(w.id) }, h('span', { class: 'kd k-' + w.kind }, KIND[w.kind]), h('span', { class: 'lt' }, w.title || '—'), g ? h('span', { class: 'badge g-' + g }, GL[g]) : null));
    });
  };

  async function writeItem(el, id) {
    const day = +id.split(':')[0]; const p = await App.getParsed(day); const it = p.written.find(x => x.id === id);
    if (!it) { el.append(h('div', { class: 'empty' }, 'این تمرین پیدا نشد.', h('a', { href: '#/write' }, ' بازگشت'))); return; }
    const m = App.metaOf(day) || {};
    el.append(h('div', { class: 'rbar' }, h('a', { class: 'icon', href: '#/write', 'aria-label': 'بازگشت' }, '›'), h('div', { class: 'rtitle' }, h('span', { class: 'dn' }, 'روز ' + fa(day)), h('span', { class: 't' }, KIND[it.kind] + ' · ' + (it.title || '')))));
    el.append(h('article', { class: 'md card', html: App.mdToHtml(it.prompt) }));
    const st = App.S.wr[id] || (App.S.wr[id] = { draft: '', hist: [] });
    const ta = h('textarea', { rows: 9, placeholder: 'پاسخت را بنویس (حدود پنج خط)…', oninput: () => { st.draft = ta.value; App.save(); } }, st.draft || '');
    let tleft = 18 * 60, tm = null; const tEl = h('span', { class: 'timer' }, fa('18:00'));
    const fmt = s => fa(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.abs(s) % 60).padStart(2, '0'));
    const tb = h('button', { class: 'btn sm', onclick: () => { if (tm) { clearInterval(tm); tm = null; tb.textContent = 'شروع ساعت‌شمار'; } else { tm = setInterval(() => { tleft--; tEl.textContent = (tleft < 0 ? '−' : '') + fmt(tleft); tEl.classList.toggle('late', tleft < 0); }, 1000); tb.textContent = 'توقف'; } } }, 'شروع ساعت‌شمار');
    App.cleanup = () => clearInterval(tm);
    el.append(h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('b', null, 'پاسخ تو'), h('span', null, tEl, ' ', tb)), ta));
    const ansBox = h('div');
    el.append(ansBox);
    const reveal = h('button', { class: 'btn pri lg', onclick: () => {
      reveal.remove();
      if (it.answer) ansBox.append(h('div', { class: 'card ans' }, h('b', null, 'پاسخ نمونه'), h('article', { class: 'md', html: App.mdToHtml(it.answer) })));
      else ansBox.append(h('div', { class: 'card ans' }, h('p', null, 'پاسخ این مورد در بخش دیگری از همین روز است.'), h('a', { class: 'btn', target: '_blank', href: '#/day/' + day + '?j=' + encodeURIComponent(it.answerHead || it.title) }, it.answerHead ? 'رفتن به «' + it.answerHead.slice(0, 40) + '»' : 'باز کردن روز')));
      ansBox.append(h('div', { class: 'card' }, h('b', null, 'خودارزیابی'), h('div', { class: 'row rate' },
        ['weak', 'part', 'full'].map(g => h('button', { class: 'btn ' + (g === 'weak' ? 'bad' : g === 'full' ? 'good' : ''), onclick: () => grade(g) }, GL[g])))));
    } }, 'نمایش پاسخ نمونه');
    el.append(reveal, h('button', { class: 'btn sm', onclick: async () => {
      await App.copyVerdict(await App.makeWrittenVerdict(day, it));
    } }, 'محک پاسخ من'));
    function grade(g) {
      st.hist.push({ ts: Date.now(), g }); const key = 'w:' + id;
      if (g === 'full') { if (App.S.rev[key]) App.rateReview(key, 'good'); }
      else if (!App.S.rev[key]) App.addReview(key, { t: 'w', day, ref: id }, App.addDays(App.today(), g === 'weak' ? 1 : 3));
      else { App.S.rev[key].due = App.addDays(App.today(), g === 'weak' ? 1 : 3); }
      App.save(); App.toast(g === 'full' ? 'ثبت شد' : 'به صف مرور اضافه شد'); setTimeout(() => { location.hash = '#/write' + (id ? '?day=' + day : ''); }, 600);
    }
  }

  async function writeExam(el) {
    el.append(h('h1', { class: 'ph' }, 'شبیه‌سازی آزمون ۹۰ دقیقه‌ای'));
    const pool0 = allWritten().filter(w => w.a && (w.kind === 'real' || w.kind === 'case'));
    const cs = App.COURSES.filter(c => pool0.some(w => App.courseOf(w.day) === c.id));
    const cSel = h('select', null, h('option', { value: '' }, 'همهٔ دروس'), cs.map(c => h('option', { value: c.id }, c.name)));
    const kSel = h('select', null, h('option', { value: 'real' }, 'فقط سؤال‌های واقعی'), h('option', { value: 'both' }, 'سؤال واقعی و پرونده'));
    el.append(h('div', { class: 'card' }, h('label', { class: 'fld' }, 'درس', cSel), h('label', { class: 'fld' }, 'نوع سؤال', kSel),
      h('p', { class: 'mut' }, 'پنج سؤال تصادفی. فقط مواردی انتخاب می‌شوند که پاسخ نمونه در خود متن دارند تا بتوانی بعد از آزمون مقایسه کنی.'),
      h('button', { class: 'btn pri lg', onclick: async () => {
        let pool = pool0.filter(w => (!cSel.value || App.courseOf(w.day) === cSel.value) && (kSel.value === 'both' || w.kind === 'real'));
        if (pool.length < 1) { App.toast('سؤالی پیدا نشد'); return; }
        pool = pool.sort(() => Math.random() - 0.5).slice(0, 5);
        el.innerHTML = ''; await runExam(el, pool);
      } }, 'شروع')));
  }

  async function runExam(el, pool) {
    let left = 90 * 60, tm = null, over = false;
    const timer = h('span', { class: 'timer' });
    const fmt = s => fa(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
    timer.textContent = fmt(left);
    tm = setInterval(() => { left--; timer.textContent = fmt(Math.max(0, left)); if (left <= 0) end(); }, 1000);
    App.cleanup = () => clearInterval(tm);
    const items = []; for (const w of pool) { const p = await App.getParsed(w.day); const it = p.written.find(x => x.id === w.id); if (it) items.push(it); }
    el.append(h('div', { class: 'qtop' }, h('b', null, 'آزمون ۹۰ دقیقه‌ای'), timer, h('button', { class: 'btn sm', onclick: () => { if (confirm('آزمون تمام شود و پاسخ‌ها نمایش داده شود؟')) end(); } }, 'پایان')));
    const box = h('div'); el.append(box);
    const tas = [];
    items.forEach((it, k) => {
      const ta = h('textarea', { rows: 7, placeholder: 'پاسخ ' + fa(k + 1) + '…' }); tas.push(ta);
      box.append(h('div', { class: 'card' }, h('div', { class: 'qn' }, 'سؤال ' + fa(k + 1) + ' از ' + fa(items.length) + ' · ' + KIND[it.kind]), h('article', { class: 'md', html: App.mdToHtml(it.prompt) }), ta, h('div', { class: 'ansslot' })));
    });
    function end() {
      if (over) return; over = true; clearInterval(tm); App.cleanup = null; timer.textContent = 'پایان';
      $$('.ansslot', box).forEach((slot, k) => {
        const it = items[k]; tas[k].readOnly = true;
        slot.append(h('div', { class: 'ans' }, h('b', null, 'پاسخ نمونه'), h('article', { class: 'md', html: App.mdToHtml(it.answer) }),
          h('div', { class: 'row rate' }, ['weak', 'part', 'full'].map(g => h('button', { class: 'btn ' + (g === 'weak' ? 'bad' : g === 'full' ? 'good' : ''), onclick: ev => {
            const st = App.S.wr[it.id] || (App.S.wr[it.id] = { draft: '', hist: [] }); st.hist.push({ ts: Date.now(), g });
            if (g !== 'full') App.addReview('w:' + it.id, { t: 'w', day: it.day, ref: it.id }, App.addDays(App.today(), g === 'weak' ? 1 : 3));
            App.save(); $$('.btn', ev.currentTarget.parentNode).forEach(b => b.disabled = true); App.toast('ثبت شد');
          } }, GL[g])))));
      });
      box.append(h('div', { class: 'row c' }, h('a', { class: 'btn pri', href: '#/write' }, 'پایان')));
      scrollTo(0, 0);
    }
  }

  /* ================= آمار ================= */
  App.view.stats = async function (el) {
    el.append(h('h1', { class: 'ph' }, 'آمار و نقاط قوت و ضعف'));
    const days = App.days();
    // به تفکیک درس
    const rows = App.COURSES.map(c => {
      const ds = days.filter(d => App.courseOf(d) === c.id); if (!ds.length) return null;
      const rd = ds.filter(d => App.S.read[d]).length; let n = 0, ok = 0;
      ds.forEach(d => { const A = App.S.att[d] || {}; Object.keys(A).forEach(i => { n++; if (A[i].f.c) ok++; }); });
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
    Object.keys(App.S.att).forEach(d => { const c = App.courseOf(+d); const A = App.S.att[d]; Object.keys(A).forEach(i => { const r = A[i]; if (r.w > 0) (r.refs || []).forEach(x => { const k = c + '|' + x; cnt[k] = cnt[k] || { c, x, w: 0, days: new Set() }; cnt[k].w += r.w; cnt[k].days.add(+d); }); }); });
    const arts = Object.values(cnt).sort((a, b) => b.w - a.w).slice(0, 12);
    el.append(h('h2', { class: 'gh' }, 'موادی که بیشتر در آن‌ها اشتباه کرده‌ای'));
    el.append(arts.length ? h('div', { class: 'card' }, arts.map(a => h('div', { class: 'rowline' }, h('span', null, 'ماده ' + fa(a.x) + ' · ' + App.course(a.c).name), h('span', { class: 'badge bad' }, fa(a.w) + ' اشتباه'), h('a', { class: 'btn sm', href: '#/search?q=' + encodeURIComponent('ماده ' + a.x) + '&c=' + a.c }, 'جست‌وجو'))))
      : h('p', { class: 'mut' }, 'بعد از حل چند تست، اینجا مواد پراشتباه نشان داده می‌شود. شمارهٔ ماده از متن سؤال و توضیح پاسخ برداشته می‌شود و ممکن است برای بعضی تست‌ها خالی باشد.'));

    // فعالیت ۱۴ روز
    const act = []; for (let i = 13; i >= 0; i--) { const d = App.addDays(App.today(), -i); act.push({ d, a: App.S.act[d] || { r: 0, q: 0, v: 0 } }); }
    const mx = Math.max(1, ...act.map(x => x.a.q + x.a.v * 1));
    el.append(h('h2', { class: 'gh' }, 'فعالیت ۱۴ روز اخیر'), h('div', { class: 'card' }, h('div', { class: 'bars sm' }, act.map(x => h('div', { class: 'bar' }, h('i', { style: 'height:' + Math.round((x.a.q + x.a.v) / mx * 60) + 'px' }), h('span', null, fa(x.a.q + x.a.v)), h('small', null, fa(App.jal(x.d).slice(-2)))))),
      h('p', { class: 'mut' }, 'تعداد تست و مرور هر روز. روزهای خوانده‌شده در این دو هفته: ' + fa(act.reduce((s, x) => s + x.a.r, 0)))));
  };

  /* ================= مرور نهایی ================= */
  App.view.final = async function (el) {
    el.append(h('h1', { class: 'ph' }, 'مرور نهایی'), h('p', { class: 'mut' }, 'بستهٔ مرور از چیزهایی که هنوز محکم نیستند: اشتباه‌ها، بخش‌های علامت‌خورده، نوشتن‌های ضعیف و مطالب تأییدنشده.'));
    const wl = App.wrongList();
    el.append(h('div', { class: 'card' }, h('b', null, 'اشتباه‌های فعال · ' + fa(wl.length)), h('p', { class: 'mut' }, 'تست‌هایی که غلط زده‌ای و هنوز دو بار پشت‌سرهم درست نزده‌ای.'), wl.length ? h('a', { class: 'btn pri', href: '#/tests' }, 'دفتر اشتباهات') : null));
    const marks = []; Object.keys(App.S.marks).forEach(d => App.S.marks[d].forEach(t => marks.push({ d: +d, t })));
    el.append(h('div', { class: 'card' }, h('b', null, 'بخش‌های علامت‌خورده · ' + fa(marks.length)), marks.slice(0, 40).map(m => h('a', { class: 'li', href: '#/day/' + m.d + '?j=' + encodeURIComponent(m.t) }, h('span', { class: 'lt' }, m.t), h('span', { class: 'mut' }, 'روز ' + fa(m.d)))), marks.length > 40 ? h('p', { class: 'mut' }, 'و ' + fa(marks.length - 40) + ' مورد دیگر') : null));
    const weakW = allWritten().filter(w => { const g = lastGrade(w.id); return g === 'weak' || g === 'part'; });
    el.append(h('div', { class: 'card' }, h('b', null, 'نوشتن‌های ضعیف یا ناقص · ' + fa(weakW.length)), weakW.map(w => h('a', { class: 'li', href: '#/write/item/' + encodeURIComponent(w.id) }, h('span', { class: 'lt' }, 'روز ' + fa(w.day) + ' · ' + (w.title || '')), h('span', { class: 'badge g-' + lastGrade(w.id) }, GL[lastGrade(w.id)])))));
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
          const cb = h('input', { type: 'checkbox', checked: App.S.final[b.fid] ? true : null, onchange: ev => { if (ev.target.checked) App.S.final[b.fid] = 1; else delete App.S.final[b.fid]; App.save(); } });
          det.append(h('div', { class: 'wi' }, cb, h('a', { href: '#/day/' + d + '?j=' + encodeURIComponent(b.text.slice(0, 80)) }, b.text.length > 170 ? b.text.slice(0, 170) + '…' : b.text)));
        });
      });
      box.append(det);
    });
  };
})();
