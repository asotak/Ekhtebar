/* reader.js — نمایش درس، فهرست مطالب، هایلایت و یادداشت */
(function () {
  'use strict';
  const { h, $, $$, fa } = App;

  function sanitize(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script,iframe,object,embed,link,style,form,svg,math,video,audio,source,track,base,meta,title,textarea,button,input,select,frame,frameset').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(n => {
      Array.from(n.attributes).forEach(a => {
        const name = a.name.toLowerCase();
        if (/^on/.test(name) || name === 'style' || name === 'id' || name === 'name' || name === 'formaction' || name === 'xlink:href') { n.removeAttribute(a.name); return; }
        if (/^(href|src)$/.test(name)) {
          const v = String(a.value).trim();
          if (!/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(v) && /^[a-z][a-z0-9+.-]*:/i.test(v)) n.removeAttribute(a.name);
        }
      });
    });
    t.content.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
    t.content.querySelectorAll('img').forEach(im => { im.setAttribute('referrerpolicy', 'no-referrer'); im.setAttribute('loading', 'lazy'); });
    return t.innerHTML;
  }
  App.mdToHtml = md => sanitize(window.marked.parse(md, { gfm: true, breaks: false }));

  /* ---------- برچسب‌های اطمینان ---------- */
  const TAG = /\[(اجتهادی|تأییدنشده|تأییدشده|نص)([^\]]*)\]/g;
  function decorateTags(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.nodeValue.includes('[') && !n.parentNode.closest('code,pre,button,.hact')) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(n => {
      const s = n.nodeValue; TAG.lastIndex = 0;
      if (!TAG.test(s)) return;
      TAG.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = TAG.exec(s))) {
        if (m.index > last) frag.append(s.slice(last, m.index));
        const warn = m[1] === 'اجتهادی' || m[1] === 'تأییدنشده';
        frag.append(h('span', { class: 'tg ' + (warn ? 'warn' : 'ok'), title: warn ? 'تأییدنشده یا اجتهادی؛ در مرور نهایی دوباره بررسی شود' : 'تأییدشده از متن منبع' }, m[0]));
        last = m.index + m[0].length;
      }
      if (last < s.length) frag.append(s.slice(last));
      n.replaceWith(frag);
    });
  }

  /* ---------- هایلایت ---------- */
  function wrapQuote(root, quote, ann) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentNode.closest('mark.hl,.hact,button,script') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes = []; let full = ''; const starts = [];
    while (tw.nextNode()) { nodes.push(tw.currentNode); starts.push(full.length); full += tw.currentNode.nodeValue; }
    let idx = full.indexOf(quote);
    if (idx < 0) { const q2 = quote.replace(/\s+/g, ' '); idx = full.replace(/\s+/g, ' ').indexOf(q2); if (idx < 0) return false; quote = q2; if (full.replace(/\s+/g, ' ') !== full) return false; }
    const end = idx + quote.length;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const ns = starts[i], ne = ns + nodes[i].nodeValue.length;
      if (ne <= idx || ns >= end) continue;
      const r = document.createRange();
      r.setStart(nodes[i], Math.max(idx, ns) - ns); r.setEnd(nodes[i], Math.min(end, ne) - ns);
      const mk = h('mark', { class: 'hl' + (ann.hl === false ? ' nt' : '') + (ann.note ? ' hasnote' : ''), dataset: { ann: ann.id }, tabindex: '0', role: 'button', 'aria-label': (ann.note ? 'هایلایت دارای یادداشت' : 'هایلایت') + '؛ باز کردن یادداشت' });
      try { r.surroundContents(mk); } catch (e) { return false; }
    }
    return true;
  }
  function applyAnnotations(body, day) {
    const list = App.S.ann.filter(a => a.day === day);
    const els = $$('p,li,td,th,h1,h2,h3,h4,blockquote', body);
    list.forEach(a => {
      const el = els.find(e => e.textContent.includes(a.quote)) || els.find(e => e.textContent.replace(/\s+/g, ' ').includes(a.quote.replace(/\s+/g, ' ')));
      a._ok = el ? wrapQuote(el, a.quote, a) : false;
    });
  }

  /* ---------- برگهٔ پایین (sheet) ---------- */
  let sheetScrollY = null; let sheetOpener = null;
  App.sheet = function (title, content, onClose) {
    const hadSheet = !!$('#sheet');
    App._overlayRouteClear = true; closeSheet(); App._overlayRouteClear = false;
    sheetScrollY = window.scrollY;
    sheetOpener = document.activeElement;
    document.body.classList.add('sheet-open');
    const wrap = h('div', { class: 'sheet-wrap', id: 'sheet' },
      h('div', { class: 'sheet-bg', onclick: closeSheet }),
      h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('div', { class: 'sheet-h' }, h('b', null, title), h('button', { class: 'x', onclick: closeSheet, 'aria-label': 'بستن' }, '×')),
        h('div', { class: 'sheet-b' }, content)));
    document.body.append(wrap); wrap._close = onClose;
    wrap.addEventListener('keydown', ev => {
      if (ev.key !== 'Tab') return;
      const f = Array.from(wrap.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(e => !e.disabled && e.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
    const closeBtn = wrap.querySelector('.sheet-h .x'); if (closeBtn) closeBtn.focus();
    if (App.overlayOpened) { if (hadSheet) App._overlays.push(closeSheet); else App.overlayOpened(closeSheet); }
    return wrap;
  };
  function closeSheet(fromPop) {
    const s = $('#sheet');
    if (!s) return;
    if (App.overlayClosed) App.overlayClosed(closeSheet, fromPop === true);
    if (s._close) s._close();
    s.remove();
    document.body.classList.remove('sheet-open');
    if (sheetOpener && sheetOpener.isConnected && !App._overlayRouteClear) sheetOpener.focus();
    sheetOpener = null;
    if (sheetScrollY != null && window.scrollY !== sheetScrollY) window.scrollTo(0, sheetScrollY);
    sheetScrollY = null;
  }
  App.closeSheet = closeSheet;
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && (!App._overlays || App._overlays[App._overlays.length - 1] === closeSheet)) closeSheet(); });

  function editNote(ann, body, day, afterSave) {
    const ta = h('textarea', { rows: 5, placeholder: 'یادداشت…' }, ann.note || '');
    const sh = App.sheet(ann.hl === false ? 'یادداشت' : 'هایلایت / یادداشت', h('div', null,
      h('blockquote', { class: 'q' }, ann.quote.length > 160 ? ann.quote.slice(0, 160) + '…' : ann.quote),
      ta,
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', onclick: () => { ann.note = ta.value.trim(); if (!ann.note && ann.hl === false) { delAnn(ann.id); } App.save(); closeSheet(); afterSave && afterSave(); } }, 'ذخیره'),
        h('button', { class: 'btn', onclick: () => { delAnn(ann.id); closeSheet(); afterSave && afterSave(); } }, 'حذف'))),
      () => { if (!ta.value.trim() && ann.hl === false && !ann.note) delAnn(ann.id); });
    setTimeout(() => ta.focus(), 80);
  }
  function delAnn(id) { App.S.ann = App.S.ann.filter(a => a.id !== id); App.save(); }
  App.delAnn = delAnn;
  App.applyTopicAnnotations = function (body, day) { decorateTags(body); applyAnnotations(body, day); };
  App.addTopicAnnotation = function (body, day, withNote, afterSave) {
    const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return false;
    const range = s.getRangeAt(0);
    if (!body.contains(range.commonAncestorContainer)) return false;
    const quote = s.toString().trim();
    if (quote.length < 2 || quote.length > 400 || /\n/.test(quote)) return false;
    const ann = { id: App.uid(), day, quote, note: '', hl: !withNote, ts: Date.now() };
    const target = $('p,li,td,th,h1,h2,h3,h4,blockquote', body).find(e => e.textContent.includes(quote));
    if (!target || !wrapQuote(target, quote, ann)) return false;
    App.S.ann.push(ann); App.save(); s.removeAllRanges();
    if (withNote) editNote(ann, body, day, afterSave);
    return true;
  };

  /* ---------- نمای روز ---------- */
  App.view.day = async function (el, params) {
    const routeVersion = App.routeVersion || 0;
    const day = +params[0]; const q = new URLSearchParams(params.q || '');
    const meta = App.metaOf(day);
    if (!meta) { el.append(h('div', { class: 'empty' }, 'این روز پیدا نشد.', h('a', { href: '#/lib' }, ' بازگشت به کتابخانه'))); return; }
    el.append(h('div', { class: 'loading' }, 'در حال بارگذاری…'));
    const md = await App.getMd(day); const parsed = await App.getParsed(day);
    // اگر کاربر در زمان بارگذاری مسیر را عوض کرده، این پاسخ قدیمی نباید DOM مسیر تازه را لمس کند.
    if (routeVersion !== (App.routeVersion || 0) || !el.isConnected) return;
    el.innerHTML = '';
    const studyDay = App.S.study[day] || (App.S.study[day] = { sessions: [] });
    if (!Array.isArray(studyDay.sessions)) studyDay.sessions = [];
    // رفتن/برگشتن با ارجاع، نگاه‌کردن به مبحث دیگر است؛ جلسهٔ مطالعه یا تیک تازه نمی‌سازد.
    const refMode = !!(q.get('ref') || q.get('refreturn'));
    const studySession = refMode ? null
      : { id: App.uid(), startedAt: Date.now(), endedAt: null, durationMs: 0, lastHeading: '' };
    if (studySession) studyDay.sessions.push(studySession);
    let studyActiveAt = document.hidden ? 0 : Date.now();
    let studyClosed = false;
    App.save();
    const course = App.course(App.courseOf(day));
    const isRead = () => !!App.S.read[day];
    const readBtn = h('button', { class: 'btn pri sm', onclick: toggleRead }, '');
    const upd = () => { readBtn.textContent = isRead() ? '✓ خوانده شد' : 'علامت «خوانده شد»'; readBtn.classList.toggle('done', isRead()); };
    function toggleRead() {
      if (isRead()) { delete App.S.read[day]; }
      else {
        App.S.read[day] = Date.now(); App.bump('r');
        if (App.S.settings.autoCards && App.addDayCards) { const n = App.addDayCards(day, parsed); if (n) App.toast(fa(n) + ' مورد منتخب به صف بازگشت اضافه شد؛ بقیه صف را منفجر نمی‌کند'); }
      }
      App.save(); upd();
    }
    upd();
    const tocBtn = h('button', { class: 'icon rbar-btn', type: 'button', 'aria-label': 'فهرست مطالب همین روز', onclick: () => toggleToc() }, '☰ فهرست');
    const menuBtn = h('button', { class: 'icon rbar-btn', type: 'button', 'aria-label': 'ابزارهای همین روز', onclick: openMenu }, '⋯ ابزارها');
    const bar = h('div', { class: 'rbar' },
      h('button', { class: 'backbtn', type: 'button', 'aria-label': 'بازگشت به صفحهٔ قبلی', onclick: () => App.navBack('#/lib/' + course.id) }, '› بازگشت'),
      h('div', { class: 'rtitle' }, h('span', { class: 'dn', style: 'background:' + course.c }, 'روز ' + fa(day)), h('span', { class: 't' }, (meta.title || '') + (meta.imported ? ' · نسخهٔ واردشده' : ''))),
      tocBtn, menuBtn);
    const activeQuiz = App.S.quizSession && App.S.quizSession.status === 'active' ? App.S.quizSession : null;
    const dayNav = App.contextNav([
      { href: '#/', label: '⌂ خانه' },
      { href: '#/day/' + day, label: 'درس روز ' + fa(day), current: true },
      parsed.counts.tests ? { href: activeQuiz ? '#/quiz/session' : '#/quiz/day/' + day + '?scope=core', label: activeQuiz ? 'ادامهٔ تست نیمه‌کاره' : 'تست‌های روز ' + fa(day) } : null,
      parsed.written.length ? { href: '#/write?day=' + day + '&scope=core', label: 'پرونده‌های روز ' + fa(day) } : null,
    ], 'مقصدهای روز ' + fa(day));
    const prog = h('div', { class: 'rprog' }, h('i'));
    const body = h('article', { class: 'md' });
    body.innerHTML = App.mdToHtml(md);

    // سرتیترها: شناسه و دکمه‌ها
    const heads = $$('h1,h2,h3,h4', body);
    heads.forEach((hd, i) => {
      hd.id = 'h' + i;
      if (hd.tagName === 'H1') return;
      const txt = hd.textContent.trim();
      const starred = (App.S.marks[day] || []).includes(txt);
      const act = h('span', { class: 'hact' },
        h('button', { class: 'ha' + (starred ? ' on' : ''), type: 'button', title: starred ? 'برداشتن نشان مرور' : 'افزودن به مرور', 'aria-label': starred ? 'برداشتن نشان مرور این بخش' : 'افزودن این بخش به مرور', 'aria-pressed': starred ? 'true' : 'false', dataset: { a: 'star' } }, starred ? '★' : '☆'),
        h('button', { class: 'ha', type: 'button', title: 'یادداشت', 'aria-label': 'یادداشت برای این بخش', dataset: { a: 'note' } }, '✎'));
      hd.append(act);
    });
    $$('table', body).forEach(t => { const w = h('div', { class: 'tw', tabindex: '0', role: 'region', 'aria-label': 'جدول؛ برای دیدن بقیه به طرفین بکش' }); t.replaceWith(w); w.append(t); });
    decorateTags(body);
    applyAnnotations(body, day);

    body.addEventListener('click', ev => {
      const b = ev.target.closest('button.ha');
      if (b) {
        const hd = b.closest('h1,h2,h3,h4'); const txt = hd.firstChild ? hd.textContent.replace(/[☆★✎]/g, '').trim() : '';
        if (b.dataset.a === 'star') {
          const arr = App.S.marks[day] || (App.S.marks[day] = []); const key = 's:' + day + ':' + txt;
          const i = arr.indexOf(txt);
          if (i >= 0) { if (!confirm('نشان و سابقهٔ مرور این بخش حذف شود؟')) return; arr.splice(i, 1); delete App.S.rev[key]; b.classList.remove('on'); b.textContent = '☆'; b.setAttribute('aria-pressed', 'false'); }
          else { arr.push(txt); App.S.rev[key] = { t: 's', day, ref: txt, due: App.today(), step: -1, lapses: 0 }; b.classList.add('on'); b.textContent = '★'; b.setAttribute('aria-pressed', 'true'); App.toast('به صف مرور اضافه شد'); }
          App.save();
        } else {
          const ann = { id: App.uid(), day, quote: txt, note: '', hl: false, ts: Date.now() };
          App.S.ann.push(ann);
          editNote(ann, body, day, () => App.view.day.refresh && App.view.day.refresh());
        }
        return;
      }
      const mk = ev.target.closest('mark.hl');
      if (mk) { const a = App.S.ann.find(x => x.id === mk.dataset.ann); if (a) editNote(a, body, day, () => App.view.day.refresh && App.view.day.refresh()); }
    });
    body.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const mk = ev.target.closest && ev.target.closest('mark.hl');
      if (!mk) return;
      ev.preventDefault();
      const a = App.S.ann.find(x => x.id === mk.dataset.ann);
      if (a) editNote(a, body, day, () => App.view.day.refresh && App.view.day.refresh());
    });

    // هشدار پاسخ تحلیلی و بخش‌بندی نمایشی روز ۱۳۳ (واحد و برنامه‌ریز دست نمی‌خورد)
    const notices = h('div');
    let revealAll = null; // روز ۱۳۳: برگرداندن همهٔ بخش‌ها پیش از رفتن به هدف پنهان
    const isHidden = e => { for (let x = e; x && x !== body; x = x.parentElement) if (x.style && x.style.display === 'none') return true; return false; };
    if (parsed.written.some(w => w.kind === 'real') || /سؤال.?های واقعی|سوال.?های واقعی|سؤالات واقعی|سوالات واقعی/.test(md)) {
      notices.append(h('div', { class: 'card sm exam-note' }, h('b', null, 'سؤال‌های واقعی این روز'), App.realAnswerDisclaimer ? App.realAnswerDisclaimer() : h('p', { class: 'exam-disclaimer' }, 'پاسخ نمونهٔ تحلیلی است؛ کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست.')));
    }
    if (day === 133 && window.ExamPure) {
      const parts = window.ExamPure.day133Parts(parsed.headings);
      if (!parts.length) {
        notices.append(h('div', { class: 'card sm exam-note' }, h('b', null, 'روز ۱۳۳ روز بلندی است'),
          h('p', { class: 'mut' }, 'سرتیترهای نشانهٔ بخش‌بندی در متن فعلی پیدا نشد؛ روز را با فهرست مطالب در چند نوبت بخوان. این روز همچنان یک واحد از ۱۷۸ واحد برنامه است.')));
      } else {
        const row = h('div', { class: 'row' });
        const cleanHead = e => window.Parser.norm(e.textContent.replace(/[☆★✎]/g, '').trim());
        const findHead = t => t ? heads.find(x => cleanHead(x) === window.Parser.norm(t)) : null;
        function showPart(part, btn, noScroll) {
          const from = part && findHead(part.fromText), to = part && findHead(part.toText);
          if (part && ((part.fromText && !from) || (part.toText && !to))) { App.toast('سرتیتر این بخش در متن فعلی پیدا نشد؛ همهٔ روز نمایش داده شد'); part = null; }
          let on = !part || !from;
          Array.from(body.children).forEach(ch => {
            if (part && ch === from) on = true;
            if (part && ch === to) on = false;
            ch.style.display = ch.tagName === 'H1' || on ? '' : 'none';
          });
          // اگر سرتیتر بخش پیدا نشد و همهٔ روز برگشت، دکمهٔ فعال هم «همهٔ روز» است، نه همان بخش.
          const activeBtn = part ? btn : allBtn;
          $$('.btn', row).forEach(b => b.classList.toggle('pri', b === activeBtn));
          if (!noScroll) notices.scrollIntoView({ block: 'start' });
        }
        const allBtn = h('button', { class: 'btn sm pri', type: 'button', onclick: () => showPart(null, allBtn) }, 'همهٔ روز');
        row.append(allBtn);
        revealAll = () => showPart(null, allBtn, true);
        parts.forEach(part => {
          const b = h('button', { class: 'btn sm', type: 'button', title: part.title, onclick: () => showPart(part, b) }, 'بخش ' + fa(part.n));
          row.append(b);
        });
        notices.append(h('div', { class: 'card sm exam-note' }, h('b', null, 'روز ۱۳۳ در چهار بخش مطالعه و بخش تمرین'),
          h('p', { class: 'mut' }, 'فقط نمایش بخش‌بندی شده است؛ متن، شمارهٔ روز، ۱۷۸ واحد و برنامهٔ سه‌دوره‌ای هیچ تغییری نکرده‌اند و این روز همچنان یک واحد است.'),
          h('ol', { class: 'exam-parts' }, parts.map(part => h('li', null, part.title))), row));
      }
    }

    // فهرست مطالب
    const tocList = h('div', { class: 'toc-list' });
    heads.filter(x => x.tagName !== 'H1').forEach(hd => {
      const lvl = +hd.tagName[1];
      if (lvl > 3) return;
      const t = hd.textContent.replace(/[☆★✎]/g, '').trim();
      tocList.append(h('a', { class: 'toc-i l' + lvl, href: '#', onclick: ev => { ev.preventDefault(); closeToc(); if (revealAll && isHidden(hd)) revealAll(); hd.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, t));
    });
    const toc = h('aside', { class: 'toc', id: 'toc' }, h('div', { class: 'toc-h' }, h('b', null, 'فهرست مطالب'), h('button', { class: 'x', type: 'button', 'aria-label': 'بستن فهرست مطالب', onclick: closeToc }, '×')), tocList);
    const tocBg = h('div', { class: 'toc-bg', onclick: closeToc });
    function toggleToc() {
      if (toc.classList.contains('on')) { closeToc(); return; }
      toc.classList.add('on'); tocBg.classList.add('on');
      document.body.classList.add('toc-open');
      if (App.overlayOpened) App.overlayOpened(closeToc);
    }
    function closeToc(fromPop) {
      if (!toc.classList.contains('on')) return;
      if (App.overlayClosed) App.overlayClosed(closeToc, fromPop === true);
      toc.classList.remove('on'); tocBg.classList.remove('on');
      document.body.classList.remove('toc-open');
    }
    const onTocKey = ev => { if (ev.key === 'Escape' && (!App._overlays || App._overlays[App._overlays.length - 1] === closeToc)) closeToc(); };
    addEventListener('keydown', onTocKey);

    // پایین صفحه
    const prev = App.days().filter(d => d < day).pop(), next = App.days().find(d => d > day);
    const nt = parsed.counts.tests;
    const foot = h('div', { class: 'rfoot' },
      h('div', { class: 'row c' }, readBtn,
        nt ? h('a', { class: 'btn', href: '#/quiz/day/' + day + '?scope=core&cycle=' + (q.get('cycle') || 1) }, 'تست‌های هسته · ' + fa(window.LearningPure ? window.LearningPure.coreCount(day, nt, 'test') : nt) + ' از ' + fa(nt)) : null,
        parsed.written.some(w => w.kind !== 'real') ? h('a', { class: 'btn', href: '#/write?day=' + day + '&scope=core' }, 'پروندهٔ هسته · ۱ از ' + fa(parsed.written.filter(w => w.kind !== 'real').length)) : null,
        parsed.written.some(w => w.kind === 'real') ? h('a', { class: 'btn', href: '#/write?day=' + day + '&scope=real' }, 'سؤال واقعی · ' + fa(parsed.written.filter(w => w.kind === 'real').length)) : null),
      h('div', { class: 'row sb' },
        prev ? h('a', { class: 'btn ghost', href: '#/day/' + prev + '?top=1' }, '→ روز ' + fa(prev) + ' · ' + App.course(App.courseOf(prev)).name) : h('span'),
        next ? h('a', { class: 'btn ghost', href: '#/day/' + next + '?top=1' }, 'روز ' + fa(next) + ' · ' + App.course(App.courseOf(next)).name + ' ←') : h('span')));

    function openMenu() {
      const it = (txt, fn) => h('button', { class: 'menu-i', type: 'button', onclick: () => { closeSheet(); fn(); } }, txt);
      const fsNow = h('b', null, fa(App.S.settings.fs) + ' پیکسل');
      const fsBtn = (txt, fn) => h('button', { class: 'btn sm', type: 'button', onclick: () => { fn(); fsNow.textContent = fa(App.S.settings.fs) + ' پیکسل'; } }, txt);
      const items = [
        it('یادداشت‌ها، هایلایت‌ها و نشان‌های این روز (' + fa(App.S.ann.filter(a => a.day === day).length + (App.S.marks[day] || []).length) + ')', () => { location.hash = '#/notes?day=' + day; }),
        parsed.cards.filter(c => c.back && String(c.back).trim()).length + parsed.golds.length ? it('افزودن آگاهانهٔ همهٔ فلش‌کارت‌ها و نکات این روز به مرور (' + fa(parsed.cards.filter(c => c.back && String(c.back).trim()).length + parsed.golds.length) + ')', () => { const n = App.addDayCards(day, parsed, true, true); App.toast(n ? fa(n) + ' مورد اضافه شد' : 'همه قبلاً اضافه شده بود'); }) : null,
        h('div', { class: 'card sm' }, h('div', { class: 'rowline' }, h('b', null, 'اندازهٔ متن درس و تست'), fsNow),
          h('div', { class: 'row' }, fsBtn('بزرگ‌تر +', () => setFs(+1)), fsBtn('کوچک‌تر −', () => setFs(-1)), fsBtn('بازنشانی ۱۷', () => setFs(0, 17)))),
      ].filter(Boolean);
      App.sheet('ابزارهای این روز', h('div', { class: 'menu' }, items));
    }
    function setFs(d, absolute) { const s = App.S.settings; s.fs = Math.max(13, Math.min(26, absolute != null ? absolute : s.fs + d)); document.documentElement.style.setProperty('--fs', s.fs + 'px'); App.save(); }

    // نوار انتخاب متن
    const selBar = h('div', { class: 'selbar' },
      h('button', { class: 'btn pri sm', onclick: () => addFromSel(false) }, 'هایلایت'),
      h('button', { class: 'btn sm', onclick: () => addFromSel(true) }, 'یادداشت'),
      h('button', { class: 'btn sm', onmousedown: ev => ev.preventDefault(), onclick: async () => {
        const selected = curSel();
        if (!selected) { App.toast('ابتدا بخشی از متن را انتخاب کن'); return; }
        await App.copyVerdict(App.makeSelectionVerdict(selected));
      } }, 'کپی برای محک در چت'));
    function curSel() {
      const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
      const r = s.getRangeAt(0); if (!body.contains(r.commonAncestorContainer)) return null;
      const t = s.toString().trim(); if (t.length < 2 || t.length > 400 || /\n/.test(t)) return null;
      return t;
    }
    function onSel() { selBar.classList.toggle('on', !!curSel()); }
    document.addEventListener('selectionchange', onSel);
    function addFromSel(withNote) {
      const t = curSel(); if (!t) { App.toast('فقط داخل یک پاراگراف انتخاب کن'); return; }
      const ann = { id: App.uid(), day, quote: t, note: '', hl: true, ts: Date.now() };
      const el2 = $$('p,li,td,th,h2,h3,h4,blockquote', body).find(e => e.textContent.includes(t));
      if (!el2 || !wrapQuote(el2, t, ann)) { App.toast('این بخش قابل هایلایت نیست؛ داخل یک پاراگراف انتخاب کن'); return; }
      App.S.ann.push(ann); App.save(); window.getSelection().removeAllRanges(); selBar.classList.remove('on');
      if (withNote) editNote(ann, body, day, () => App.view.day.refresh && App.view.day.refresh());
    }

    // پیمایش ذخیره
    let st = null;
    function onScroll() {
      const sc = document.documentElement; const max = sc.scrollHeight - innerHeight;
      prog.firstChild.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
      const currentHeading = heads.filter(hd => hd.getBoundingClientRect().top <= 150).pop();
      if (currentHeading && studySession) studySession.lastHeading = currentHeading.textContent.replace(/[☆★✎]/g, '').trim();
      if (refMode) return;
      clearTimeout(st); st = setTimeout(() => {
        const pos = { y: Math.round(scrollY), heading: studySession ? studySession.lastHeading : '', updatedAt: Date.now() };
        studyDay.lastPosition = pos;
        App.S.last = Object.assign({ day }, pos);
        App.save();
      }, 600);
    }
    addEventListener('scroll', onScroll, { passive: true });
    function settleStudy() {
      if (studyClosed || !studySession) return;
      if (studyActiveAt) {
        studySession.durationMs += Math.max(0, Date.now() - studyActiveAt);
        studyActiveAt = 0;
      }
      studySession.endedAt = Date.now();
      studyClosed = true;
      App.save();
    }
    function onStudyVisibility() {
      if (!studySession) return;
      if (document.hidden) {
        if (studyActiveAt) {
          studySession.durationMs += Math.max(0, Date.now() - studyActiveAt);
          studyActiveAt = 0;
          studySession.endedAt = Date.now();
          App.save();
          App.flush();
        }
      } else if (!studyClosed && !studyActiveAt) {
        studyActiveAt = Date.now();
      }
    }
    function onStudyPageHide() {
      settleStudy();
      App.flush();
    }
    document.addEventListener('visibilitychange', onStudyVisibility);
    addEventListener('pagehide', onStudyPageHide);

    const cycle = [1, 2, 3].includes(+q.get('cycle')) ? +q.get('cycle') : 1;
    const sessionCard = !refMode && App.renderSessionCard ? App.renderSessionCard(day, cycle, parsed) : null;
    el.append(bar, dayNav, prog, tocBg, toc); if (sessionCard) el.append(sessionCard); el.append(notices, body, foot, selBar);
    const refNav = window.ReferenceLinks
      ? window.ReferenceLinks.prepare(day, q, body, revealAll, isHidden) : null;
    App.view.day.refresh = () => { App.route(true); };

    // رفتن به بخش یا جمله
    const jump = q.get('j');
    const savedPosition = App.S.last && App.S.last.day === day ? App.S.last : studyDay.lastPosition;
    requestAnimationFrame(() => {
      if (refNav && refNav.restore()) { onScroll(); return; }
      if (jump) {
        const nj = window.Parser.norm(jump);
        const cands = $$('p,li,td,th,h1,h2,h3,h4,blockquote', body);
        const hit = cands.find(c => window.Parser.norm(c.textContent).includes(nj.slice(0, 60)));
        if (hit) { if (revealAll && isHidden(hit)) revealAll(); hit.scrollIntoView({ block: 'center' }); hit.classList.add('flash'); setTimeout(() => hit.classList.remove('flash'), 2600); }
        else { App.toast('جملهٔ مقصد در متن فعلی این روز پیدا نشد؛ به محل ذخیره‌شده برگشتی', 4500); scrollTo(0, savedPosition && savedPosition.y || 0); }
      } else if (!q.get('top')) {
        scrollTo(0, savedPosition && savedPosition.y || 0);
      } else scrollTo(0, 0);
      onScroll();
    });
    if (!refMode && !(App.S.last && App.S.last.day === day)) App.S.last = { day, y: 0 };
    return () => { App._overlayRouteClear = true; closeToc(); App._overlayRouteClear = false; removeEventListener('keydown', onTocKey); if (refNav) refNav.cleanup();
      if (!refMode && st) { const pos = { y: Math.round(scrollY), heading: studySession ? studySession.lastHeading : '', updatedAt: Date.now() }; studyDay.lastPosition = pos; App.S.last = Object.assign({ day }, pos); App.save(); }
      settleStudy(); removeEventListener('scroll', onScroll); removeEventListener('pagehide', onStudyPageHide); document.removeEventListener('visibilitychange', onStudyVisibility); document.removeEventListener('selectionchange', onSel); clearTimeout(st); };
  };

  /* ---------- فهرست یادداشت‌ها ---------- */
  App.view.notes = async function (el, params) {
    const q = new URLSearchParams(params.q || ''); const only = q.get('day') ? +q.get('day') : null;
    const list = App.S.ann.filter(a => !only || a.day === only).sort((a, b) => a.day - b.day || a.ts - b.ts);
    const marks = [];
    Object.keys(App.S.marks || {}).forEach(d => { if (!only || +d === only) (App.S.marks[d] || []).forEach(t => marks.push({ d: +d, t })); });
    el.append(h('h1', { class: 'ph' }, 'یادداشت‌ها، هایلایت‌ها و نشان‌ها' + (only ? ' · روز ' + fa(only) : '')));
    if (only) el.append(h('p', null, h('a', { href: '#/notes' }, 'نمایش همهٔ روزها')));
    if (marks.length) {
      el.append(h('h2', { class: 'gh' }, 'بخش‌های علامت‌خورده · ' + fa(marks.length)));
      marks.forEach(m => el.append(h('a', { class: 'li', href: '#/day/' + m.d + '?j=' + encodeURIComponent(m.t) },
        h('span', { class: 'lt' }, '★ ' + m.t), h('span', { class: 'mut' }, 'روز ' + fa(m.d)))));
    }
    if (!list.length && !marks.length) { el.append(h('div', { class: 'empty' }, 'هنوز یادداشت، هایلایت یا نشانی نداری. هنگام خواندن، متن را انتخاب کن یا روی ☆/✎ کنار تیتر بزن.', h('a', { class: 'btn pri sm', href: '#/lib' }, 'رفتن به درس‌ها'))); return; }
    if (list.length) el.append(h('h2', { class: 'gh' }, 'یادداشت‌ها و هایلایت‌ها · ' + fa(list.length)));
    let cur = null;
    list.forEach(a => {
      if (a.day !== cur) { cur = a.day; const m = App.metaOf(a.day) || {}; el.append(h('h3', { class: 'gh' }, h('a', { href: '#/day/' + a.day }, 'روز ' + fa(a.day) + ' · ' + (m.title || '')))); }
      el.append(h('div', { class: 'card note' },
        h('blockquote', { class: 'q' }, a.quote.length > 220 ? a.quote.slice(0, 220) + '…' : a.quote),
        a.note ? h('p', { class: 'nt' }, a.note) : null,
        h('div', { class: 'row' },
          h('a', { class: 'btn sm', href: '#/day/' + a.day + '?j=' + encodeURIComponent(a.quote.slice(0, 80)) }, 'رفتن به متن'),
          h('button', { class: 'btn sm', onclick: () => { const t = prompt('یادداشت', a.note || ''); if (t !== null) { a.note = t.trim(); App.save(); App.route(true); } } }, 'ویرایش'),
          h('button', { class: 'btn sm', onclick: () => { if (confirm('حذف شود؟')) { delAnn(a.id); App.route(true); } } }, 'حذف'))));
    });
  };
})();
