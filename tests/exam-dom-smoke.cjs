'use strict';
/* Headless DOM smoke: renders the real exam views against real content without a browser.
   Run: node tests/exam-dom-smoke.cjs   (tests/web-smoke.cjs still covers the real browser when Playwright exists) */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const ROOT = process.argv[2] || path.join(__dirname, '..');

class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {};
    this.style = { setProperty() {} }; this.dataset = {}; this.listeners = {};
    this._text = ''; this._html = ''; this._value = undefined; this.checked = false;
    this.className = ''; this.parentNode = null; this.nodeType = 1;
    const self = this;
    this.classList = {
      add: (...c) => { self.className = [...new Set((self.className + ' ' + c.join(' ')).trim().split(/\s+/).filter(Boolean))].join(' '); },
      remove: (...c) => { self.className = self.className.split(/\s+/).filter(x => x && !c.includes(x)).join(' '); },
      toggle: (c, on) => { if (on === undefined) on = !self.classList.contains(c); on ? self.classList.add(c) : self.classList.remove(c); },
      contains: c => self.className.split(/\s+/).includes(c),
    };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this._value = String(v); if (k === 'checked') this.checked = true; if (k === 'selected') this.selected = true; if (k === 'id') this.id = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  removeEventListener() {}
  append(...kids) { kids.flat(Infinity).forEach(k => { if (k == null) return; const n = k.nodeType ? k : textNode(k); n.parentNode = this; this.children.push(n); }); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(c => c !== this); }
  replaceWith(n) { const p = this.parentNode; if (!p) return; p.children[p.children.indexOf(this)] = n; n.parentNode = p; }
  scrollIntoView() {} focus() {} click() { (this.listeners.click || []).forEach(f => f({ currentTarget: this, target: this, preventDefault() {} })); }
  get firstChild() { return this.children[0]; }
  get lastChild() { return this.children[this.children.length - 1]; }
  set innerHTML(v) { this._html = v; if (!v) { this.children = []; this._text = ''; } }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this._html + this.children.map(c => c.textContent).join(' '); }
  get value() {
    if (this.tagName === 'SELECT') { const o = this.children.find(c => c.selected) || this.children[0]; return o ? (o._value ?? '') : ''; }
    return this._value ?? '';
  }
  set value(v) {
    if (this.tagName === 'SELECT') this.children.forEach(c => { c.selected = String(c._value) === String(v); });
    else this._value = String(v);
  }
  querySelectorAll(sel) {
    const out = [];
    const match = e => sel.split(',').some(s => {
      s = s.trim();
      if (s.startsWith('.')) return e.classList && e.classList.contains(s.slice(1));
      if (s.startsWith('#')) return e.id === s.slice(1);
      return e.tagName === s.toUpperCase();
    });
    const walk = e => e.children.forEach(c => { if (c.nodeType === 1) { if (match(c)) out.push(c); walk(c); } });
    walk(this); return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function textNode(t) { return { nodeType: 3, textContent: String(t), children: [] }; }

const body = new El('body'), viewEl = new El('main'); viewEl.id = 'view'; body.append(viewEl);
const store = {};
const ctx = {
  console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise,
  URLSearchParams, Blob: class {}, confirm: () => true, alert: () => {}, scrollTo: () => {},
  location: { hash: '#/exam/written', protocol: 'http:', reload() {} },
  history: { replaceState(a, b, url) { ctx.location.hash = url; } },
  navigator: {},
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
  document: {
    createElement: t => new El(t), createTextNode: textNode, body,
    documentElement: Object.assign(new El('html'), {}),
    querySelector: s => body.querySelector(s), querySelectorAll: s => body.querySelectorAll(s),
    addEventListener() {}, removeEventListener() {}, hidden: false,
  },
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame: f => f(),
  innerHeight: 800, scrollY: 0,
};
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
const run = p => vm.runInContext(fs.readFileSync(path.join(ROOT, p), 'utf8'), ctx, { filename: p });
run('src/parser.js');
run('src/content/index.js');
fs.readdirSync(path.join(ROOT, 'src/content')).filter(x => x.startsWith('days-')).sort()
  .forEach(f => run('src/content/' + f));
run('src/core.js');
ctx.App.mdToHtml = md => '<p>' + String(md).replace(/</g, '&lt;') + '</p>';
run('src/quiz.js'); run('src/study.js'); run('src/exam.js');

const App = ctx.App;
const texts = el => el.textContent;
const findBtn = (el, label) => el.querySelectorAll('button').find(b => b.textContent.includes(label));
const fresh = () => { viewEl.innerHTML = ''; return viewEl; };

(async () => {
  await App.boot();
  assert.equal(App.idx.length, 178);
  assert.ok(App.S.exam && Array.isArray(App.S.exam.sessions), 'exam state default');

  // hub + backup reminder (never backed up)
  await App.view.exam(fresh(), []);
  assert.match(texts(viewEl), /جلسهٔ نوشتاری واقعی/);
  assert.match(texts(viewEl), /چک‌لیست روز آزمون/);
  const rem = new El('div'); assert.equal(App.renderBackupReminder(rem), true);
  assert.match(texts(rem), /پشتیبان بگیر/);
  findBtn(rem, 'سه روز دیگر').click();
  assert.equal(App.renderBackupReminder(new El('div')), false, 'snoozed');

  // written setup: civil has no real questions, fallback is announced
  await App.view.exam(fresh(), ['written']);
  assert.match(texts(viewEl), /سؤال واقعی در جزوه نیست/);
  assert.match(texts(viewEl), /پیش‌فرض تمرینی، نه رسمی/);
  const selects = viewEl.querySelectorAll('select');
  selects[0].value = 'cpp';
  (selects[0].listeners.change || []).forEach(f => f({}));
  assert.match(texts(viewEl), /سؤال واقعی یکتا/);
  await findBtn(viewEl, 'شروع جلسه').listeners.click[0]({});
  // running: locked, questions only, no answers, no typed fields
  assert.equal(App.examLocked, true);
  assert.ok(body.classList.contains('exam-locked'));
  assert.equal(viewEl.querySelectorAll('textarea').length, 0);
  assert.equal(viewEl.querySelectorAll('input').length, 0);
  assert.doesNotMatch(texts(viewEl), /پاسخ نمونهٔ تحلیلی است؛ کلید/);
  assert.doesNotMatch(texts(viewEl), /جایگزین تمرینی ·/);
  assert.match(texts(viewEl), /سؤال ۵ از ۵/);
  assert.ok(App.S.exam.activeWritten, 'active session persisted for resume');
  findBtn(viewEl, 'پایان جلسه').click();
  assert.equal(App.examLocked, false);
  assert.match(texts(viewEl), /کلید یا پاسخ رسمی کانون وکلای دادگستری مرکز نیست/);
  // unscored written blocks oral: no second active session
  await App.view.exam(fresh(), ['oral']);
  assert.match(texts(viewEl), /اول جلسهٔ نوشتاری را تمام کن/);
  assert.equal(App.S.exam.activeOral, null);
  await App.view.exam(fresh(), ['written']);
  assert.match(texts(viewEl), /پایان جلسه/);
  const nums = viewEl.querySelectorAll('input').filter(i => i.attrs.type === 'number');
  assert.equal(nums.length, 5);
  nums.forEach((n, i) => { n.value = String(10 + i); });
  const causes = viewEl.querySelectorAll('select');
  causes[0].value = 'time'; causes[1].value = 'presentation';
  findBtn(viewEl, 'ثبت جلسه').click();
  assert.equal(App.S.exam.sessions.length, 1);
  assert.equal(App.S.exam.sessions[0].score, 12);
  assert.equal(App.S.exam.scores.cpp.written, 12);
  assert.equal(App.S.exam.activeWritten, null);
  assert.equal(App.S.exam.errors.length, 2);
  assert.ok(Object.keys(App.S.rev).some(k => k.startsWith('w:')), 'errors feed review queue');

  // drill: hidden text, stop, record
  await App.view.exam(fresh(), ['drill']);
  await findBtn(viewEl, 'شروع تمرین ماده').listeners.click[0]({});
  assert.match(texts(viewEl), /مادهٔ/);
  assert.doesNotMatch(texts(viewEl), /ملاک نهایی/);
  findBtn(viewEl, 'پیدا نکردم').click();
  assert.match(texts(viewEl), /ملاک نهایی، متن مجموعهٔ تمیز کانون است/);
  await findBtn(viewEl, 'ثبت و مادهٔ بعدی').listeners.click[0]({});
  assert.equal(App.S.exam.drills.length, 1);
  assert.equal(App.S.exam.drills[0].found, false);
  assert.ok(App.S.exam.errors.some(e => e.source === 'drill' && e.cause === 'article-not-found'));
  if (App.cleanup) App.cleanup();

  // oral: thinking -> speaking -> reveal -> score
  ctx.location.hash = '#/exam/oral';
  await App.view.exam(fresh(), ['oral']);
  viewEl.querySelectorAll('select')[0].value = 'cpp';
  await findBtn(viewEl, 'شروع شفاهی').listeners.click[0]({});
  assert.equal(App.examLocked, true);
  assert.match(texts(viewEl), /فکر کردن/);
  assert.doesNotMatch(texts(viewEl), /کلید یا پاسخ رسمی/);
  assert.ok(App.S.exam.activeOral, 'active oral persisted for resume');
  assert.equal(App.S.exam.activeOral.phase, 'thinking');
  const oralId = App.S.exam.activeOral.item.id;
  const oralEnds = App.S.exam.activeOral.phaseEndsAt;
  // simulate reload: timers and in-memory lock die, stored session must come back as-is
  const reload = async () => { if (App.cleanup) App.cleanup(); App.cleanup = null; App.unlockExam(); await App.view.exam(fresh(), ['oral']); };
  await reload();
  assert.equal(App.examLocked, true);
  assert.equal(App.S.exam.activeOral.item.id, oralId);
  assert.equal(App.S.exam.activeOral.phaseEndsAt, oralEnds, 'thinking clock not restarted');
  assert.match(texts(viewEl), /فکر کردن/);
  assert.doesNotMatch(texts(viewEl), /کلید یا پاسخ رسمی/);
  findBtn(viewEl, 'شروع پاسخ گفتن').click();
  assert.match(texts(viewEl), /پاسخ گفتن/);
  assert.equal(App.S.exam.activeOral.phase, 'speaking');
  assert.doesNotMatch(texts(viewEl), /کلید یا پاسخ رسمی/);
  await reload();
  assert.equal(App.examLocked, true);
  assert.equal(App.S.exam.activeOral.item.id, oralId);
  assert.match(texts(viewEl), /پاسخ گفتن/);
  assert.doesNotMatch(texts(viewEl), /کلید یا پاسخ رسمی/);
  findBtn(viewEl, 'پایان پاسخ').click();
  assert.equal(App.examLocked, false);
  assert.equal(App.S.exam.activeOral.phase, 'ended', 'ended oral kept until scored');
  assert.match(texts(viewEl), /کلید یا پاسخ رسمی کانون/);
  // unscored oral blocks written too
  await App.view.exam(fresh(), ['written']);
  assert.match(texts(viewEl), /اول شفاهی را تمام کن/);
  assert.equal(App.S.exam.activeWritten, null);
  await reload();
  assert.equal(App.S.exam.activeOral.item.id, oralId);
  assert.match(texts(viewEl), /پایان شفاهی/);
  assert.match(texts(viewEl), /کلید یا پاسخ رسمی کانون/);
  viewEl.querySelectorAll('input').find(i => i.attrs.type === 'number').value = '16';
  viewEl.querySelectorAll('select')[0].value = 'rule-unknown';
  findBtn(viewEl, 'ثبت شفاهی').click();
  assert.equal(App.S.exam.oral.length, 1);
  assert.equal(App.S.exam.activeOral, null);
  assert.equal(App.S.exam.scores.cpp.oral, 16);

  // report: cpp weighted (3*12+16)/4 = 13, others incomplete, no overall
  await App.view.exam(fresh(), ['report']);
  assert.match(texts(viewEl), /میانگین ۱۳/);
  assert.match(texts(viewEl), /تا کامل شدن هفت درس حساب نمی‌شود/);
  assert.match(texts(viewEl), /خودارزیابی است، نه نمرهٔ رسمی/);

  // errors, sheet, checklist
  await App.view.exam(fresh(), ['errors']);
  assert.match(texts(viewEl), /کمبود وقت/);
  assert.match(texts(viewEl), /خط‌خوردگی، ارائه و خوانایی/);
  await App.view.exam(fresh(), ['sheet']);
  assert.equal(viewEl.querySelectorAll('.sheet-box').length, 5);
  assert.match(texts(viewEl), /داخل کادرها هیچ نشانهٔ شناسایی ننویس/);
  await App.view.exam(fresh(), ['checklist']);
  assert.equal(viewEl.querySelectorAll('input').filter(i => i.attrs.type === 'checkbox').length, 10);
  assert.match(texts(viewEl), /تاریخ صدور ندارد/);

  // quiz error picker feeds notebook + review
  const picker = App.errorCausePicker({ source: 'quiz', course: 'civil', day: 1, ref: '3', title: 'تست' });
  picker.querySelectorAll('select')[0].value = 'wrong-application';
  findBtn(picker, 'ثبت در دفتر خطا').click();
  assert.ok(App.S.exam.errors.some(e => e.source === 'quiz'));
  assert.ok(App.S.rev['q:1:3']);

  // old typed simulation route now opens the real session
  ctx.location.hash = '#/write/exam';
  await App.view.write(fresh(), Object.assign(['exam'], { q: '' }));
  assert.match(texts(viewEl), /جلسهٔ نوشتاری واقعی/);

  console.log('DOM SMOKE PASS: hub, backup reminder+snooze, written setup/lock/no-answers/score/report, drill hidden+record, oral phases+reload-resume+mutual-exclusion, report, errors, A4 sheet, checklist, quiz error, legacy route.');
  console.log('state:', JSON.stringify({ sessions: App.S.exam.sessions.length, oral: App.S.exam.oral.length, drills: App.S.exam.drills.length, errors: App.S.exam.errors.length, rev: Object.keys(App.S.rev), scores: App.S.exam.scores }));
})().catch(e => { console.error(e); process.exit(1); });
