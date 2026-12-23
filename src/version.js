/* version.js — منبع واحد نسخهٔ برنامه، کش و قالب پشتیبان.
   نسخهٔ برنامه با هر انتشار عوض می‌شود؛ قالب پشتیبان فقط وقتی ساختار فایل
   پشتیبان واقعاً عوض شود. فایل در مرورگر، service worker و Node خوانده می‌شود. */
(function (root) {
  'use strict';
  const version = {
    app: 'v61',
    cache: 'ek-v61-learning-step-spacing',
    backupFormat: 1,
  };
  root.AppVersion = version;
  if (typeof module !== 'undefined' && module.exports) module.exports = version;
})(typeof self !== 'undefined' ? self : globalThis);
