/* history.js — هویت محتوایی سابقه و مهاجرت یک‌بارهٔ سوابق موقعیتی.
   قاعده: سابقه فقط وقتی به محتوای فعلی می‌چسبد که همان محتوا باشد؛
   سابقهٔ محتوای تغییرکرده حذف نمی‌شود، در S.archive نگه داشته می‌شود. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HistoryPure = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // لحظهٔ انتشار ارتقای روزهای ۱ تا ۶۱ (ادغام PR #14)؛ پاسخ پیش از آن روی محتوای قدیم بوده است.
  const UPGRADE_CUTOFF = Date.parse('2026-12-17T17:30:00Z');
  // شناسه‌های موقعیتی‌ای که در ارتقا محتوایشان عوض شد (مقایسهٔ baa1153 با نسخهٔ ارتقایافته).
  const LEGACY_CHANGED = {"q":{"1":["1","2","3","4","5"],"2":["1","2","3","4","5"],"3":["1","2","3","4","5"],"4":["1","2","3","4","5"],"5":["1","2","3","4","5"],"6":["1","2","3","4","5"],"7":["1","2","3","4","5"],"8":["1","2","4","5"],"9":["1","2","3","4","5"],"10":["1","2","3","4","5","6","7","8","10","11"],"11":["1","2","3","4","5"],"12":["1","2","3","4","5"],"13":["1","2","3","4","5"],"14":["1","2","3","4","5"],"15":["1","2","3","4","5"],"16":["1","2","4","5","6","7","8","9","10","11","12"],"17":["1","2","3","4","5"],"18":["1","2","3","4","5"],"19":["1","2","3","4","5"],"20":["1","2","3","4","5"],"21":["1","2","3","4","5"],"22":["1","2","3","4","5"],"23":["1","2","3","4","5"],"24":["1","2","3","4","5"],"25":["1","2","3","4","5"],"26":["1","2","3","4","5"],"27":["1","2","3","4","5"],"28":["1","2","3","4","5"],"29":["1","2","3","4","5"],"30":["1","2","3","4","5"],"31":["1","2","3","4","5"],"32":["1","2","3","4","5"],"33":["1","2","3","4","5"],"34":["1","2","3","4","5"],"35":["2","3","4","5"],"36":["1","2","3","4","5"],"37":["1","2","3","4","5"],"38":["1","2","3","4","5"],"39":["1","2","3","4","5","6","7","8"],"40":["1","2","3","4","5","6","7"],"41":["1","2","3","4","5","6","7","8"],"42":["1","2","3","4","5","6","7","8"],"43":["1","2","3","4","5"],"44":["1","2","3","4","5","6","7"],"45":["1","2","3","4","5","6"],"46":["1","2","3","4","5","6","7","8"],"47":["1","2","3","4","5","6","7"],"48":["1","2","3","4","5","6"],"49":["1","2","3","4","5","6"],"50":["1","2","3","4","5","6","7","8"],"51":["1","2","3","4","5","6","7"],"52":["2","3","4","5","6","7","8","9","10","11","12","13","14","15","17","18","19","20"],"53":["1","2","3","5","6","7","8","9","10","11","12","13","14","15","16"],"54":["2","3","4","5","6","7","8","9","10","11","12","14","15","16","17","18","19","20"],"55":["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18","20"],"56":["2","3","4","5","6","7","8","9","10","11","12","14","15","16","17","18","19","20"],"57":["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16"],"58":["1","2","3","4","5","6","8","9","10","11","12","13","14","15","16"],"59":["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16"],"60":["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16"],"61":["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16"]},"c":{"1":[0,1,2,3,4,5,6],"2":[0,1,2,3,4,5,6],"3":[0,1,2,3,4,5],"4":[0,1,2,3,4,5],"5":[0,1,2,3,4,5],"6":[0,1,2,3,4,5],"7":[0,1,2,3,4,5],"8":[0,1,2,3,4,5],"9":[0,1,2,3,4,5],"11":[0,1,2,3,4,5],"12":[0,1,2,3,4,5],"13":[0,1,2,3,4,5],"14":[0,1,2,3,4,5],"15":[0,1,2,3,4,5],"17":[0,1,2,3,4,5],"18":[0,1,2,3,4,5],"19":[0,1,2,3,4,5],"20":[0,1,2,3,4,5],"21":[0,1,2,3,4,5],"22":[0,1,2,3,4,5],"23":[0,1,2,3,4,5],"24":[0,1,2,3,4,5],"25":[0,1,2,3,4,5],"26":[0,1,2,3,4,5],"27":[0,1,2,3,4,5],"28":[0,1,2,3,4,5],"29":[0,1,2,3,4,5],"30":[0,1,2,3,4,5],"31":[0,1,2,3,4,5],"32":[0,1,2,3,4,5],"33":[0,1,2,3,4,5],"34":[0,1,2,3,4,5],"35":[0,1,2,3,4,5],"36":[0,1,2,3,4,5],"37":[0,1,2,3,4,5],"38":[0,1,2,3,4,5],"39":[0,1,2,3,4,5,6],"40":[0,1,2,3,4,5],"41":[0,1,2,3,4,5],"42":[0,1,2,3,4,5],"43":[0,1,2,3,4,5],"44":[0,1,2,3,4,5],"45":[0,1,2,3,4,5],"46":[0,1,2,3,4,5],"47":[0,1,2,3,4,5],"48":[0,1,2,3,4,5],"49":[0,1,2,3,4,5],"50":[0,1,2,3,4,5],"51":[0,1,2,3,4,5],"52":[0,1,2,3,4,5,6],"53":[0,1,2,3,4,5,6],"54":[0,1,2,3,4,5,6],"55":[0,1,2,3,4,5,6],"56":[0,1,2,3,4,5,6]},"n":{},"w":{"1":[0],"2":[0],"3":[0],"4":[0],"5":[0],"6":[0],"7":[0],"8":[0],"9":[0],"11":[0],"12":[0],"13":[0],"14":[0],"15":[0],"17":[0],"18":[0],"19":[0],"20":[0],"21":[0],"22":[0],"23":[0],"24":[0],"25":[0],"26":[0],"27":[0],"28":[0],"29":[0],"30":[0],"31":[0],"32":[0],"33":[0],"34":[0],"35":[0],"36":[0],"37":[0],"38":[0],"39":[0,1],"40":[0],"41":[0],"42":[0],"43":[0,1],"44":[0],"45":[0],"46":[0],"47":[0],"48":[0],"49":[0],"50":[0],"51":[0],"52":[0],"53":[0],"54":[0],"55":[0],"56":[0]}};
  const AFFECTED_TOPICS = ['civil.contracts-named', 'civil.obligations-discharge', 'civil.unauthorized-transaction'];

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function ensureArchive(S) {
    if (!isObj(S.archive)) S.archive = { v: 1, att: {}, rev: {}, wr: {}, topics: {}, reviewQueues: [] };
    for (const k of ['att', 'rev', 'wr', 'topics']) if (!isObj(S.archive[k])) S.archive[k] = {};
    if (!Array.isArray(S.archive.reviewQueues)) S.archive.reviewQueues = [];
    if (!Array.isArray(S.archive.learning)) S.archive.learning = [];
    return S.archive;
  }

  /* شروع تازه: کل صف فعال مرور، با زمان و دلیل، در یک ورودی جدا بایگانی می‌شود.
     ورودی جدا لازم است تا شروع تازهٔ بعدی همان کلیدها را روی بایگانی قبلی ننویسد.
     صف خالی ورودی تازه نمی‌سازد؛ پس فشردن دوبارهٔ شروع تازه تکراری و مخرب نیست. */
  function archiveReviewQueue(input, meta) {
    const S = isObj(input) ? input : {};
    const m = isObj(meta) ? meta : {};
    const archive = ensureArchive(S);
    const active = isObj(S.rev) ? S.rev : {};
    const keys = Object.keys(active);
    const archivedAt = m.archivedAt || Date.now();
    if (keys.length) {
      archive.reviewQueues.push({
        v: 1,
        archivedAt,
        reason: m.reason || 'fresh-restart',
        start: m.start || null,
        exam: m.exam || null,
        count: keys.length,
        items: clone(active),
      });
    }
    const L = isObj(S.learning) ? S.learning : null;
    const hasLearning = L && ((isObj(L.sessions) && Object.keys(L.sessions).length) || (Array.isArray(L.reviewLog) && L.reviewLog.length) ||
      (isObj(L.wellbeing) && Object.keys(L.wellbeing).length) || (isObj(L.minimumDays) && Object.keys(L.minimumDays).length) ||
      (isObj(L.reserveOverrides) && Object.keys(L.reserveOverrides).length) || (Array.isArray(L.mixed) && L.mixed.length));
    if (hasLearning) archive.learning.push({ v: 1, archivedAt, reason: m.reason || 'fresh-restart', start: m.start || null, exam: m.exam || null, state: clone(L) });
    S.learning = { v: 1, sessions: {}, reviewLog: [], wellbeing: {}, minimumDays: {}, reserveOverrides: {}, mixed: [] };
    S.rev = {};
    // تعطیلی، وضعیت زمان‌بندی همان صف قبلی است؛ اگر بماند، مرورهای تازهٔ بعد از شروع هم پنهان می‌شوند.
    S.holiday = null;
    // سقف مرور امروز نباید مرورهای پیش از شروع تازه را از صف تازه کم کند.
    if (m.today) {
      const act = isObj(S.act) && isObj(S.act[m.today]) ? S.act[m.today] : {};
      S.reviewCapBaseline = { date: m.today, count: Math.max(0, +act.v || 0), archivedAt };
    }
    return keys.length;
  }

  // تست‌هایی که صورت/گزینه‌شان در اصلاح کیفیت عوض شده است؛ سابقه هویت قدیم
  // به تست تازه نمی‌چسبد و با نشانی جایگزین، قابل بازیابی بایگانی می‌شود.
  const SUPERSEDED_QUESTIONS = {"3":{"qv1-003-1ry6sah":"qv1-003-1q5pt0k","qv1-003-1dsvvez":"qv1-003-nup1s7","qv1-003-moqy3z":"qv1-003-11t0t7r","qv1-003-12o3dug":"qv1-003-ketqx1","qv1-003-1sa0m1y":"qv1-003-v0aerm","qv1-003-qp55p8":"qv1-003-13wr3zg","qv1-003-1g3r8jf":"qv1-003-k773wm","qv1-003-rqhn2p":"qv1-003-1aa6xih"},"62":{"qv1-062-6f8cvd":"qv1-062-1w7pk4p","qv1-062-1wk5slt":"qv1-062-2390fo","qv1-062-twcfkt":"qv1-062-gip7ym","qv1-062-1xhhidl":"qv1-062-uiy7y6","qv1-062-1w0tklr":"qv1-062-tw7xo8","qv1-062-9wje49":"qv1-062-17qyacg","qv1-062-1124rrc":"qv1-062-14eze8k","qv1-062-bowfvg":"qv1-062-4dl6su","qv1-062-1a51v6d":"qv1-062-w1uwfl","qv1-062-1iju6bs":"qv1-062-1fy34cb","qv1-062-okewu1":"qv1-062-1bimdju","qv1-062-1mhkjla":"qv1-062-cb4mbe"},"84":{"qv1-084-1jww2kg":"qv1-084-15ve7jm","qv1-084-1ni7ebg":"qv1-084-1cfxyn0","qv1-084-cqa0hq":"qv1-084-17vswmz","qv1-084-lkzchz":"qv1-084-lq681x","qv1-084-fdt3dg":"qv1-084-10yrs06","qv1-084-bwthbs":"qv1-084-49cw1p","qv1-084-kqmla7":"qv1-084-ea71ro","qv1-084-1bphrxl":"qv1-084-75mwkl","qv1-084-tcs7tv":"qv1-084-10cig6r","qv1-084-10fw9sc":"qv1-084-1fw00vn","qv1-084-5susal":"qv1-084-9e9sgu","qv1-084-12k97hj":"qv1-084-5cq1dw"}};

  function archiveSupersededQuestions(input, now) {
    const S = isObj(input) ? input : {};
    if (!isObj(S.att)) S.att = {};
    if (!isObj(S.rev)) S.rev = {};
    ensureArchive(S);
    const report = { attArchived: 0, revArchived: 0 };
    for (const day of Object.keys(SUPERSEDED_QUESTIONS)) {
      const A = isObj(S.att[day]) ? S.att[day] : null;
      if (!A) continue;
      for (const oldId of Object.keys(SUPERSEDED_QUESTIONS[day])) {
        if (!Object.prototype.hasOwnProperty.call(A, oldId)) continue;
        const bucket = (S.archive.att[day] = S.archive.att[day] || {});
        if (!Object.prototype.hasOwnProperty.call(bucket, oldId)) {
          bucket[oldId] = { record: A[oldId], supersededBy: SUPERSEDED_QUESTIONS[day][oldId],
            reason: 'test-quality-rewrite', archivedAt: now || Date.now() };
        }
        delete A[oldId];
        report.attArchived++;
      }
    }
    for (const day of Object.keys(SUPERSEDED_QUESTIONS)) {
      for (const oldId of Object.keys(SUPERSEDED_QUESTIONS[day])) {
        const key = 'q:' + oldId;
        if (!Object.prototype.hasOwnProperty.call(S.rev, key)) continue;
        if (!Object.prototype.hasOwnProperty.call(S.archive.rev, key)) {
          S.archive.rev[key] = { item: S.rev[key], supersededBy: SUPERSEDED_QUESTIONS[day][oldId],
            reason: 'test-quality-rewrite', archivedAt: now || Date.now() };
        }
        delete S.rev[key];
        report.revArchived++;
      }
    }
    return report;
  }

  function changedSet(kind, day) {
    const list = (LEGACY_CHANGED[kind] || {})[day] || [];
    return new Set(list.map(String));
  }

  /* parsedByDay: {day: parsed} برای روزهایی که سابقه دارند.
     خروجی: {state, report}؛ idempotent است و روی حالت مهاجرتشده دوباره کاری نمی‌کند. */
  function migrateState(input, parsedByDay, now) {
    const S = isObj(input) ? input : {};
    const report = { attKept: 0, attArchived: 0, revKept: 0, revArchived: 0, wrKept: 0, wrArchived: 0 };
    if (S.historyV >= 2) return { state: S, report };
    if (!isObj(S.att)) S.att = {};
    if (!isObj(S.rev)) S.rev = {};
    if (!isObj(S.wr)) S.wr = {};
    ensureArchive(S);

    // --- تست‌ها: کلید موقعیتی -> stableId، یا بایگانی اگر محتوا عوض شده و پاسخ پیش از ارتقاست
    for (const day of Object.keys(S.att)) {
      const A = S.att[day]; if (!isObj(A)) { delete S.att[day]; continue; }
      const parsed = parsedByDay && parsedByDay[day];
      const byLegacy = new Map(((parsed && parsed.tests) || []).map(t => [String(t.id), t]));
      const changed = changedSet('q', day);
      const next = {};
      for (const id of Object.keys(A)) {
        const rec = A[id];
        if (/^qv1-/.test(id)) { next[id] = rec; report.attKept++; continue; }
        const t = byLegacy.get(String(id));
        const firstTs = rec && rec.f && +rec.f.ts;
        const preUpgrade = !firstTs || firstTs < UPGRADE_CUTOFF;
        if (!t || (changed.has(String(id)) && preUpgrade)) {
          (S.archive.att[day] = S.archive.att[day] || {})[id] = rec;
          report.attArchived++;
        } else {
          rec.legacyId = String(id);
          if (next[t.stableId]) {
            // دو رکورد برای یک سؤال: قدیمی‌تر را بایگانی کن تا چیزی گم نشود
            (S.archive.att[day] = S.archive.att[day] || {})[id + ':dup'] = rec;
            report.attArchived++;
          } else { next[t.stableId] = rec; report.attKept++; }
        }
      }
      S.att[day] = next;
    }

    // --- مرور: q/c/n/w موقعیتی -> کلید محتوایی، یا بایگانی
    const revNext = {};
    for (const key of Object.keys(S.rev)) {
      const item = S.rev[key];
      if (!isObj(item)) continue;
      if (/^[qcnw]:[qcnw]v1-/.test(key) || item.t === 's') {
        revNext[key] = item; report.revKept++; continue;
      }
      const day = item.day;
      const parsed = parsedByDay && parsedByDay[day];
      let stable = null, wasChanged = false;
      if (item.t === 'q' && parsed) {
        const t = (parsed.tests || []).find(x => String(x.id) === String(item.ref));
        if (t) stable = t.stableId;
        wasChanged = changedSet('q', day).has(String(item.ref));
      } else if (item.t === 'c' && parsed) {
        const c = (parsed.cards || [])[item.ref];
        if (c) stable = c.stableId;
        wasChanged = changedSet('c', day).has(String(item.ref));
      } else if (item.t === 'n' && parsed) {
        const g = (parsed.goldItems || [])[item.ref];
        if (g) stable = g.stableId;
        wasChanged = changedSet('n', day).has(String(item.ref));
      } else if (item.t === 'w' && parsed) {
        const w = (parsed.written || []).find(x => x.id === item.ref);
        if (w) stable = w.stableId;
        const idx = String(item.ref || '').split(':w')[1];
        wasChanged = changedSet('w', day).has(String(idx));
      }
      // مرور زمان پاسخ ندارد؛ برای محتوای تغییرکردهٔ روزهای ارتقایافته بایگانی امن‌تر است.
      if (!stable || wasChanged) {
        S.archive.rev[key] = item; report.revArchived++;
      } else {
        const nk = item.t + ':' + stable;
        item.legacyRef = item.ref; item.ref = stable;
        if (revNext[nk]) { S.archive.rev[key + ':dup'] = item; report.revArchived++; }
        else { revNext[nk] = item; report.revKept++; }
      }
    }
    S.rev = revNext;

    // --- نوشتن: day:wN -> stableId، یا بایگانی
    const wrNext = {};
    for (const id of Object.keys(S.wr)) {
      const rec = S.wr[id];
      if (/^wv1-/.test(id)) { wrNext[id] = rec; report.wrKept++; continue; }
      const m = /^(\d+):w(\d+)$/.exec(id);
      const day = m && m[1], idx = m && m[2];
      const parsed = day && parsedByDay && parsedByDay[day];
      const w = parsed && (parsed.written || []).find(x => x.id === id);
      const lastTs = rec && Array.isArray(rec.hist) && rec.hist.length ? +rec.hist[rec.hist.length - 1].ts : 0;
      const preUpgrade = !lastTs || lastTs < UPGRADE_CUTOFF;
      if (!w || (changedSet('w', day).has(String(idx)) && preUpgrade)) {
        S.archive.wr[id] = rec; report.wrArchived++;
      } else {
        rec.legacyId = id;
        if (wrNext[w.stableId]) { S.archive.wr[id + ':dup'] = rec; report.wrArchived++; }
        else { wrNext[w.stableId] = rec; report.wrKept++; }
      }
    }
    S.wr = wrNext;

    S.historyV = 2;
    S.archive.migratedAt = now || Date.now();
    S.archive.report = report;
    return { state: S, report };
  }

  /* آمار مبحث‌های روز ۲۰ و ۲۱ با نگاشت خراب جمع شده بود؛ بایگانی و از صفر شمرده می‌شود. */
  function migrateTopicState(topicState, archive) {
    const ts = isObj(topicState) ? topicState : { schemaVersion: 1, topics: {} };
    if (!isObj(ts.topics)) ts.topics = {};
    if (ts.historyV >= 2) return ts;
    if (archive && isObj(archive)) {
      if (!isObj(archive.topics)) archive.topics = {};
      AFFECTED_TOPICS.forEach(id => {
        const t = ts.topics[id];
        if (t && (t.attempts || t.correct)) {
          archive.topics[id] = { attempts: t.attempts || 0, correct: t.correct || 0, lastAttemptAt: t.lastAttemptAt || null, reason: 'topic-mapping-fix' };
          t.attempts = 0; t.correct = 0;
        }
      });
    }
    ts.historyV = 2;
    return ts;
  }

  return { migrateState, migrateTopicState, archiveReviewQueue, archiveSupersededQuestions, ensureArchive, LEGACY_CHANGED, SUPERSEDED_QUESTIONS, UPGRADE_CUTOFF, AFFECTED_TOPICS };
});
