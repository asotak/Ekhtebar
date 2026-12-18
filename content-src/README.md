# منبع Markdown روزهای اختبار

از این مرحله، متن هر روز در `content-src/days/day-NNN.md` منبع حقیقت است.
فایل‌های `src/content/days-*.js` خروجی ساخته‌شده برای اجرای آفلاین اپ‌اند و
نباید دستی ویرایش شوند.

## گردش کار

1. فقط فایل Markdown روز موردنظر را ویرایش کنید.
2. بسته‌ها را بسازید:

   ```sh
   node tools/build-content.js
   node tools/build-index.js
   ```

3. برابری منبع و خروجی و دفتر مبنا را بررسی کنید:

   ```sh
   node tools/build-content.js --check
   node tools/build-index.js --check
   node tools/content-equivalence.js --check
   node --test tests/*.test.cjs
   ```

`baseline-manifest.json` اثبات مهاجرت صفرتغییر از مبنای منتشرشده
`7cd300c` است: hash متن هر ۱۷۸ روز، ۳۷۹۶ تست و کلید، هویت محتوایی تست و
کارت و نکته و نوشتاری، نگاشت موضوع و تقسیم هسته/ذخیره. این دفتر اثبات
درستی حقوقی نیست.

در دسته‌های اصلاح بعدی، تغییر عمدی محتوا باید همراه گزارش تفاوت، دفتر ثبت
تست و به‌روزرسانی آگاهانه مبنا باشد؛ بازسازی بی‌صدای manifest برای پنهان‌کردن
تغییر ممنوع است.

`tools/extract-markdown-source.js` فقط ابزار بازیابی از بسته‌های قدیمی است و
بدون `--force` روی منبع موجود بازنویسی نمی‌کند.
