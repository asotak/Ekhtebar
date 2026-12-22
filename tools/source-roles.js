'use strict';
/* نقش ثابت منابع و قفل تأیید انتشار؛ مشترک میان سازندهٔ قوانین و آراء.
   نقش فقط سه مقدار دارد و متن آزاد قبلی در roleNote حفظ می‌شود. */
const OFFICIAL_HOSTS = new Set(['rc.majlis.ir', 'qavanin.ir', 'dolat.ir', 'hub.23055.ir', 'dotic.ir']);
const ROLES = new Set(['official', 'cross-check', 'republication']);
const EXCEPTION_TYPES = new Set(['accepted-primary-republication', 'no-official-fetch', 'no-official-source-in-record', 'batch-approved']);

function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
}
function validateAudit(audit, bad) {
  if (!audit || audit.status !== 'audited-local') bad('ممیزی مستقل ثبت نشده است');
  if (!audit || audit.releaseApproval !== 'approved') {
    bad('تأیید انتشار باید دقیقاً approved باشد، نه ' + (audit && audit.releaseApproval));
  }
  if (!audit.approvedOn || !audit.approvedBy) bad('تأیید انتشار بدون تاریخ/تأییدکننده است');
}
function validateSources(sources, where, bad) {
  if (!Array.isArray(sources) || sources.length < 2) bad(where + ': دست‌کم دو منبع لازم است');
  for (const s of sources || []) {
    if (!s.name || !/^https:\/\//.test(s.url || '')) bad(where + ': منبع بدون نام/نشانی معتبر');
    if (!ROLES.has(s.role)) bad(where + ': نقش منبع باید official/cross-check/republication باشد: ' + s.role);
    if (s.role === 'official' && !OFFICIAL_HOSTS.has(hostOf(s.url))) {
      bad(where + ': منبع official روی میزبان غیررسمی است: ' + hostOf(s.url));
    }
    if (s.exception !== undefined) {
      if (!s.exception || !EXCEPTION_TYPES.has(s.exception.type) || !s.exception.basis) {
        bad(where + ': استثنای منبع بدون نوع معتبر/مبنا است');
      }
      if (s.role !== 'republication') bad(where + ': استثنا فقط برای بازنشر است');
    }
  }
  if (!sources.some(s => s.role === 'cross-check')) bad(where + ': مقابلهٔ دوم صریح نیست');
  const primary = sources.filter(s => s.role !== 'cross-check');
  if (!primary.some(s => s.role === 'official' || s.exception)) {
    bad(where + ': منبع اولیهٔ رسمی یا بازنشرِ دارای استثنای صریح نیست');
  }
}
module.exports = { OFFICIAL_HOSTS, ROLES, EXCEPTION_TYPES, hostOf, validateAudit, validateSources };
