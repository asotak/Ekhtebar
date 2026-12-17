/* topics.js — زیرساخت نسخه‌دار لایه موضوعی؛ بدون تغییر در داده‌های روزانه */
(function (root) {
  'use strict';
  const manifest = root.__EK_TOPICS || { schemaVersion: 1, topics: [] };

  function validate(data, options) {
    options = options || {};
    const errors = [], warnings = [];
    if (!data || data.schemaVersion !== 1 || !Array.isArray(data.topics)) {
      return { valid: false, errors: ['ساختار manifest یا schemaVersion نامعتبر است'], warnings, resolved: [] };
    }
    const ids = new Set();
    const byId = new Map(data.topics.map(t => [t && t.id, t]));
    const courses = new Set((options.courses || []).map(c => c.id));
    const days = new Set(options.days || []);
    const resolved = [];

    data.topics.forEach((topic, index) => {
      const label = 'topics[' + index + ']';
      if (!topic || typeof topic !== 'object') { errors.push(label + ': مبحث نامعتبر'); return; }
      if (!/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(topic.id || '')) errors.push(label + ': شناسه باید لاتین و پایدار باشد');
      if (ids.has(topic.id)) errors.push(label + ': شناسه تکراری ' + topic.id);
      ids.add(topic.id);
      if (!String(topic.title || '').trim()) errors.push(label + ': عنوان خالی است');
      if (topic.courseId && courses.size && !courses.has(topic.courseId)) errors.push(label + ': درس ناشناخته ' + topic.courseId);
      if (topic.parentId && !byId.has(topic.parentId)) errors.push(label + ': والد پیدا نشد ' + topic.parentId);
      if (!Array.isArray(topic.sources)) errors.push(label + ': sources باید آرایه باشد');
      else if (!topic.sources.length && topic.kind !== 'course') warnings.push(label + ': هنوز منبعی متصل نشده است');
      else topic.sources.forEach((source, si) => {
        if (!source || !Number.isInteger(source.day) || source.day < 1) { errors.push(label + '.sources[' + si + ']: شماره روز نامعتبر'); return; }
        if (days.size && !days.has(source.day)) { errors.push(label + '.sources[' + si + ']: روز ' + source.day + ' در دسترس نیست'); return; }
        if (!String(source.heading || '').trim()) { errors.push(label + '.sources[' + si + ']: عنوان سرتیتر خالی است'); return; }
        if (source.headingOccurrence != null && (!Number.isInteger(source.headingOccurrence) || source.headingOccurrence < 1)) errors.push(label + '.sources[' + si + ']: headingOccurrence باید عدد مثبت باشد');
      });
      if (topic.questionRefs != null && !Array.isArray(topic.questionRefs)) errors.push(label + ': questionRefs باید آرایه باشد');
      else if (Array.isArray(topic.questionRefs)) {
        const seenRefs = new Set();
        topic.questionRefs.forEach((ref, ri) => {
          if (!ref || !Number.isInteger(ref.day) || ref.day < 1 || ref.id == null || String(ref.id) === '') {
            errors.push(label + '.questionRefs[' + ri + ']: ارجاع تست نامعتبر'); return;
          }
          const k = ref.day + ':' + ref.id;
          if (seenRefs.has(k)) errors.push(label + '.questionRefs[' + ri + ']: ارجاع تکراری ' + k);
          seenRefs.add(k);
        });
      }
    });

    data.topics.forEach(topic => {
      if (!topic || !topic.id) return;
      const seen = new Set([topic.id]); let parent = topic.parentId;
      while (parent) {
        if (seen.has(parent)) { errors.push('چرخه در سلسله‌مراتب مبحث: ' + topic.id); break; }
        seen.add(parent); const p = byId.get(parent); parent = p && p.parentId;
      }
    });
    return { valid: errors.length === 0, errors, warnings, resolved };
  }

  function resolveSource(md, day, source) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const headings = root.Parser.getHeadings(lines);
    const matches = headings.filter(h => root.Parser.norm(h.text) === root.Parser.norm(source.heading));
    const occurrence = source.headingOccurrence || 1;
    const heading = matches[occurrence - 1];
    if (!heading) return { valid: false, day, heading: source.heading, reason: matches.length ? 'شماره تکرار سرتیتر پیدا نشد' : 'سرتیتر پیدا نشد' };
    let end = lines.length;
    for (const next of headings) if (next.line > heading.line && next.level <= heading.level) { end = next.line; break; }
    return { valid: true, day, heading: heading.text, lineStart: heading.line + 1, lineEnd: end, text: lines.slice(heading.line + 1, end).join('\n') };
  }

  function collectQuestions(topic, parsedByDay, data) {
    const out = [], seen = new Set();
    const sourceManifest = data || manifest;
    const ownersByDay = new Map();
    (sourceManifest.topics || []).filter(t => t && t.kind === 'topic').forEach(t => {
      (t.sources || []).forEach(source => {
        if (!ownersByDay.has(source.day)) ownersByDay.set(source.day, new Set());
        ownersByDay.get(source.day).add(t.id);
      });
    });
    const explicitRefs = Array.isArray(topic && topic.questionRefs) ? topic.questionRefs : [];
    (topic && topic.sources || []).forEach(source => {
      const parsed = parsedByDay[source.day];
      if (!parsed || !Array.isArray(parsed.tests)) return;
      const owners = ownersByDay.get(source.day);
      const isOnlyTopicForDay = !!(owners && owners.size === 1 && owners.has(topic.id));
      parsed.tests.forEach(question => {
        if (!question.ans || !Number.isInteger(question.line)) return;
        const inSourceRange = question.line >= source.lineStart && question.line < source.lineEnd;
        const explicitlyReferenced = explicitRefs.some(ref => ref && ref.day === source.day &&
          [question.id, question.legacyId, question.stableId].some(id => id != null && String(id) === String(ref.id)));
        // روز مشترک میان چند مبحث: فقط تخصیص صریح معتبر است؛ بازهٔ سرتیتر نباید تست مبحث دیگر را ببلعد.
        if (owners && owners.size > 1) { if (!explicitlyReferenced) return; }
        else if (!inSourceRange && !explicitlyReferenced && !isOnlyTopicForDay) return;
        const key = source.day + ':' + question.id;
        if (seen.has(key)) return;
        seen.add(key); out.push(Object.assign({ day: source.day }, question));
      });
    });
    return out;
  }

  function resolve(data, getMarkdown) {
    const output = [], errors = [];
    (data && data.topics || []).forEach(topic => {
      const sources = [];
      (topic.sources || []).forEach(source => {
        const md = getMarkdown(source.day);
        const result = resolveSource(md, source.day, source);
        if (!result.valid) errors.push({ topicId: topic.id, ...result });
        else sources.push(result);
      });
      output.push({ id: topic.id, title: topic.title, courseId: topic.courseId, parentId: topic.parentId || null, sources });
    });
    return { topics: output, errors };
  }

  root.__EK_TOPICS = manifest;
  root.TopicLayer = { schemaVersion: 1, manifest, validate, resolveSource, resolve, collectQuestions };
})(typeof window !== 'undefined' ? window : globalThis);
