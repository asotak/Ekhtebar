/* statute-text.js — کتابخانهٔ قوانین تنقیح‌شدهٔ آفلاین (مرحله صفر و یک).
   لینک مستقیمِ ماده‌ای و مقصد احتمالی (choices، پس از انتخاب کاربر) متن
   می‌گیرند؛ مقصد احتمالی با هشدار صریح «مقصد احتمالی است و قطعی نیست»
   نمایش داده می‌شود، چون متن ماده قطعی است و فقط نسبت دادنش به ارجاع
   احتمالی است. حل‌نشده، رأی وحدت رویه و نظریهٔ مشورتی
   عمداً بیرون‌اند. قانون واردنشده صریح می‌گوید «متن قانون هنوز افزوده
   نشده است» تا سکوت، نبودن ماده جلوه نکند.
   دادهٔ هر قانون جدا در src/statutes/<law>.js با نسخه و کش مستقل خودش است؛
   متن قبلی ماده در داده می‌ماند ولی هرگز نمایش داده نمی‌شود. ساختار از اول
   جست‌وجوپذیر است (search) تا تب قوانین بعداً بدون دوباره‌کاری ساخته شود. */
(function (root) {
  'use strict';

  function store() { return root.__EK_STATUTES || {}; }
  function enteredLaws() { return Object.keys(store()).sort(); }
  function normalizeSearch(s) {
    return String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[‌\s]+/g, ' ').trim();
  }

  function articleNumbers(ref) {
    if (!ref || ref.kind !== 'article') return [];
    if (ref.to != null && ref.article != null) {
      const out = [];
      for (let n = ref.article; n <= ref.to && out.length < 200; n++) out.push(n);
      return out;
    }
    if (Array.isArray(ref.list) && ref.list.length) return ref.list.slice();
    return ref.article != null ? [ref.article] : [];
  }

  /* جزء دقیق ارجاع: تبصره، بند، یا بندِ داخل تبصره. */
  function highlightFor(ref, article) {
    if (!ref || !article || article.article !== ref.article) return null;
    const segs = article.segments || [];
    let hit = null;
    if (ref.tab != null && ref.bandLabel) {
      hit = segs.find(s => s.kind === 'subclause' && s.note === ref.tab && s.label === ref.bandLabel);
    } else if (ref.bandLabel) {
      hit = segs.find(s => s.kind === 'clause-label' && s.label === ref.bandLabel);
    } else if (ref.tab != null) {
      hit = segs.find(s => s.kind === 'note' && s.number === ref.tab);
    } else if (ref.band != null) {
      hit = segs.find(s => s.kind === 'clause' && s.number === ref.band);
    }
    return hit ? { kind: hit.kind, number: hit.number, note: hit.note, label: hit.label, text: hit.text } : null;
  }

  /* فقط متن جاری؛ نسخهٔ قبلی در خروجی نیست. */
  function present(article, ref) {
    const hit = highlightFor(ref, article);
    return {
      article: article.article,
      validity: article.validity,
      text: article.currentText,
      adjustment: article.adjustment || null,
      segments: (article.segments || []).map(s => ({ ...s, highlighted: !!hit && s.text === hit.text && s.kind === hit.kind })),
      highlight: hit,
    };
  }

  function lookup(ref) {
    const probable = !!ref && ref.status === 'choices';
    if (!ref || ref.kind !== 'article' || (ref.status !== 'linked' && !probable)) {
      return { state: 'excluded', law: null, meta: null, articles: [], missing: [], probable: false };
    }
    const law = (ref.target && ref.target.law) || ref.law || null;
    const meta = law ? store()[law] : null;
    const numbers = articleNumbers(ref);
    if (!meta) return { state: 'not-added', law, meta: null, articles: [], missing: numbers, probable };
    const articles = []; const missing = [];
    for (const n of numbers) {
      const a = meta.articles[String(n)];
      if (a) articles.push(present(a, ref)); else missing.push(n);
    }
    return { state: articles.length ? 'found' : 'not-added', law, meta, articles, missing, probable };
  }

  /* جست‌وجوی آیندهٔ تب قوانین روی همان داده؛ در این مرحله رابط کاربری ندارد. */
  function search(query, limit) {
    const q = normalizeSearch(query);
    if (!q) return [];
    const out = [];
    for (const law of enteredLaws()) {
      const meta = store()[law];
      for (const a of Object.values(meta.articles)) {
        const at = (a.searchText || '').indexOf(q);
        if (at < 0) continue;
        out.push({
          law, label: meta.label, article: a.article,
          snippet: a.currentText.replace(/\s+/g, ' ').slice(0, 180),
        });
        if (out.length >= (limit || 50)) return out;
      }
    }
    return out;
  }

  const pure = { lookup, search, articleNumbers, enteredLaws, store, normalizeSearch, highlightFor };
  root.StatuteText = pure;
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;
})(typeof self !== 'undefined' ? self : globalThis);
