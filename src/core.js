/* core.js — ابزارها، ذخیره‌سازی، داده، جست‌وجو */
(function () {
  'use strict';
  const App = window.App = { S: null, idx: [], md: new Map(), parsed: new Map(), search: null, view: {} };

  /* ---------- ابزار ---------- */
  const FAD = '۰۱۲۳۴۵۶۷۸۹';
  App.fa = n => (typeof n === 'number' && !Number.isFinite(n)) || n == null ? '—' : String(n).replace(/\d/g, d => FAD[d]);
  App.$ = (s, r) => (r || document).querySelector(s);
  App.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  App.h = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false || (typeof v === 'number' && !Number.isFinite(v))) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'dataset') { for (const dk in v) if (v[dk] != null && v[dk] !== false) e.dataset[dk] = v[dk]; }
      else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(Infinity).forEach(c => {
      if (c == null || c === false || c === true) return;
      if (typeof c === 'number' && !Number.isFinite(c)) c = '—';
      if (typeof c === 'object' && !c.nodeType) return; // هرگز [object Object] روی صفحه نیاید
      e.append(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return e;
  };
  App.esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  App.toast = function (msg, ms) {
    let t = App.$('#toast'); if (!t) { t = App.h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
    t.textContent = ''; t.classList.add('on'); clearTimeout(App._tt);
    requestAnimationFrame(() => { t.textContent = msg; });
    App._tt = setTimeout(() => t.classList.remove('on'), ms || 2400);
  };
  App.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pad = n => String(n).padStart(2, '0');
  App.today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  App.parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  App.addDays = (s, n) => { const d = App.parseD(s); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  App.diffDays = (a, b) => Math.round((App.parseD(b) - App.parseD(a)) / 86400000);
  function g2j(gy, gm, gd) {
    const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let jy = (gy <= 1600) ? 0 : 979; gy -= (gy <= 1600) ? 621 : 1600;
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + (~~((gy2 + 3) / 4)) - (~~((gy2 + 99) / 100)) + (~~((gy2 + 399) / 400)) - 80 + gd + gdm[gm - 1];
    jy += 33 * (~~(days / 12053)); days %= 12053;
    jy += 4 * (~~(days / 1461)); days %= 1461;
    if (days > 365) { jy += ~~((days - 1) / 365); days = (days - 1) % 365; }
    const jm = (days < 186) ? 1 + ~~(days / 31) : 7 + ~~((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return [jy, jm, jd];
  }
  const JM = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  App.jal = (s, long) => { const [y, m, d] = s.split('-').map(Number); const j = g2j(y, m, d); return long ? App.fa(j[2]) + ' ' + JM[j[1] - 1] + ' ' + App.fa(j[0]) : App.fa(j[0] + '/' + pad(j[1]) + '/' + pad(j[2])); };
  App.relDay = (s) => { const n = App.diffDays(App.today(), s); return n === 0 ? 'امروز' : n === 1 ? 'فردا' : n === -1 ? 'دیروز' : n > 0 ? App.fa(n) + ' روز دیگر' : App.fa(-n) + ' روز پیش'; };

  /* ---------- ذخیره‌سازی ---------- */
  let db = null;
  function openDB() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('ekhtebar', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => { const d = rq.result; d.onversionchange = () => { try { d.close(); } catch (e) {} if (db === d) db = null; }; d.onclose = () => { if (db === d) db = null; }; res(d); };
        rq.onerror = () => res(null);
        rq.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
  }
  const idb = {
    get(k) {
      if (!db) { try { const v = localStorage.getItem('ek:' + k); return Promise.resolve(v ? JSON.parse(v) : undefined); } catch (e) { return Promise.resolve(); } }
      return new Promise(res => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(); });
    },
    set(k, v) {
      const fail = () => {
        App.storageError = Date.now();
        if (!App._storageToastAt || Date.now() - App._storageToastAt > 60000) {
          App._storageToastAt = Date.now();
          if (document.body) App.toast('ذخیره‌سازی روی دستگاه انجام نشد؛ فضای دستگاه را بررسی کن و پشتیبان بگیر', 5000);
        }
        return false;
      };
      if (!db) { try { localStorage.setItem('ek:' + k, JSON.stringify(v)); return Promise.resolve(true); } catch (e) { return Promise.resolve(fail()); } }
      return new Promise(res => {
        try {
          const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k);
          tx.oncomplete = () => res(true); tx.onerror = () => res(fail()); tx.onabort = () => res(fail());
        } catch (e) { res(fail()); }
      });
    },
    del(k) {
      if (!db) { try { localStorage.removeItem('ek:' + k); return Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
      return new Promise(res => { try { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); } catch (e) { res(false); } });
    },
    keys() {
      if (!db) return Promise.resolve(Object.keys(localStorage).filter(k => k.startsWith('ek:')).map(k => k.slice(3)));
      return new Promise(res => { const r = db.transaction('kv').objectStore('kv').getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => res([]); });
    },
  };
  App.idb = idb;
  App.topicState = { schemaVersion: 1, topics: {} };
  let topicSaveQueue = Promise.resolve();
  App.topicSavePromise = topicSaveQueue;
  App.saveTopicState = function () {
    const snapshot = JSON.parse(JSON.stringify(App.topicState || { schemaVersion: 1, topics: {} }));
    topicSaveQueue = topicSaveQueue.catch(() => {}).then(() => idb.set('topicState', snapshot));
    App.topicSavePromise = topicSaveQueue;
    return topicSaveQueue;
  };

  function defaults() {
    return {
      v: 1,
      settings: { theme: 'auto', fs: 17, goal: '2027-05-10', cap: 40, reviewMinutes: 20, produceFirst: false, autoCards: true },
      historyV: 0,
      archive: { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [], learning: [] },
      learning: { v: 1, sessions: {}, reviewLog: [], wellbeing: {}, minimumDays: {}, reserveOverrides: {}, mixed: [] },
      holiday: null,        // {start:'YYYY-MM-DD'}
      read: {},             // day → ts
      study: {},            // day → {sessions:[{id,startedAt,endedAt,durationMs,lastHeading}]}
      att: {},              // day → id → {f:{c,ts,h}, n, w, s, refs}
      rev: {},              // key → {t,day,ref,due,step,lapses,relearn}
      ann: [],              // {id,day,quote,note,hl,ts}
      wr: {},               // itemId → {draft, hist:[{ts,g}]}
      marks: {},            // day → [heading text]
      act: {},              // date → {r:readDays,q:questionsAnswered,v:reviews}
      last: null,           // {day,y}
      extra: {},            // day → meta (روزهای واردشده)
      courses: {},          // day → courseId (بازنویسی)
      final: {},            // key → true (بررسی‌شده در مرور نهایی)
      quizSession: null, // جلسهٔ آزمون تستی نیمه‌کاره؛ در پشتیبان می‌آید، پشتیبان قدیمی بدون آن هم برمی‌گردد
      reviewSession: null, // صف مرور نیمه‌کاره؛ پشتیبان قدیمی بدون آن هم برمی‌گردد
      exam: { v: 1, sessions: [], oral: [], drills: [], errors: [], scores: {}, backup: {}, checklist: {}, activeWritten: null, activeOral: null }, // تمرین آزمون واقعی؛ افزایشی، بدون دست خوردن به دادهٔ قبلی
    };
  }
  let saveT = null;
  App.save = function () {
    clearTimeout(saveT);
    saveT = setTimeout(() => idb.set("state", App.S), 120);
  };
  App.flush = async () => {
    clearTimeout(saveT);
    const stateSaved = await idb.set('state', App.S);
    const topicsSaved = await topicSaveQueue;
    return stateSaved !== false && topicsSaved !== false;
  };
  App.bump = function (kind, n) {
    const t = App.today(); const a = App.S.act[t] || (App.S.act[t] = { r: 0, q: 0, v: 0 });
    a[kind] = (a[kind] || 0) + (n || 1);
  };

  /* ---------- دروس ---------- */
  App.COURSES = [
    { id: 'civil', name: 'حقوق مدنی', from: 1, to: 34, c: '#7a5c1e' },
    { id: 'acp', name: 'آیین دادرسی مدنی', from: 35, to: 61, c: '#2f6f6a' },
    { id: 'comm', name: 'حقوق تجارت', from: 62, to: 81, c: '#35517f' },
    { id: 'pen', name: 'حقوق جزا', from: 82, to: 110, c: '#8a3b3b' },
    { id: 'cpp', name: 'آیین دادرسی کیفری', from: 111, to: 137, c: '#6b4a8a' },
    { id: 'reg', name: 'ثبت و امور حسبی', from: 138, to: 162, c: '#4d7a3a' },
    { id: 'bar', name: 'قوانین و مقررات وکالت', from: 163, to: 178, c: '#8a6a2a' },
    { id: 'other', name: 'سایر', from: 0, to: 0, c: '#666' },
  ];
  App.courseOf = function (day) {
    const o = App.S.courses[day] || (App.S.extra[day] && App.S.extra[day].course);
    if (o) return o;
    for (const c of App.COURSES) if (c.from && day >= c.from && day <= c.to) return c.id;
    return 'other';
  };
  App.course = id => App.COURSES.find(c => c.id === id) || App.COURSES[App.COURSES.length - 1];

  /* ---------- داده ---------- */
  App.pad3 = n => String(n).padStart(3, '0');
  App.metaOf = day => App.idx.find(m => m.day === day);
  App.days = () => App.idx.map(m => m.day).sort((a, b) => a - b);
  App.getMd = async function (day) {
    if (App.md.has(day)) return App.md.get(day);
    let t = null;
    const ex = await idb.get('x:' + day);
    if (ex && ex.md) t = ex.md;
    else {
      if (window.__EK && window.__EK.md[App.pad3(day)] != null) t = window.__EK.md[App.pad3(day)];
    }
    if (t == null) return '# روز ' + App.fa(day) + '\n\nمحتوای این روز بارگذاری نشد. اینترنت را بررسی کن و صفحه را دوباره باز کن.';
    App.md.set(day, t); return t;
  };
  App.getParsed = async function (day) {
    if (App.parsed.has(day)) return App.parsed.get(day);
    const md = await App.getMd(day);
    const p = window.Parser.parseDay(md, day);
    App.parsed.set(day, p); return p;
  };
  App.invalidate = day => { App.md.delete(day); App.parsed.delete(day); App.search = null; };

  App.loadIndex = async function () {
    let base = [];
    base = (window.__EK && window.__EK.index) || (await idb.get('indexCache')) || [];
    if (base.length) idb.set('indexCache', base);
    const map = new Map(base.map(m => [m.day, m]));
    for (const d in App.S.extra) map.set(+d, Object.assign({}, map.get(+d) || {}, App.S.extra[d]));
    App.idx = Array.from(map.values()).sort((a, b) => a.day - b.day);
  };

  /* ---------- جست‌وجو ---------- */
  const WARN = /\[(?:اجتهادی|تأییدنشده)[^\]]*\]/;
  App.WARN = WARN;
  App.buildSearch = async function (onProg) {
    if (App.search) return App.search;
    const days = App.days(); const blocks = [];
    let i = 0;
    for (const d of days) {
      const md = await App.getMd(d);
      let head = ''; let buf = [];
      const flush = () => {
        if (!buf.length) return;
        const text = buf.join(' ').replace(/\*\*|__|`|^>\s*/g, '').replace(/\s+/g, ' ').trim();
        if (text.length > 1) blocks.push({ day: d, head, text, n: window.Parser.norm(text), warn: WARN.test(text) });
        buf = [];
      };
      for (const l of md.split('\n')) {
        const hm = /^(#{1,6})\s+(.*)$/.exec(l);
        if (hm) { flush(); head = window.Parser.stripMd(hm[2]); blocks.push({ day: d, head, text: head, n: window.Parser.norm(head), h: true, warn: WARN.test(head) }); continue; }
        if (/^\s*$/.test(l) || /^\s*---+\s*$/.test(l) || /^\s*\|?\s*:?-{2,}/.test(l)) { flush(); continue; }
        if (/^\s*[-*]\s|^\s*\d+[\.\)]\s|^\s*\|/.test(l)) { flush(); }
        buf.push(l.replace(/^\s*[-*]\s+|^\s*\|\s*|\s*\|\s*$/g, '').replace(/\s*\|\s*/g, ' — '));
      }
      flush();
      i++; if (onProg && i % 10 === 0) onProg(i, days.length);
    }
    App.search = blocks; return blocks;
  };
  App.runSearch = function (q, opts) {
    opts = opts || {};
    const words = window.Parser.norm(q).split(' ').filter(Boolean);
    if (!words.length) return [];
    const out = [];
    for (const b of App.search) {
      if (opts.course && App.courseOf(b.day) !== opts.course) continue;
      let ok = true; for (const w of words) if (!b.n.includes(w)) { ok = false; break; }
      if (ok) out.push(b);
    }
    return out;
  };

  /* ---------- پوشهٔ بوت ---------- */
  App.boot = async function () {
    db = await openDB();
    const saved = await idb.get('state');
    const def = defaults();
    App.S = Object.assign(def, saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {});
    App.S.settings = Object.assign(def.settings, (saved && saved.settings && typeof saved.settings === 'object') || {});
    // نرمال‌سازی شکل دادهٔ خراب/کهنه تا نما منفجر نشود؛ مقدار خراب با پیش‌فرض جایگزین می‌شود.
    for (const k of ['read', 'study', 'att', 'rev', 'wr', 'marks', 'act', 'extra', 'courses', 'final', 'exam', 'archive', 'learning']) {
      if (!App.S[k] || typeof App.S[k] !== 'object' || Array.isArray(App.S[k])) App.S[k] = def[k];
    }
    if (!Array.isArray(App.S.ann)) App.S.ann = [];
    if (window.QuizSessionPure) window.QuizSessionPure.ensureSession(App.S); else if (!App.S.quizSession || typeof App.S.quizSession !== 'object') App.S.quizSession = null;
    if (window.HistoryPure && window.HistoryPure.ensureArchive) window.HistoryPure.ensureArchive(App.S);
    if (window.HistoryPure && window.HistoryPure.transferReorderedQuestions) {
      const transferred = window.HistoryPure.transferReorderedQuestions(App.S);
      if (transferred.attTransferred || transferred.revTransferred) await idb.set('state', App.S);
    }
    if (window.HistoryPure && window.HistoryPure.archiveSupersededQuestions) {
      const archived = window.HistoryPure.archiveSupersededQuestions(App.S);
      if (archived.attArchived || archived.revArchived) await idb.set('state', App.S);
    }
    if (window.LearningPure && window.LearningPure.ensureLearning) window.LearningPure.ensureLearning(App.S);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(App.S.settings.goal || '')) App.S.settings.goal = def.settings.goal;
    if (App.S.settings.goal === '2027-03-20' || App.S.settings.goal === '2027-04-21') App.S.settings.goal = def.settings.goal; // هدف پیش‌فرض قدیمی با تاریخ آزمون برنامه یکی شد
    // دادهٔ بازیابی‌شده/قدیمی نباید با تنظیم یا یادداشت خراب نما را بشکند.
    const stg = App.S.settings || (App.S.settings = {});
    if (!['auto', 'light', 'dark'].includes(stg.theme)) stg.theme = 'auto';
    stg.fs = Math.max(13, Math.min(26, +stg.fs || 17));
    stg.cap = Math.max(5, Math.min(300, +stg.cap || 40));
    stg.reviewMinutes = Math.max(5, Math.min(120, +stg.reviewMinutes || 20));
    if (!Array.isArray(App.S.ann)) App.S.ann = [];
    App.S.ann = App.S.ann.filter(a => a && typeof a === 'object' && typeof a.quote === 'string');
    await App.loadIndex();
    // مهاجرت یک‌بارهٔ هویت سابقه؛ فقط روزهایی که سابقه دارند parse می‌شوند.
    if (window.HistoryPure && !(App.S.historyV >= 2)) {
      try {
        const days = new Set();
        Object.keys(App.S.att || {}).forEach(d => days.add(+d));
        Object.values(App.S.rev || {}).forEach(x => { if (x && x.day) days.add(+x.day); });
        Object.keys(App.S.wr || {}).forEach(k => { const m = /^(\d+):w/.exec(k); if (m) days.add(+m[1]); });
        const parsedByDay = {};
        for (const d of days) if (d >= 1 && d <= 178) parsedByDay[d] = await App.getParsed(d);
        window.HistoryPure.migrateState(App.S, parsedByDay);
        await idb.set('state', App.S);
      } catch (e) { /* مهاجرت ناموفق نباید برنامه را ببندد؛ دفعهٔ بعد دوباره تلاش می‌شود */ }
    }
    const topicState = await idb.get('topicState');
    if (topicState && topicState.schemaVersion === 1 && topicState.topics && typeof topicState.topics === 'object') App.topicState = topicState;
    if (window.HistoryPure && !(App.topicState.historyV >= 2)) {
      window.HistoryPure.migrateTopicState(App.topicState, App.S.archive);
      await App.saveTopicState();
      await idb.set('state', App.S);
    }
    document.documentElement.dataset.theme = App.S.settings.theme;
    document.documentElement.style.setProperty('--fs', App.S.settings.fs + 'px');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  };
})();
