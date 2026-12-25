/* topic-ui.js — تجربهٔ مطالعه و آزمون مستقل هر مبحث */
(function () {
  'use strict';
  const { h, fa } = App;
  const manifest = window.TopicLayer && window.TopicLayer.manifest;
  async function allTopics() {
    const topics = (manifest && manifest.topics || []).slice();
    const coveredDays = new Set();
    topics.filter(t => t.kind === 'topic').forEach(t => (t.sources || []).forEach(s => coveredDays.add(s.day)));
    for (const day of App.days()) {
      if (coveredDays.has(day)) continue;
      const md = await App.getMd(day);
      const headings = window.Parser.getHeadings(md.split('\n'));
      if (!headings.length) continue;
      const meta = App.metaOf(day) || {};
      topics.push({ id: 'day.' + App.pad3(day), title: meta.title || headings[0].text, courseId: App.courseOf(day), kind: 'topic', generated: true, sources: [{ day, heading: headings[0].text }] });
    }
    return topics;
  }
  async function findTopic(id) { return (await allTopics()).find(t => t.id === id && t.kind !== 'course') || null; }
  function progressOf(id) {
    const all = App.topicState || (App.topicState = { schemaVersion: 1, topics: {} });
    return all.topics[id] || (all.topics[id] = { attempts: 0, correct: 0, readAt: 0 });
  }
  async function resolveTopic(topic) {
    const resolved = Object.assign({}, topic, { sources: [] });
    for (const source of topic.sources || []) {
      const md = await App.getMd(source.day);
      const result = window.TopicLayer.resolveSource(md, source.day, source);
      if (!result.valid) throw new Error('ارجاع منبع روز ' + fa(source.day) + ' پیدا نشد: ' + result.reason);
      resolved.sources.push(Object.assign({}, source, result));
    }
    return resolved;
  }
  async function questionsFor(topic) {
    const parsedByDay = {};
    for (const source of topic.sources || []) parsedByDay[source.day] = await App.getParsed(source.day);
    return window.TopicLayer.collectQuestions(topic, parsedByDay);
  }
  App.view.topicsIndex = async function (el, params) {
    const cid = params[0] || '';
    el.append(h('h1', { class: 'ph' }, 'مطالعهٔ موضوعی'), h('div', { class: 'loading' }, 'در حال آماده‌سازی فهرست مباحث…'));
    const topics = await allTopics();
    el.innerHTML = '';
    const checked = window.TopicLayer.validate(manifest, { courses: App.COURSES, days: App.days() });
    el.append(h('h1', { class: 'ph' }, 'مطالعهٔ موضوعی'),
      h('p', { class: 'mut' }, 'هر مبحث صفحهٔ مطالعه، آزمون و سابقهٔ پیشرفت مستقل دارد. مسیر مطالعهٔ روزانه همچنان جداگانه حفظ شده است.'));
    if (!checked.valid) { el.append(h('div', { class: 'empty' }, 'فهرست مباحث نیاز به اصلاح دارد: ' + checked.errors.join('؛ '), h('a', { class: 'btn sm', href: '#/lib' }, 'درس‌ها'), h('a', { class: 'btn sm', href: '#/' }, '⌂ خانه'))); return; }
    const courses = App.COURSES.filter(c => topics.some(t => t.courseId === c.id && t.kind === 'topic') || c.from > 0);
    const chips = h('div', { class: 'chips' }, h('a', { class: 'chip' + (!cid ? ' on' : ''), href: '#/topics' }, 'همهٔ دروس'));
    courses.forEach(c => chips.append(h('a', { class: 'chip' + (cid === c.id ? ' on' : ''), href: '#/topics/' + c.id }, c.name)));
    el.append(chips);
    const box = h('div'); el.append(box);
    courses.filter(c => !cid || c.id === cid).forEach(course => {
      const items = topics.filter(t => t.courseId === course.id && t.kind === 'topic' && t.sources && t.sources.length);
      if (!items.length) {
        if (course.from > 0) box.append(h('div', { class: 'card' }, h('b', null, course.name),
          h('p', { class: 'mut' }, 'محتوای این درس هنوز وارد نشده است. با افزودن روزهای جدید، مباحث آن پس از تعریف منبع معتبر در این فهرست ظاهر می‌شوند.')));
        return;
      }
      const read = items.filter(t => progressOf(t.id).readAt).length;
      box.append(h('div', { class: 'row sb' },
        h('h2', { class: 'gh' }, h('span', { class: 'dot', style: 'background:' + course.c }), course.name,
          h('span', { class: 'mut' }, ' · ' + fa(read) + '/' + fa(items.length) + ' مطالعه‌شده')),
        h('span', { class: 'badge' }, fa(items.length) + ' مبحث')));
      const itemIds = new Set(items.map(t => t.id));
      const children = new Map();
      items.forEach(topic => {
        const parent = itemIds.has(topic.parentId) ? topic.parentId : '';
        if (!children.has(parent)) children.set(parent, []);
        children.get(parent).push(topic);
      });
      const renderTopic = (topic, depth) => {
        const p = progressOf(topic.id), days = [...new Set(topic.sources.map(s => s.day))];
        const accuracy = p.attempts ? Math.round((p.correct || 0) / p.attempts * 100) : null;
        const row = h('div', { class: 'li big', style: depth ? 'padding-right:' + Math.min(depth * 18, 54) + 'px;border-right:2px solid var(--line)' : '' },
          h('a', { class: 'lt', href: '#/topic/' + encodeURIComponent(topic.id), style: 'text-decoration:none' },
            h('b', null, topic.title),
            h('small', null, 'روز ' + days.map(fa).join('، ') + ' · منبع در ' + fa(days.length) + ' روز')),
          h('span', { class: 'dbadges' }, p.readAt ? h('span', { class: 'badge ok' }, 'مطالعه‌شده') : null,
            accuracy == null ? null : h('span', { class: 'badge' }, fa(accuracy) + '٪')));
        box.append(row);
        (children.get(topic.id) || []).forEach(child => renderTopic(child, depth + 1));
      };
      (children.get('') || []).forEach(topic => renderTopic(topic, 0));
    });
    if (!box.children.length) box.append(h('div', { class: 'empty' }, cid && !App.COURSES.some(c => c.id === cid) ? 'چنین درسی نیست.' : 'مبحثی برای نمایش وجود ندارد.', h('a', { class: 'btn sm', href: '#/topics' }, 'همهٔ مباحث')));
  };
  App.view.topic = async function (el, params) {
    let id = ''; try { id = decodeURIComponent(params[0] || ''); } catch (e) { id = ''; } const topic = await findTopic(id);
    if (!topic) { el.append(h('div', { class: 'empty' }, 'این مبحث در فهرست ثبت نشده است.', h('a', { href: '#/topics' }, ' بازگشت به مباحث'))); return; }
    el.append(h('div', { class: 'loading' }, 'در حال آماده‌سازی مبحث…'));
    let resolved;
    try { resolved = await resolveTopic(topic); }
    catch (e) { el.innerHTML = ''; el.append(h('div', { class: 'empty' }, e.message, h('a', { href: '#/topics' }, ' بازگشت'))); return; }
    const p = progressOf(id); el.innerHTML = '';
    el.append(h('a', { class: 'mut', href: '#/topics/' + topic.courseId }, '‹ ' + App.course(topic.courseId).name),
      h('h1', { class: 'ph' }, topic.title),
      h('p', { class: 'mut' }, 'منبع: ' + resolved.sources.map(s => 'روز ' + fa(s.day)).join(' · ')));
    const questions = await questionsFor(resolved);
    el.append(h('div', { class: 'card' },
      h('div', { class: 'row sb' }, h('b', null, 'پیشرفت این مبحث'), h('span', { class: 'badge' }, p.readAt ? 'مطالعه‌شده' : 'مطالعه‌نشده')),
      h('p', { class: 'mut' }, 'تعداد پاسخ‌ها: ' + fa(p.attempts || 0) + ' · پاسخ درست: ' + fa(p.correct || 0)),
      h('div', { class: 'row' },
        h('button', { class: 'btn pri', onclick: async () => { p.readAt = Date.now(); await App.saveTopicState(); App.toast('مطالعهٔ مبحث ثبت شد'); App.route(true); } }, p.readAt ? 'ثبت مطالعهٔ دوباره' : 'علامت‌گذاری به‌عنوان مطالعه‌شده'),
        h('a', { class: 'btn', href: '#/topic-quiz/' + encodeURIComponent(id) }, 'آزمون این مبحث · ' + fa(questions.length)))));
    resolved.sources.forEach(source => {
      el.append(h('div', { class: 'card sm' }, h('a', { class: 'mut', href: '#/day/' + source.day }, 'مشاهدهٔ روز اصلی ' + fa(source.day))));
      if (App.realAnswerDisclaimer && /سؤال.?های واقعی|سوال.?های واقعی|سؤالات واقعی|سوالات واقعی/.test(source.text)) el.append(h('div', { class: 'card sm exam-note' }, App.realAnswerDisclaimer()));
      const article = h('article', { class: 'md card' }); article.innerHTML = App.mdToHtml(source.text);
      if (App.applyTopicAnnotations) App.applyTopicAnnotations(article, source.day);
      const tools = h('div', { class: 'row c' },
        h('button', { class: 'btn sm', onclick: () => { if (!App.addTopicAnnotation || !App.addTopicAnnotation(article, source.day, false, () => App.route(true))) App.toast('ابتدا بخشی از متن همین مبحث را انتخاب کن'); } }, 'هایلایت متن انتخاب‌شده'),
        h('button', { class: 'btn sm', onclick: () => { if (!App.addTopicAnnotation || !App.addTopicAnnotation(article, source.day, true, () => App.route(true))) App.toast('ابتدا بخشی از متن همین مبحث را انتخاب کن'); } }, 'یادداشت روی متن انتخاب‌شده'));
      el.append(article, tools);
    });
  };
  App.view.topicQuiz = async function (el, params) {
    let id = ''; try { id = decodeURIComponent(params[0] || ''); } catch (e) { id = ''; }
    el.append(h('div', { class: 'loading' }, 'در حال آماده‌سازی آزمون مبحث…'));
    const topic = await findTopic(id);
    el.innerHTML = '';
    if (!topic) { el.append(h('div', { class: 'empty' }, 'این مبحث پیدا نشد.', h('a', { href: '#/topics' }, ' بازگشت'))); return; }
    el.append(h('h1', { class: 'ph' }, 'آزمون مبحث · ' + topic.title),
      h('p', { class: 'mut' }, 'فقط تست‌هایی انتخاب می‌شوند که در محدودهٔ منبع همین مبحث قرار دارند.'));
    let resolved, qs;
    try { resolved = await resolveTopic(topic); qs = await questionsFor(resolved); }
    catch (e) { el.append(h('div', { class: 'empty' }, e.message, h('a', { class: 'btn sm', href: '#/topic/' + encodeURIComponent(id) }, 'بازگشت به مبحث'), h('a', { class: 'btn sm', href: '#/topics' }, 'همهٔ مباحث'))); return; }
    if (!qs.length) { el.append(h('div', { class: 'empty' }, 'در محدودهٔ منبع این مبحث تستِ دارای کلید پاسخ پیدا نشد.',
      h('a', { href: '#/topic/' + encodeURIComponent(id) }, ' بازگشت به مطالعهٔ مبحث'))); return; }
    const modeSelect = h('select', null, h('option', { value: 'practice' }, 'تمرین با پاسخ فوری'), h('option', { value: 'exam' }, 'آزمون زمان‌دار'));
    const minutes = h('input', { type: 'number', min: 1, max: 180, value: Math.max(5, Math.round(qs.length * 1.25)) });
    let shuffle = false;
    const sh = h('label', { class: 'chk' }, h('input', { type: 'checkbox', onchange: ev => { shuffle = ev.target.checked; } }), ' ترتیب سؤال‌ها تصادفی');
    const resume = App.quizResumeCard && App.quizResumeCard(); if (resume) el.append(resume);
    el.append(h('div', { class: 'card' },
      h('p', null, h('b', null, fa(qs.length) + ' سؤال معتبر'), ' · از ' + fa(new Set(qs.map(q => q.day)).size) + ' روز'),
      h('label', { class: 'fld' }, 'نوع آزمون', modeSelect), h('label', { class: 'fld' }, 'مدت آزمون (دقیقه)', minutes), sh,
      h('button', { class: 'btn pri lg', onclick: () => {
        const pool = qs.slice(); if (shuffle) pool.sort(() => Math.random() - 0.5);
        App.runQuiz(el, pool, { mode: modeSelect.value, minutes: Math.max(1, +minutes.value || 1), title: 'آزمون مبحث · ' + topic.title, topicId: id, kind: 'topic' });
      } }, 'شروع آزمون')));
  };
})();
