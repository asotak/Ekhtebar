/* version.js — منبع واحد نسخهٔ برنامه، کش و قالب پشتیبان.
   نسخهٔ برنامه با هر انتشار عوض می‌شود؛ قالب پشتیبان فقط وقتی ساختار فایل
   پشتیبان واقعاً عوض شود. فایل در مرورگر، service worker و Node خوانده می‌شود. */
(function (root) {
  'use strict';
  const version = {
    app: 'v34',
    cache: 'ek-v34-statute-text-stage0-1',
    backupFormat: 1,
  };
  root.AppVersion = version;
  if (typeof module !== 'undefined' && module.exports) module.exports = version;
})(typeof self !== 'undefined' ? self : globalThis);
