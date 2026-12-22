/* quiz-session.js — جلسهٔ آزمون تستی ماندگار؛ فقط هویت سؤال و وضعیت جلسه ذخیره می‌شود، نه متن حقوقی. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QuizSessionPure = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const CONF = ['confident', 'hesitant', 'guess'];
  function cleanCfg(cfg) {
    const c = isObj(cfg) ? cfg : {};
    return {
      mode: c.mode === 'exam' ? 'exam' : 'practice',
      minutes: Math.max(1, Math.min(240, +c.minutes || 30)),
      title: String(c.title || 'آزمون').slice(0, 200),
      produceFirst: !!c.produceFirst,
      unlabeled: !!c.unlabeled,
      topicId: c.topicId ? String(c.topicId).slice(0, 200) : null,
      kind: c.kind ? String(c.kind).slice(0, 80) : null,
      scope: ['core', 'reserve', 'all'].includes(c.scope) ? c.scope : null,
      day: Number.isInteger(+c.day) && +c.day >= 1 && +c.day <= 178 ? +c.day : null,
    };
  }
  function createSession(qs, cfg, now, id) {
    const items = (Array.isArray(qs) ? qs : []).filter(q => q && q.day && q.stableId)
      .map(q => ({ day: +q.day, stableId: String(q.stableId), legacyId: q.id == null ? null : q.id }));
    if (!items.length) return null;
    const c = cleanCfg(cfg);
    const ts = +now || Date.now();
    return {
      v: 1, id: String(id || ('quiz-' + ts + '-' + Math.random().toString(36).slice(2, 9))),
      status: 'active', createdAt: ts, updatedAt: ts, finishedAt: null,
      cfg: c, items, i: 0,
      ans: items.map(() => 0), conf: items.map(() => 'confident'),
      produced: items.map(() => ''), revealed: items.map(() => !c.produceFirst || c.mode === 'exam'),
      locked: items.map(() => false), recorded: items.map(() => false),
      leftSec: c.mode === 'exam' ? c.minutes * 60 : null,
    };
  }
  function normalizeSession(raw) {
    if (!isObj(raw) || raw.v !== 1 || !Array.isArray(raw.items) || !raw.items.length) return null;
    const items = raw.items.filter(x => isObj(x) && +x.day >= 1 && +x.day <= 178 && x.stableId)
      .map(x => ({ day: +x.day, stableId: String(x.stableId), legacyId: x.legacyId == null ? null : x.legacyId }));
    if (items.length !== raw.items.length) return null;
    const cfg = cleanCfg(raw.cfg);
    const arr = (v, fn) => items.map((_, k) => fn(Array.isArray(v) ? v[k] : undefined));
    const s = {
      v: 1, id: String(raw.id || 'quiz-legacy'), status: raw.status === 'finished' ? 'finished' : 'active',
      createdAt: +raw.createdAt || 0, updatedAt: +raw.updatedAt || 0,
      finishedAt: raw.finishedAt ? +raw.finishedAt : null, cfg, items,
      i: Math.max(0, Math.min(items.length - 1, +raw.i || 0)),
      ans: arr(raw.ans, v => [1, 2, 3, 4].includes(+v) ? +v : 0),
      conf: arr(raw.conf, v => CONF.includes(v) ? v : 'confident'),
      produced: arr(raw.produced, v => typeof v === 'string' ? v.slice(0, 10000) : ''),
      revealed: arr(raw.revealed, v => !!v), locked: arr(raw.locked, v => !!v),
      recorded: arr(raw.recorded, v => !!v),
      leftSec: cfg.mode === 'exam' ? Math.max(0, Math.min(cfg.minutes * 60, raw.leftSec == null ? cfg.minutes * 60 : +raw.leftSec || 0)) : null,
    };
    if (cfg.mode === 'practice') s.locked = s.locked.map((v, k) => v || s.recorded[k]);
    return s;
  }
  function ensureSession(S) {
    if (!isObj(S)) return null;
    S.quizSession = normalizeSession(S.quizSession);
    return S.quizSession;
  }
  function activeSession(S) {
    const s = ensureSession(S);
    return s && s.status === 'active' ? s : null;
  }
  function clearSession(S) { if (isObj(S)) S.quizSession = null; }
  function touch(s, now) { if (s) s.updatedAt = +now || Date.now(); return s; }
  // ثبت نهایی فقط برای پاسخ‌های ثبت‌نشده؛ فراخوانی دوباره روی جلسهٔ تمام‌شده هیچ رکورد تازه‌ای نمی‌سازد.
  function finishSession(s, record, now) {
    s = normalizeSession(s);
    if (!s) return { session: null, recordedNow: 0, alreadyFinished: false };
    if (s.status === 'finished') return { session: s, recordedNow: 0, alreadyFinished: true };
    let recordedNow = 0;
    s.items.forEach((item, k) => {
      if (s.ans[k] && !s.recorded[k]) { record(item, k, s); s.recorded[k] = true; recordedNow++; }
    });
    s.status = 'finished'; s.finishedAt = +now || Date.now(); s.updatedAt = s.finishedAt;
    return { session: s, recordedNow, alreadyFinished: false };
  }
  return { cleanCfg, createSession, normalizeSession, ensureSession, activeSession, clearSession, touch, finishSession };
});
