/* precedent-text.js — متن آرای وحدت رویه و نظریات مشورتی در برگهٔ ارجاع.
   فقط لینک مستقیم متن می‌گیرد؛ مقصد احتمالی/حل‌نشده عمداً بیرون است.
   رأی/نظریه واردنشده صریح «متن هنوز افزوده نشده است» می‌گوید.
   دادهٔ هر مجموعه جدا در src/precedents/<collection>.js با کش مستقل است؛
   ساختار از اول جست‌وجوپذیر است (search). */
(function (root) {
  'use strict';

  function store() { return root.__EK_PRECEDENTS || {}; }
  function enteredCollections() { return Object.keys(store()).sort(); }
  function normalizeSearch(s) {
    return String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[\u200c\s]+/g, ' ').trim();
  }

  function lookup(ref) {
    if (!ref || !['precedent', 'advisory'].includes(ref.kind) || ref.status !== 'linked') {
      return { state: 'excluded', collection: null, meta: null, record: null };
    }
    const collection = ref.kind === 'precedent' ? 'unification' : 'advisory';
    const meta = store()[collection] || null;
    const record = meta && ref.number != null ? meta.records[String(ref.number)] || null : null;
    if (!record) return { state: 'not-added', collection, meta, record: null };
    return { state: 'found', collection, meta, record };
  }

  function search(query, limit) {
    const q = normalizeSearch(query);
    if (!q) return [];
    const out = [];
    for (const collection of enteredCollections()) {
      const meta = store()[collection];
      for (const r of Object.values(meta.records)) {
        if ((r.searchText || '').indexOf(q) < 0) continue;
        const body = meta.kind === 'unification' ? r.sections.ruling : r.answer;
        out.push({
          collection, label: meta.label, number: r.number, subject: r.subject,
          snippet: body.replace(/\s+/g, ' ').slice(0, 180),
        });
        if (out.length >= (limit || 50)) return out;
      }
    }
    return out;
  }

  const pure = { lookup, search, enteredCollections, store, normalizeSearch };
  root.PrecedentText = pure;
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;
})(typeof self !== 'undefined' ? self : globalThis);
