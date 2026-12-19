# ورود سؤال‌های واقعی و نمایش نسخه — v28 (۲۰۲۶-۱۲-۱۹)

## نتیجه

- مبنا: `main` پس از PR #21 در `d437dc4`؛ شاخه محلی `experiment/real-questions-entry`.
- از ۵۸ رکورد متن کامل، **۵۱ رکورد** وارد روزهای آموزشی شد: ۲۱ مدنی، ۱۷ آیین دادرسی مدنی و ۱۳ مقررات وکالت.
- **۷ رکورد متن کامل بیرون ماند:** ۶ رکورد مرکز آبان ۱۴۰۵ چون متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ و `rq-guilan-1404-acp-02` چون نگاشت یک روز اصلی آن ثابت نشد.
- **۲۷ رکورد یزد** همچنان `needs-transcription` و بیرون از اپ است.
- برای هیچ رکوردی پاسخ رسمی مصحح پیدا نشده است. پاسخ تحلیلی در این مرحله افزوده نشد تا پاسخ حدسی یا بازبینی‌نشده به نام ممتحن یا کلید رسمی عرضه نشود.
- هر سؤال فقط در یک روز اصلی، پس از پرونده‌های فرضی، با کانون، دوره/تاریخ، درس، شماره، سطح انتساب، منبع، شناسه ثبت و هشدار قانون زمان سؤال آمده است.
- سؤال واقعی در نمایه نوشته‌ها `kind=real` است و در تقسیم هسته/ذخیره جدا می‌شود: نه هسته چرخه اول را سنگین می‌کند و نه ذخیره چرخه دوم را مصرف می‌کند. در تمرین نوشتن روز، زبانه «سؤال واقعی» جدا از هسته و ذخیره است.
- این جداسازی آگاهانه به ۱۸۴ سؤال واقعی قبلی درس‌های دیگر هم اعمال شد: در ۷۲ روز، پرونده هسته از سؤال واقعی اول به اولین پرونده فرضی برگشت و در ۸۵ روز ترکیب ذخیره عوض شد؛ تاریخچه همه با شناسه پایدار حفظ شده است.
- دو سؤال ترکیبی مقررات وکالت آگاهانه در روز ۱۷۵ پرونده‌های ترکیبی نشستند، نه روزهای موضوعی جزئی پیشنهاد آماده‌سازی؛ دلیل در `mappingNote` رجیستری ثبت شد.
- شناسه پایدار و موقعیتی همه نوشتنی‌های قبلی و شناسه تست‌ها حفظ شد؛ سؤال تازه شناسه تازه دارد و سابقه قبلی به آن نمی‌چسبد.
- نمایه نوشته‌ها از ۹۶۲ به ۱۰۱۳ رسید؛ سؤال واقعی نمایه‌شده از ۱۸۴ به ۲۳۵ رسید.

## نسخه برنامه و قالب پشتیبان

- زیر قسمت پشتیبان نمایش داده می‌شود: **«نسخه برنامه v28 | قالب پشتیبان ۱»**.
- منبع واحد `src/version.js` است: `app=v28`، `cache=ek-v28-real-questions` و `backupFormat=1`. service worker همان فایل را با `importScripts` می‌خواند؛ نمایش، `contentVersion` پشتیبان و کش از همان منبع می‌آیند.
- نسخه برنامه با هر انتشار باید در همین فایل عوض شود. قالب پشتیبان فقط با تغییر واقعی ساختار فایل عوض می‌شود.
- فایل پشتیبان تازه `backupFormat: 1` و `appVersion: v28` دارد و فیلد قدیمی `v: 2` برای خواننده‌های قبلی حفظ شده است. پشتیبان قدیمی با `v: 1` یا `v: 2` و بدون `backupFormat` همچنان بازیابی می‌شود؛ قالب آینده ناشناخته رد می‌شود تا داده ناسازگار بی‌صدا وارد نشود.

## پوشش روزها

