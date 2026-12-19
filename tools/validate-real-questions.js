#!/usr/bin/env node
'use strict';
/* Validate the real-question preparation registry. This stage records
   provenance and mapping only; it does not inject questions into lessons. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const registryPath = path.join(root, 'data', 'real-questions', 'registry.json');
const ATTRIBUTION = new Set(['official', 'original', 'republication-complete', 'attributed-unverified']);
const TEXT_STATUS = new Set(['full', 'partial', 'needs-transcription', 'not-extracted']);
const MAPPING = new Set(['suggested', 'needs-topic-review', 'lesson-range-only', 'entered-main-day']);
const LESSONS = new Set(['civil', 'civil-procedure', 'commercial', 'criminal', 'criminal-procedure', 'registration-estates', 'bar-regulations']);

function validateRegistry(data) {
  const errors = [];
  if (!data || !data.meta || !Array.isArray(data.records)) {
    return ['registry must have meta and records[]'];
  }
  const ids = new Set();
  data.records.forEach((r, i) => {
    const at = 'records[' + i + ']';
    if (!r || typeof r !== 'object') { errors.push(at + ': not an object'); return; }
    for (const field of ['id', 'bar', 'period', 'lesson', 'questionNumber', 'topic', 'sourceUrlOrFile', 'attributionLevel', 'textStatus', 'mappingStatus', 'answerStatus', 'entryStatus']) {
      if (r[field] == null || String(r[field]).trim() === '') errors.push(at + ': missing ' + field);
    }
    if (ids.has(r.id)) errors.push(at + ': duplicate id ' + r.id);
    ids.add(r.id);
    if (!LESSONS.has(r.lesson)) errors.push(at + ': unknown lesson ' + r.lesson);
    if (!ATTRIBUTION.has(r.attributionLevel)) errors.push(at + ': unknown attribution ' + r.attributionLevel);
    if (!TEXT_STATUS.has(r.textStatus)) errors.push(at + ': unknown textStatus ' + r.textStatus);
    if (!MAPPING.has(r.mappingStatus)) errors.push(at + ': unknown mappingStatus ' + r.mappingStatus);
    if (r.answerStatus !== 'official-answer-not-found') errors.push(at + ': answerStatus must not claim an official answer');
    if (r.suggestedAppDays != null) {
      if (!Array.isArray(r.suggestedAppDays) || r.suggestedAppDays.some(d => !Number.isInteger(d) || d < 1 || d > 178)) {
        errors.push(at + ': suggestedAppDays must be day numbers 1-178');
      }
    }
    if (r.mappingStatus === 'suggested' && (!Array.isArray(r.suggestedAppDays) || !r.suggestedAppDays.length)) {
      errors.push(at + ': suggested mapping needs suggestedAppDays');
    }
    if (r.entryStatus === 'entered' && (!Number.isInteger(r.enteredDay) || r.enteredDay < 1 || r.enteredDay > 178)) {
      errors.push(at + ': entered record needs enteredDay 1-178');
    }
    if (r.entryStatus === 'entered' && r.textStatus !== 'full') {
      errors.push(at + ': only full text may be entered');
    }
    if (r.textFile) {
      const file = path.join(root, 'data', 'real-questions', r.textFile);
      if (!file.startsWith(path.join(root, 'data', 'real-questions') + path.sep)) errors.push(at + ': textFile escapes registry directory');
      else if (!fs.existsSync(file)) errors.push(at + ': textFile not found ' + r.textFile);
      else if (!fs.readFileSync(file, 'utf8').trim()) errors.push(at + ': textFile is empty');
    }
    if ((r.textStatus === 'full' || r.textStatus === 'partial') && !r.textFile) {
      errors.push(at + ': full/partial text needs textFile');
    }
  });
  return errors;
}

if (require.main === module) {
  const data = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  const errors = validateRegistry(data);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    const by = key => data.records.reduce((m, r) => ((m[r[key]] = (m[r[key]] || 0) + 1), m), {});
    console.log('Real-question registry valid: ' + data.records.length + ' records; lessons=' +
      JSON.stringify(by('lesson')) + '; attribution=' + JSON.stringify(by('attributionLevel')) +
      '; textStatus=' + JSON.stringify(by('textStatus')) + '.');
  }
}
module.exports = { validateRegistry, registryPath };
