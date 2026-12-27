/* parser.js — تشخیص ساختار فایل‌های روزانهٔ Markdown (سه قالب مختلف)
   هم در مرورگر (window.Parser) و هم در Node استفاده می‌شود. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Parser = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
  const LET = ['الف', 'ب', 'ج', 'د'];

  function digits(s) {
    return String(s).replace(/[۰-۹]/g, c => FA.indexOf(c)).replace(/[٠-٩]/g, c => AR.indexOf(c));
  }
  // نرمال‌سازی برای جست‌وجو
  function norm(s) {
    return digits(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[ً-ٰٟـ]/g, '').replace(/‌/g, ' ')
      .replace(/\s+/g, ' ').toLowerCase();
  }
  function stripMd(s) {
    return String(s).replace(/\*\*|__|`/g, '').replace(/^\s*>\s*/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
  }
  function clean(s) {
    return String(s).replace(/\*\*/g, '').replace(/[\s\-*•|]+$/g, '').replace(/^[\s\-*•|]+/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- سرتیترها ---------- */
  function getHeadings(lines) {
    const out = []; let fence = false;
    lines.forEach((l, i) => {
      if (/^\s*```/.test(l)) { fence = !fence; return; }
      if (fence) return;
      const m = /^(#{1,6})\s+(.*)$/.exec(l);
      if (m) out.push({ k: out.length, level: m[1].length, text: stripMd(m[2]), line: i });
    });
    return out;
  }
  function headCore(t) {
    return t.replace(/^بخش\s*[\d۰-۹]*\s*[:\-—–]*\s*/, '').replace(/^[\d۰-۹]+[\.\)]?\s*[:\-—–]?\s*/, '').trim();
  }

  /* ---------- تست‌ها ---------- */
  const QS = /^\s*(?:[-*]\s+)?(?:\*\*\s*(?:(?:سؤال|سوال|پرسش|تست)\s*)?([0-9۰-۹]{1,3})\s*(?:[\.\)]|\s[—–\-]|[—–])?\s*\*\*|([0-9۰-۹]{1,3})\s*(?:\.|\s*[—–])\s)(.*)$/;

  function seqMarkers(t, re, order) {
    const ms = []; let m; re.lastIndex = 0;
    while ((m = re.exec(t))) ms.push({ tok: m[2], start: m.index + m[1].length, end: m.index + m[0].length });
    const pos = []; let last = -1;
    for (const o of order) {
      const f = ms.find(x => x.tok === o && x.start > last);
      if (!f) return null;
      pos.push(f); last = f.start;
    }
    return pos;
  }
  function splitOptions(text) {
    const t = digits(text);
    const forms = [
      [/(^|[\s\-*])([1-4])\)\s*/g, ['1', '2', '3', '4']],
      [/(^|[\s\-*])(الف|ب|ج|د)[ \t]*(?:\)|—|–|-(?=\s)|\.)/g, LET],
      [/(^)(الف|ب|ج|د)[ \t]+(?=\S)/gm, LET],
      [/(^)([1-4])\s*[-—–]\s+/gm, ['1', '2', '3', '4']],
    ];
    for (const n of [4, 3]) {
      for (const [re, ord] of forms) {
        const pos = seqMarkers(t, re, ord.slice(0, n));
        if (!pos) continue;
        const stem = clean(text.slice(0, pos[0].start));
        const opts = pos.map((p, i) => clean(text.slice(p.end, i < n - 1 ? pos[i + 1].start : text.length)));
        if (!stem || opts.some(o => !o)) continue;
        return { stem, opts };
      }
    }
    return null;
  }

  function parseQuestionSets(lines) {
    const sets = []; let cur = null, lastN = 0;
    let i = 0; let fence = false;
    while (i < lines.length) {
      const l = lines[i];
      if (/^\s*```/.test(l)) fence = !fence;
      const m = !fence && QS.exec(l);
      if (!m) { i++; continue; }
      const n = parseInt(digits(m[1] || m[2]), 10);
      let j = i + 1; const blk = [m[3]];
      while (j < lines.length) {
        const x = lines[j];
        if (/^#{1,6}\s/.test(x) || /^\s*---+\s*$/.test(x) || /^\s*\|/.test(x)) break;
        if (QS.test(x) && !/^\s*[0-9۰-۹]+\)/.test(x)) break;
        blk.push(x); j++;
      }
      const sp = splitOptions(blk.join('\n'));
      if (sp) {
        if (!cur || n <= lastN) { cur = []; sets.push(cur); }
        cur.push({ n, q: sp.stem, opts: sp.opts, line: i }); lastN = n;
      }
      i = j > i ? j : i + 1;
    }
    return sets;
  }

  /* ---------- جدول‌های کلید پاسخ ---------- */
  function cells(row) {
    let r = row.trim();
    if (r.startsWith('|')) r = r.slice(1);
    if (r.endsWith('|')) r = r.slice(0, -1);
    return r.split('|').map(c => stripMd(c.trim()));
  }
  function tok(cell) {
    const c = digits(cell).trim();
    const orig = cell.trim();
    let m = /^(?:گزینه\s*)?([1-4])(?=\s*(?:$|[—–\-\(\)\.:،]))/.exec(c);
    if (m) return { a: +m[1], rest: orig.slice(m[0].length) };
    m = /^(الف|ب|ج|د)(?![\u0621-\u064A\u0671-\u06D3\d])/.exec(c);
    if (m) return { a: LET.indexOf(m[1]) + 1, rest: orig.slice(m[0].length) };
    return null;
  }
  function restClean(s) {
    let t = String(s || '').replace(/^[\s—–\-:،]+/, '');
    const m = /^\(([^)]*)\)\s*(.*)$/.exec(t);
    if (m) t = (m[1] + ' ' + m[2]).trim();
    return t.replace(/^[\s—–\-:،]+/, '').replace(/[\s\(]+$/, '').trim();
  }
  function parseKeyTables(lines) {
    const tables = []; let i = 0;
    while (i < lines.length) {
      if (/^\s*\|/.test(lines[i]) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        let j = i; const rows = [];
        while (j < lines.length && /^\s*\|/.test(lines[j])) { rows.push(lines[j]); j++; }
        tables.push(rows); i = j;
      } else i++;
    }
    const sets = [];
    for (const rows of tables) {
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      const map = {};
      const isNum = c => /^(?:تستی|تست|سوال|سؤال|شماره)?\s*\d+$/.test(digits(c));
      const numOf = c => +/(\d+)$/.exec(digits(c))[1];
      const headNums = head.length >= 4 && head.every(c => /^\d+$/.test(digits(c)));
      const hjoin = head.join(' ');
      const labelCols = head.filter(c => /^(تست|سوال|سؤال|شماره|شمارهٔ تست|شماره تست)/.test(c)).length;
      if (headNums) {
        // شبکه: ردیف عنوان = شماره‌ها، ردیف بعد = پاسخ‌ها
        body.forEach(r => {
          if (r.length !== head.length) return;
          head.forEach((h, k) => { const t = tok(r[k]); if (t) map[numOf(h)] = { a: t.a, e: '' }; });
        });
        // اگر ردیف‌های بعدی هم شبکه بودند
      } else if (/پاسخ/.test(hjoin) || labelCols) {
        const stride = labelCols >= 2 ? 2 : 0;
        body.forEach(r => {
          if (stride) {
            for (let k = 0; k + 1 < r.length; k += 2) {
              if (!isNum(r[k])) continue;
              const t = tok(r[k + 1]); if (t) map[numOf(r[k])] = { a: t.a, e: restClean(t.rest) };
            }
          } else {
            if (r.length < 2 || !isNum(r[0])) return;
            const t = tok(r[1]); if (!t) return;
            const ex = [restClean(t.rest)].concat(r.slice(2)).filter(Boolean).join(' — ');
            map[numOf(r[0])] = { a: t.a, e: ex };
          }
        });
      } else continue;
      if (Object.keys(map).length) sets.push({ map, first: Math.min(...Object.keys(map).map(Number)) });
    }
    // ادغام جدول‌های ادامه‌دار (شماره‌ها بعد از قبلی ادامه می‌یابد)
    const merged = [];
    for (const s of sets) {
      const prev = merged[merged.length - 1];
      if (prev) {
        const pmax = Math.max(...Object.keys(prev.map).map(Number));
        if (s.first === pmax + 1) { Object.assign(prev.map, s.map); continue; }
      }
      merged.push(s);
    }
    return merged;
  }

  function parseKeyLines(lines) {
    const sets = []; let cur = null;
    lines.forEach(l => {
      const t = digits(l);
      const pairs = [...t.matchAll(/(\d+)\s*[-:.)]?\s*(الف|ب|ج|د|[1-4])(?![\u0621-\u064A\u0671-\u06D3\d])/g)];
      const stripped = t.replace(/(\d+)\s*[-:.)]?\s*(الف|ب|ج|د|[1-4])(?![\u0621-\u064A\u0671-\u06D3\d])/g, '').replace(/[\s،,;|\-]/g, '');
      if (pairs.length >= 3 && stripped.length <= 3) {
        const map = cur ? cur.map : {};
        const first = +pairs[0][1];
        if (!cur || first <= Math.max(...Object.keys(cur.map).map(Number)) ) { cur = { map: {}, first }; sets.push(cur); }
        pairs.forEach(p => { const a = /^\d$/.test(p[2]) ? +p[2] : LET.indexOf(p[2]) + 1; cur.map[+p[1]] = { a, e: '' }; });
      } else if (cur && l.trim() === '') { /* ادامه مجاز */ } else if (cur && pairs.length < 3) { cur = null; }
    });
    return sets;
  }

  /* ---------- کلید عمودی؛ فقط در محدودهٔ سرتیتر پاسخنامه ---------- */
  function parseKeyColumn(lines, headings) {
    const sets = [];
    headings.filter(h => /پاسخ\s*نامه|پاسخ‌نامه/.test(h.text)).forEach(h => {
      let end = lines.length;
      for (const next of headings) {
        if (next.line > h.line && next.level <= h.level) { end = next.line; break; }
      }
      let map = {}, count = 0, last = 0;
      for (let i = h.line + 1; i < end; i++) {
        const line = digits(lines[i]);
        const m = /^\s*(?:[-*]\s*)?\**\s*(\d{1,3})\s*[-:.)]\s*\**\s*(الف|ب|ج|د|[1-4])\s*\**\s*(?:[—–-]\s*(.+?))?\s*$/.exec(line);
        if (!m) continue;
        const n = +m[1], a = /^\d$/.test(m[2]) ? +m[2] : LET.indexOf(m[2]) + 1;
        if (n <= last && count) {
          if (count >= 4) sets.push({ map, first: Math.min(...Object.keys(map).map(Number)) });
          map = {}; count = 0;
        }
        map[n] = { a, e: (m[3] || '').trim() }; last = n; count++;
      }
      if (count >= 4) sets.push({ map, first: Math.min(...Object.keys(map).map(Number)) });
    });
    return sets;
  }

  /* ---------- فلش‌کارت و نکات ---------- */
  function segments(lines, headings) {
    return headings.map((h, idx) => {
      let end = lines.length;
      for (let j = idx + 1; j < headings.length; j++) { if (headings[j].level <= h.level) { end = headings[j].line; break; } }
      return { h, from: h.line + 1, to: end };
    });
  }
  function parseCards(lines, headings) {
    const cards = [];
    segments(lines, headings).filter(s => /فلش/.test(s.h.text)).forEach(s => {
      const seg = lines.slice(s.from, s.to);
      let k = 0;
      while (k < seg.length) {
        const l = seg[k];
        if (/^\s*\|/.test(l)) {
          let j = k; const rows = [];
          while (j < seg.length && /^\s*\|/.test(seg[j])) { rows.push(seg[j]); j++; }
          rows.forEach((r, ri) => {
            if (ri === 1 && /^\s*\|?\s*:?-{2,}/.test(r)) return;
            const c = cells(r); if (c.length < 2) return;
            if (ri === 0 && /^(سؤال|سوال|پرسش|مفهوم|ماده|موضوع)$/.test(c[0]) && /^(پاسخ|جواب|توضیح)/.test(c[1])) return;
            cards.push({ front: c[0], back: c.slice(1).join(' — ') });
          });
          k = j; continue;
        }
        let m = /^\s*[-*]\s+(.*)$/.exec(l);
        if (m) {
          const t = stripMd(m[1]); const q = t.indexOf('؟');
          if (q > 0 && q < t.length - 1) cards.push({ front: t.slice(0, q + 1).trim(), back: t.slice(q + 1).trim() });
          else cards.push({ front: t, back: '' });
          k++; continue;
        }
        m = /^\s*(?:\*\*)?[0-9۰-۹]+[\.\)](?:\*\*)?\s+(.*)$/.exec(l);
        if (m) {
          const t = stripMd(m[1]); const q = t.indexOf('؟');
          if (q > 0 && q < t.length - 1) cards.push({ front: t.slice(0, q + 1).trim(), back: t.slice(q + 1).trim() });
          else cards.push({ front: t, back: '' });
        }
        k++;
      }
    });
    return cards.filter(c => c.front && c.front.length > 3);
  }
  function parseGolds(lines, headings) {
    const out = [];
    segments(lines, headings).filter(s => /طلایی/.test(s.h.text)).forEach(s => {
      lines.slice(s.from, s.to).forEach(l => {
        const m = /^\s*(?:[-*]|(?:\*\*)?[0-9۰-۹]+[\.\)](?:\*\*)?)\s+(.*)$/.exec(l);
        if (m) { const t = stripMd(m[1]); if (t.length > 8) out.push(t); }
      });
    });
    return out;
  }

  /* ---------- نوشتن (پرونده، تحلیلی، سؤال واقعی) ---------- */
  const WR = /پرونده|کازوس|تمرین تحلیلی|تحلیل نمونه|سؤال.?های واقعی|سوال.?های واقعی|سؤالات واقعی|سوالات واقعی|آزمون جامع.*واقعی|سؤال.?های تشریحی|سوال.?های تشریحی/;
  const ANS_SPLIT = /^\s*(?:>\s*)*\**\s*(?:پاسخ(?:‌چارچوب|\s*چارچوب|\s*نمونه|\s*تحلیلی|\s*پیشنهادی)?|تحلیل\s*نمونه|تحلیل(?=\s*[:：])|راه\s*حل)(?:\s*[:：]|\s+[^:：\n]{0,40}[:：])/;
  const ANS_HEAD = /پاسخ|راهنما/;
  function parseWritten(lines, headings, day) {
    const items = [];
    const segs = segments(lines, headings);
    const isWrSeg = x => WR.test(x.h.text) && !/افزودهٔ آموزشی|منبع/.test(x.h.text) &&
      !/جدول پوشش|مبنا از صفر|مقایسه|دام‌ها|نظریه|رویه|نکتهٔ طلایی|نکات طلایی|مرور سریع|پاسخنامه/.test(x.h.text);
    segs.forEach((s, si) => {
      const t = s.h.text;
      if (!isWrSeg(s)) return;
      // بخش پدر که زیربخش تشریحی دارد خودش آیتم نیست؛ وگرنه عنوان بخش‌ها و تکرارها آیتم می‌شوند.
      if (segs.some(x => x !== s && isWrSeg(x) && x.h.line >= s.from && x.h.line < s.to && x.h.level > s.h.level)) return;
      if (/پاسخ\s*نامه|پاسخ‌نامه/.test(headCore(t)) && !/پرونده|تحلیلی/.test(headCore(t).slice(0, 12))) return;
      if (/^راهنمای/.test(headCore(t)) || /^پاسخ پرونده/.test(headCore(t))) return;
      const kind = /واقعی/.test(t) ? 'real' : /تحلیلی/.test(t) ? 'analytic' : 'case';
      const body = lines.slice(s.from, s.to);
      // زیرسرتیترها = آیتم جدا
      const subs = segs.filter(x => x.h.level > s.h.level && x.h.line >= s.from && x.h.line < s.to && x.h.level === s.h.level + 1 && !/^(راهنما|پاسخ پرونده)/.test(headCore(x.h.text)) && !/مثال نیمه‌حل‌شده|مسئلهٔ تازه|مساله تازه/.test(x.h.text));
      const chunks = [];
      if (subs.length >= 1) {
        const bounds = segs.filter(x => x.h.level === s.h.level + 1 && x.h.line >= s.from && x.h.line < s.to).map(x => x.h.line);
        subs.forEach((x, idx) => chunks.push({ title: x.h.text, number: (() => { const m = /(?:پرونده|کازوس|سؤال|سوال)[\u0647\u0654\u200c]*\s*([0-9۰-۹]+)/.exec(x.h.text); return m ? +digits(m[1]) : null; })(), lines: lines.slice(x.h.line + 1, Math.min(...bounds.filter(b => b > x.h.line), s.to)) }));
      } else {
        const starts = [];
        body.forEach((l, i) => {
          const m = /^\s*\*\*\s*(پرونده|کازوس|سؤال|سوال|مسئله|مساله|نمونه)[\u0647\u0654\u200c]*\s*([0-9۰-۹]+)?\s*(?:[—–-][^*]{0,120})?[\.\):]?\s*\*\*/.exec(l);
          if (m) starts.push({ i, title: l, number: m[2] ? +digits(m[2]) : null });
        });
        if (starts.length >= 2) starts.forEach((a, idx) => chunks.push({
          title: stripMd(a.title).slice(0, 60), number: a.number,
          lines: body.slice(a.i, idx + 1 < starts.length ? starts[idx + 1].i : body.length)
        }));
        else { const m = /(?:پرونده|کازوس|سؤال|سوال)[\u0647\u0654\u200c]*\s*([0-9۰-۹]+)/.exec(t); chunks.push({ title: t, number: m ? +digits(m[1]) : null, lines: body }); }
      }
      // پاسخ پرونده‌ها در بخش مستقل «پاسخ پرونده‌ها» با شمارهٔ دقیق جفت می‌شود.
      const ansMap = {};
      headings.filter(h => h.line >= s.to && /^(?:پاسخ|راهنمای)\s*(?:پرونده|کازوس|سؤال|سوال|تحلیلی|تمرین)/.test(headCore(h.text))).forEach(h => {
        let end = lines.length;
        for (const next of headings) if (next.line > h.line && next.level <= h.level) { end = next.line; break; }
        let current = null, named = false;
        for (let i = h.line + 1; i < end; i++) {
          const line = lines[i];
          const namedM = /^\s*\*\*\s*(?:پرونده|کازوس|سؤال|سوال)[\u0647\u0654\u200c]*\s*([0-9۰-۹]+)\s*[:：.\-—–]*\s*\*\*\s*[:：]?\s*(.*)$/.exec(line);
          // در راهنمای نام‌دار («**پرونده ۱:**») خط‌های شماره‌دار زیر هر پرونده بندهای همان پاسخ‌اند، نه پاسخ پروندهٔ هم‌شماره؛
          // وگرنه بند ۱ پروندهٔ آخر، پاسخ پروندهٔ ۱ را بازنویسی می‌کند (روزهای ۶۲ و ۶۹). شمارهٔ ساده فقط وقتی مدخل تازه است که مدخل نام‌داری نیامده باشد.
          const m = namedM || (!named && (/^\s*(?:\*\*)?([0-9۰-۹]+)[\.\)](?:\*\*)?\s+(.*)$/.exec(line) || /^\s*\*\*([0-9۰-۹]+)[\.\)]\*\*\s*(.*)$/.exec(line)));
          if (namedM) named = true;
          if (m) { current = +digits(m[1]); ansMap[current] = m[2] || ''; }
          else if (current != null) ansMap[current] += (ansMap[current] ? '\n' : '') + line;
        }
      });
      // لنگر پاسخ: نزدیک‌ترین سرتیتر بعدی با «پاسخ/راهنما»
      const ansHead = headings.find(h => h.line >= s.to && ANS_HEAD.test(h.text));
      chunks.forEach((c, ci) => {
        const txt = c.lines.join('\n').trim();
        if (txt.length < 40) return;
        if (parseQuestionSets(c.lines).some(st => st.length >= 3)) return;
        const ai = c.lines.findIndex(l => ANS_SPLIT.test(l) && !/^\s*(?:>\s*)*\**\s*پاسخ را\b/.test(l));
        let prompt = txt, answer = '';
        if (ai > 0) { prompt = c.lines.slice(0, ai).join('\n').trim(); answer = c.lines.slice(ai).join('\n').trim(); }
        if (!answer && c.number && ansMap[c.number] && ansMap[c.number].trim()) answer = '**پاسخ:** ' + ansMap[c.number].trim();
        items.push({
          id: day + ':w' + items.length, day, kind, title: stripMd(c.title).replace(/^[#\s]+/, '').slice(0, 90),
          prompt, answer, answerHead: !answer && ansHead ? ansHead.text : '',
        });
      });
    });
    // حذف تکراری معنایی: یک عنوان/متن یک بار؛ نسخهٔ پاسخ‌دار و «واقعی» بر نسخهٔ بی‌پاسخ/پرونده مقدم است.
    const byKey = new Map();
    items.forEach(it => {
      const key = norm(it.title) + '|' + norm((it.prompt || '').slice(0, 160));
      const prev = byKey.get(key);
      if (!prev) { byKey.set(key, it); return; }
      const score = x => (x.answer ? 2 : 0) + (x.kind === 'real' ? 1 : 0);
      if (score(it) > score(prev)) byKey.set(key, it);
    });
    const deduped = Array.from(byKey.values()).sort((a, b) => (a.kind === 'real') - (b.kind === 'real')); // v63: پرونده‌ها پیش از سؤال واقعی، شناسه موقعیتی حفظ شود
    deduped.forEach((it, i) => { it.id = day + ':w' + i; });
    return deduped;
  }

  /* ---------- شناسه پایدار سؤال (افزایشی؛ شناسه legacy حفظ می‌شود) ---------- */
  function stableHash(text) {
    // FNV-1a 32-bit؛ قطعی و مستقل از WebCrypto/محیط اجرا
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  }
  function stableQuestionId(day, question, occurrence) {
    const source = norm([question.q || '', ...(question.opts || [])].join('|'));
    return 'qv1-' + String(day).padStart(3, '0') + '-' + stableHash(source) + (occurrence > 1 ? '-' + occurrence : '');
  }
  // شناسه محتوایی برای کارت/نکته/نوشتن؛ تغییر متن = شناسه تازه، تا سابقه به محتوای دیگر نچسبد.
  function stableItemId(prefix, day, text, occurrence) {
    return prefix + 'v1-' + String(day).padStart(3, '0') + '-' + stableHash(norm(text || '')) + (occurrence > 1 ? '-' + occurrence : '');
  }
  function assignStableIds(day, items, prefix, textOf) {
    const seen = new Map();
    items.forEach((item, i) => {
      const text = textOf(item);
      const base = stableHash(norm(text || ''));
      const occurrence = (seen.get(base) || 0) + 1;
      seen.set(base, occurrence);
      item.legacyIndex = i;
      if (item.id) item.legacyId = item.id;
      item.stableId = stableItemId(prefix, day, text, occurrence);
    });
    return items;
  }

  /* ---------- تحلیل کامل یک روز ---------- */
  function parseDay(md, day) {
    let lines = md.replace(/\r\n/g, '\n').split('\n');
    // مسیر مؤلف‌محور افزوده برای نمایش است، نه تست/پروندهٔ تاریخی؛ تا نشانگر پایان آن از پارس هویت کنار گذاشته می‌شود.
    const markerIdx = lines.findIndex(l => l.includes('<!-- /author-path -->'));
    if (markerIdx > 0 && markerIdx < 200) {
      const startIdx = lines.findIndex(l => /^#{1,4}\s+.*(?:افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی و نخ روایی)/.test(l));
      if (startIdx >= 0 && startIdx < markerIdx) lines = lines.slice(0, startIdx).concat(Array(markerIdx + 1 - startIdx).fill(''), lines.slice(markerIdx + 1));
    }
    lines = lines.map(l => /^>.*\[(?:افزودهٔ آموزشی|پل آموزشی)/.test(l.trim()) ? '' : l);
    const headings = getHeadings(lines);
    const h1 = headings.find(h => h.level === 1);
    const allSets = parseQuestionSets(lines);
    const sets = allSets.filter(st => st.length >= 4);
    const droppedSets = allSets.filter(st => st.length < 4 && st.some(q => q.opts.length >= 4)).length;
    const keys = parseKeyTables(lines).concat(parseKeyLines(lines)).concat(parseKeyColumn(lines, headings));
    const used = new Set(); const tests = []; const issues = [];
    if (droppedSets) issues.push(droppedSets + ' مجموعهٔ کمتر از ۴ تست کنار گذاشته شد');
    sets.forEach((set, si) => {
      let kset = null;
      const idx = keys.findIndex((k, ki) => !used.has(ki) && set.every(q => k.map[q.n]));
      if (idx >= 0) { used.add(idx); kset = keys[idx]; }
      else {
        // کلید ناقص: اولین مجموعه‌ای که حداقل نیمی را پوشش دهد
        const idx2 = keys.findIndex((k, ki) => !used.has(ki) && set.filter(q => k.map[q.n]).length >= set.length / 2);
        if (idx2 >= 0) { used.add(idx2); kset = keys[idx2]; issues.push(`کلید مجموعه ${si + 1} ناقص است`); }
      }
      set.forEach(q => {
        const k = kset && kset.map[q.n];
        tests.push({ id: si ? si + 'x' + q.n : String(q.n), n: q.n, set: si, line: q.line, q: q.q, opts: q.opts, ans: k ? k.a : null, expl: k ? k.e : '' });
      });
      if (!kset) issues.push(`برای مجموعهٔ تست ${si + 1} کلید پیدا نشد`);
    });
    const dup = new Set(); const stableOccurrences = new Map();
    tests.forEach(t => {
      if (dup.has(t.id)) issues.push('شمارهٔ تکراری ' + t.id);
      dup.add(t.id);
      const base = stableHash(norm([t.q || '', ...(t.opts || [])].join('|')));
      const occurrence = (stableOccurrences.get(base) || 0) + 1;
      stableOccurrences.set(base, occurrence);
      t.legacyId = t.id;
      t.stableId = stableQuestionId(day, t, occurrence);
    });
    const cards = assignStableIds(day, parseCards(lines, headings), 'c', c => (c.front || '') + '|' + (c.back || ''));
    const goldTexts = parseGolds(lines, headings);
    const goldSeen = new Map();
    const golds = goldTexts.map((text, i) => {
      const base = stableHash(norm(text));
      const occurrence = (goldSeen.get(base) || 0) + 1;
      goldSeen.set(base, occurrence);
      return { text, legacyIndex: i, stableId: stableItemId('n', day, text, occurrence) };
    });
    // سازگاری نمایشی: golds رشته‌ای می‌ماند، شناسه‌ها در goldItems است.
    const goldItems = golds;
    const written = assignStableIds(day, parseWritten(lines, headings, day), 'w',
      w => [w.kind || '', w.title || '', w.prompt || ''].join('|'));
    const warn = (md.match(/\[(?:اجتهادی|تأییدنشده)[^\]]*\]/g) || []).length;
    return {
      day, title: h1 ? h1.text : '', subtitle: (headings.find(h => h.level > 1) || {}).text || '',
      headings, tests, cards, golds: goldItems.map(g => g.text), goldItems, written, warn, issues,
      counts: { tests: tests.length, keyed: tests.filter(t => t.ans).length, cards: cards.length, golds: golds.length, written: written.length },
    };
  }

  /* ---------- شماره و عنوان از نام فایل / متن ---------- */
  function dayFromName(name) {
    const m = /روز[_\s‌]*([0-9۰-۹]+)/.exec(name) || /day[-_ ]?(\d+)/i.exec(name);
    return m ? parseInt(digits(m[1]), 10) : null;
  }
  function dayFromText(md) {
    const m = /^#\s*روز\s*([0-9۰-۹]+)/m.exec(md);
    return m ? parseInt(digits(m[1]), 10) : null;
  }
  function shortTitle(heading, fileName) {
    let t = String(heading || '').replace(/^روز\s*[0-9۰-۹]+\s*[—–\-:،]*\s*/, '').replace(/^حقوق\s+(?:جزا|تجارت)\s*[:،—–\-]+\s*/, '').trim();
    if (/^(?:حقوق\s+تجارت\s*[،—–\-]*\s*)?روز\s*[0-9۰-۹]+\s*از\s*[0-9۰-۹]+\s*$/.test(t)) t = '';
    if (!t || /^روز\s*[^\d۰-۹\s]/.test(heading)) {
      if (fileName) t = fileName.replace(/\.md$/i, '').replace(/^روز[_\s]*[0-9۰-۹]+[_\s]*/, '').replace(/-\d+$/, '').replace(/_/g, ' ').trim();
    }
    return t || String(heading || '');
  }

  return { digits, norm, stripMd, getHeadings, parseDay, dayFromName, dayFromText, shortTitle, splitOptions, stableQuestionId, stableItemId, stableHash };
});