| روز | تعداد | رکوردها |
|---:|---:|---|
| 6 | 1 | `rq-guilan-1398-civil-05` |
| 7 | 1 | `rq-guilan-1397-civil-08` |
| 9 | 1 | `rq-guilan-1397-civil-09` |
| 11 | 3 | `rq-guilan-1397-civil-02`، `rq-guilan-1398-civil-03`، `rq-guilan-1404-civil-01` |
| 13 | 2 | `rq-guilan-1397-civil-10`، `rq-guilan-1401-civil-03` |
| 14 | 3 | `rq-guilan-1397-civil-01`، `rq-guilan-1397-civil-03`، `rq-guilan-1404-civil-03` |
| 17 | 4 | `rq-guilan-1397-civil-04`، `rq-guilan-1397-civil-06`، `rq-guilan-1398-civil-01`، `rq-guilan-1401-civil-02` |
| 18 | 2 | `rq-guilan-1397-civil-07`، `rq-guilan-1401-civil-01` |
| 23 | 1 | `rq-guilan-1397-civil-05` |
| 26 | 1 | `rq-guilan-1398-civil-02` |
| 30 | 1 | `rq-guilan-1398-civil-04` |
| 31 | 1 | `rq-guilan-1404-civil-02` |
| 36 | 3 | `rq-guilan-1397-acp-01`، `rq-guilan-1398-acp-01`، `rq-guilan-1401-acp-05` |
| 44 | 1 | `rq-guilan-1404-acp-03` |
| 45 | 2 | `rq-guilan-1397-acp-02`، `rq-guilan-1401-acp-02` |
| 47 | 1 | `rq-guilan-1398-acp-03` |
| 52 | 3 | `rq-guilan-1397-acp-03`، `rq-guilan-1398-acp-02`، `rq-guilan-1401-acp-01` |
| 55 | 2 | `rq-guilan-1397-acp-04`، `rq-guilan-1404-acp-04` |
| 57 | 2 | `rq-guilan-1401-acp-03`، `rq-guilan-1401-acp-06` |
| 58 | 2 | `rq-guilan-1401-acp-04`، `rq-guilan-1404-acp-01` |
| 59 | 1 | `rq-guilan-1404-acp-05` |
| 167 | 1 | `rq-guilan-1404-reg-03` |
| 169 | 2 | `rq-guilan-1397-reg-01`، `rq-guilan-1404-reg-01` |
| 170 | 2 | `rq-center-1404-regulations-reg-02`، `rq-center-1404-regulations-reg-05` |
| 171 | 1 | `rq-center-1404-regulations-reg-03` |
| 172 | 2 | `rq-guilan-1401-reg-01`، `rq-guilan-1404-reg-05` |
| 173 | 2 | `rq-guilan-1404-reg-02`، `rq-guilan-1404-reg-04` |
| 174 | 1 | `rq-center-1404-regulations-reg-04` |
| 175 | 2 | `rq-guilan-1404-reg-06`، `rq-center-1404-regulations-reg-01` |

روزهای دارای سؤال واردشده: 6، 7، 9، 11، 13، 14، 17، 18، 23، 26، 30، 31، 36، 44، 45، 47، 52، 55، 57، 58، 59، 167، 169، 170، 171، 172، 173، 174، 175.

## رکوردهای بیرون‌مانده

- `rq-guilan-1404-acp-02` — held-needs-topic-review: نگاشت موضوعی یک روز اصلی ثابت نشد؛ اراضی ملی، اثبات مالکیت و رفع مزاحمت مرز روشنی با عنوان یک روز ندارد.
- `rq-center-1405-aban-civil-01` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-center-1405-aban-acp-01` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-center-1405-aban-acp-02` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-center-1405-aban-reg-01` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-center-1405-aban-reg-02` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-center-1405-aban-reg-03` — held-needs-image-comparison: متن تایپی بازنشر با تصویر/PDF برگه مقابله نشده و غلط تایپی دارد؛ عین متن ثابت نشد.
- `rq-yazd-1404-civil-exam1-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam1-2` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam1-3` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam1-4` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam1-5` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam1-6` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam2-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam2-2` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam2-3` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam2-4` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-civil-exam2-5` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam1-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-2` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-3` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-4` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-5` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-acp-exam2-6` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam1-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam1-2` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam1-3` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam1-4` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam1-5` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam2-1` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam2-2` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam2-3` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.
- `rq-yazd-1404-reg-exam2-4` — blocked-needs-transcription: متن نیازمند رونویسی از اصل است.

## حدود

- متن گیلان از سایت رسمی کانون و متن مرکز ۱۴۰۴ از تصویر اصل برگه کاربر است؛ نام خانوادگی و شماره‌های شناسایی در آماده‌سازی حذف شده بود و همان حذف حفظ شد.
- غلط تایپی منبع حدس زده نشد؛ واژه نامطمئن با `[؟]` و یادداشت رکورد مشخص است.
- قانون زمان سؤال با قانون جاری یکی گرفته نشده است؛ هشدار هر رکورد کنار سؤال آمده است.
- این مرحله محلی است؛ push، Draft PR، ادغام و انتشار انجام نشده و دفتر دست نخورده است.
