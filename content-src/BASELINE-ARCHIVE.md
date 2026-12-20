# دفتر مبنای تاریخی مهاجرت منبع Markdown

`baseline-manifest.json` اثبات صفرتغییر مهاجرت منبع Markdown نسبت به
`7cd300c488518d86ceef6a8e3a9f70bd7e616bed` در همان مقطع است. این دفتر
**بایگانی تاریخی** است: به‌روز نمی‌شود و نباید برای اثبات صفرتغییر محتوای
جاری به کار رود. پس از آن مقطع، محتوا در دسته‌های جداگانه و با تأیید
تغییر کرده است؛ بنابراین `node tools/content-equivalence.js --check` امروز
عمداً شکست می‌خورد و این شکست، به‌تنهایی، نشانهٔ خرابی نیست.

هم‌گامی جاری ساخت جداگانه سنجیده می‌شود و در CI اجرا می‌شود:

- `node tools/build-content.js --check`
- `node tools/build-index.js --check`
- `node tools/build-reference-index.js --check`
- `node tools/build-reference-registry.js --check`
- `node tools/build-precache-manifest.js --check`
