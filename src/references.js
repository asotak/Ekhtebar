/* references.js — ارجاع‌های قابل‌لمس در متن آموزشی.
   بخش خالص (تشخیص/حل ارجاع) در Node هم تست می‌شود؛ بخش DOM فقط در مرورگر اجرا می‌شود.
   لینک مستقیم محافظه‌کارانه در هر ۱۷۸ روز مرئی است؛ روزهای PILOT_DAYS
   بازبینی‌شده‌اند و از تنزل محافظه‌کارانه مستثنا می‌مانند. انتخاب‌های
   تنزل‌یافته فقط با هشدار «مقصد احتمالی است و قطعی نیست» در برگه می‌آیند. */
(function (root) {
  'use strict';

  const PILOT_DAYS = [1, 36, 62, 82, 111, 138, 163];

  const LAWS = [
    { id: 'civil', slug: 'civil-code', label: 'قانون مدنی', aliases: ['قانون مدنی', 'مدنی', 'ق.م.'] },
    { id: 'acp', slug: 'civil-procedure-code', label: 'قانون آیین دادرسی مدنی', aliases: ['قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور مدنی', 'قانون آیین دادرسی مدنی', 'آیین دادرسی مدنی', 'آ.د.م'] },
    { id: 'comm', slug: 'commercial-code', label: 'قانون تجارت', aliases: ['قانون تجارت', 'تجارت', 'ق.ت.'] },
    { id: 'pen', slug: 'islamic-penal-code', label: 'قانون مجازات اسلامی', aliases: ['قانون مجازات اسلامی', 'مجازات اسلامی', 'ق.م.ا'] },
    { id: 'cpp', slug: 'criminal-procedure-code', label: 'قانون آیین دادرسی کیفری', aliases: ['قانون آیین دادرسی کیفری', 'آیین دادرسی کیفری', 'آ.د.ک'] },
    { id: 'family', slug: 'family-protection-law', label: 'قانون حمایت خانواده', aliases: ['قانون حمایت خانواده', 'حمایت خانواده', 'قانون ۱۳۹۱'] },
    { id: 'shora', slug: 'dispute-resolution-councils-law-1402', label: 'قانون شوراهای حل اختلاف', aliases: ['قانون شوراهای حل اختلاف', 'شوراهای حل اختلاف', 'قانون شوراها', 'قانون صلح', 'شوراها', 'شورای حل اختلاف', 'دادگاه صلح', 'قانون ۱۴۰۲', 'قانون 1402'] },
    { id: 'hesbi', slug: 'non-contentious-matters-law', label: 'قانون امور حسبی', aliases: ['قانون امور حسبی', 'امور حسبی'] },
    { id: 'sabt', slug: 'registration-law', label: 'قانون ثبت اسناد و املاک', aliases: ['قانون ثبت اسناد و املاک', 'ثبت اسناد و املاک', 'قانون ثبت'] },
    { id: 'ejra', slug: 'civil-judgments-enforcement-law', label: 'قانون اجرای احکام مدنی', aliases: ['قانون اجرای احکام مدنی', 'اجرای احکام مدنی', 'قانون اجرای احکام'] },
    { id: 'mahkumiyat', slug: 'financial-convictions-enforcement-law', label: 'قانون نحوهٔ اجرای محکومیت‌های مالی', aliases: ['قانون نحوهٔ اجرای محکومیت‌های مالی', 'قانون نحوه اجرای محکومیت‌های مالی', 'نحوهٔ اجرای محکومیت‌های مالی', 'اجرای محکومیت‌های مالی', 'قانون محکومیت‌های مالی', 'قانون اجرای محکومیت‌ها', 'قانون مصوب ۱۳۹۴', 'قانون ۱۳۹۴'] },
    { id: 'bar-vokala', slug: 'advocacy-law', label: 'قانون وکالت', aliases: ['قانون وکالت'] },
    { id: 'bar-esteghlal', slug: 'bar-independence-bill', label: 'لایحهٔ قانونی استقلال کانون وکلای دادگستری', aliases: ['لایحهٔ قانونی استقلال', 'لایحه استقلال', 'قانون استقلال'] },
    { id: 'bar-keyfiyat', slug: 'advocacy-licence-quality-law', label: 'قانون کیفیت اخذ پروانهٔ وکالت دادگستری', aliases: ['قانون کیفیت اخذ پروانه', 'قانون کیفیت'] },
    { id: 'bar-ayinname', slug: 'bar-independence-regulations-1400', label: 'آیین‌نامهٔ اجرایی لایحهٔ استقلال', aliases: ['آیین‌نامهٔ اجرایی لایحهٔ استقلال', 'آیین‌نامه اجرایی لایحه استقلال', 'آیین‌نامهٔ لایحهٔ استقلال', 'آیین‌نامهٔ اجرایی ۱۴۰۰', 'آیین‌نامه اجرایی ۱۴۰۰', 'آیین‌نامهٔ ۱۴۰۰', 'آیین‌نامه ۱۴۰۰'] },
    { id: 'tazirat', slug: 'tazirat-law', label: 'قانون تعزیرات', aliases: ['قانون تعزیرات', 'تعزیرات'] },
    { id: 'kahesh', slug: 'tazir-imprisonment-reduction-law', label: 'قانون کاهش مجازات حبس تعزیری', aliases: ['قانون کاهش مجازات حبس تعزیری', 'کاهش مجازات حبس', 'قانون کاهش', 'قانون ۱۳۹۹'] },
    { id: 'sodoor-chek', slug: 'cheque-issuance-law', label: 'قانون صدور چک', aliases: ['قانون صدور چک', 'صدور چک', 'قانون چک'] },
    { id: 'shahrdari', slug: 'municipalities-law', label: 'قانون شهرداری', aliases: ['قانون شهرداری'] },
    { id: 'kar', slug: 'labour-law', label: 'قانون کار', aliases: ['قانون کار'] },
    { id: 'dafatir', slug: 'notary-offices-law', label: 'قانون دفاتر اسناد رسمی و کانون سردفتران و دفتریاران', aliases: ['قانون دفاتر اسناد رسمی', 'قانون دفاتر'] },
    { id: 'hadnegar', slug: 'cadastre-law', label: 'قانون جامع حدنگار (کاداستر)', aliases: ['قانون جامع حدنگار', 'قانون حدنگار'] },
    { id: 'elzam-sabt', slug: 'mandatory-official-registration-law', label: 'قانون الزام به ثبت رسمی معاملات اموال غیرمنقول', aliases: ['قانون الزام به ثبت رسمی معاملات اموال غیرمنقول', 'قانون الزام به ثبت رسمی معاملات', 'الزام به ثبت رسمی معاملات', 'قانون الزام به ثبت رسمی', 'قانون الزام'] },
    { id: 'malekiyat-sanati', slug: 'industrial-property-law-1403', label: 'قانون مالکیت صنعتی ۱۴۰۳', aliases: ['قانون حمایت از مالکیت صنعتی', 'قانون مالکیت صنعتی'] },
    { id: 'mokhadder', slug: 'anti-narcotics-law', label: 'قانون مبارزه با مواد مخدر', aliases: ['قانون مبارزه با مواد مخدر', 'مبارزه با مواد مخدر'] },
    { id: 'eslahi-tejarat', slug: 'commercial-code-amendment-bill-1347', label: 'لایحهٔ اصلاحی قانون تجارت ۱۳۴۷', aliases: ['لایحهٔ اصلاحی قانون تجارت', 'لایحه اصلاحی قانون تجارت', 'لایحهٔ اصلاحی ۱۳۴۷', 'لایحه اصلاحی ۱۳۴۷', 'لایحهٔ ۱۳۴۷', 'لایحه ۱۳۴۷', 'لایحه‌ی ۱۳۴۷', 'لایحهٔ قانونی ۱۳۴۷', 'لایحه‌ی قانونی اصلاح قسمتی از قانون تجارت', 'لایحه قانونی اصلاح قسمتی از قانون تجارت', 'اصلاح قسمتی از قانون تجارت', 'لایحه اصلاح قانون تجارت', 'لایحهٔ اصلاح قانون تجارت'] },
    { id: 'tejarat-electronic', slug: 'e-commerce-law', label: 'قانون تجارت الکترونیکی', aliases: ['قانون تجارت الکترونیکی', 'تجارت الکترونیکی'] },
    { id: 'maliat', slug: 'direct-taxes-law', label: 'قانون مالیات‌های مستقیم', aliases: ['قانون مالیات‌های مستقیم', 'مالیات‌های مستقیم'] },
    { id: 'poolshooyi', slug: 'anti-money-laundering-law', label: 'قانون مبارزه با پولشویی', aliases: ['قانون مبارزه با پولشویی', 'مبارزه با پولشویی', 'قانون پولشویی', 'قانون ۱۳۸۶', 'قانون مبارزه با پول‌شویی'] },
    { id: 'davari', slug: 'international-commercial-arbitration-law', label: 'قانون داوری تجاری بین‌المللی', aliases: ['قانون داوری تجاری بین‌المللی', 'داوری تجاری بین‌المللی', 'قانون داوری'] },
    { id: 'masraf', slug: 'consumer-protection-law', label: 'قانون حمایت از حقوق مصرف‌کنندگان', aliases: ['قانون حمایت از حقوق مصرف‌کنندگان', 'حمایت از مصرف‌کنندگان'] },
    { id: 'bazar', slug: 'securities-market-law', label: 'قانون بازار اوراق بهادار', aliases: ['قانون بازار اوراق بهادار', 'بازار اوراق بهادار', 'قانون بازار'] },
    { id: 'tosee-abzar', slug: 'financial-instruments-development-law-1388', label: 'قانون توسعه ابزارها و نهادهای مالی جدید ۱۳۸۸', aliases: ['قانون توسعه ابزارها و نهادهای مالی جدید به منظور تسهیل اجرای سیاستهای کلی اصل ۴۴', 'قانون توسعه ابزارها و نهادهای مالی جدید به منظور تسهیل اجرای سیاست های کلی اصل ۴۴', 'قانون توسعه ابزارها و نهادهای مالی جدید', 'قانون توسعه ابزارها ۱۳۸۸', 'قانون توسعه ابزارها'] },
    { id: 'sabt-sherkat', slug: 'companies-registration-law', label: 'قانون ثبت شرکت‌ها', aliases: ['قانون راجع به ثبت شرکت‌ها', 'قانون ثبت شرکت‌ها', 'ثبت شرکت‌ها', 'قانون ۱۳۱۰'] },
    { id: 'ghachagh', slug: 'anti-smuggling-law', label: 'قانون مبارزه با قاچاق کالا و ارز', aliases: ['قانون مبارزه با قاچاق کالا و ارز', 'مبارزه با قاچاق کالا و ارز', 'قاچاق کالا و ارز', 'قانون قاچاق کالا و ارز', 'قاچاق کالا'] },
    { id: 'ekhlal', slug: 'economic-disruption-law', label: 'قانون مجازات اخلال‌گران در نظام اقتصادی', aliases: ['قانون مجازات اخلال‌گران در نظام اقتصادی کشور', 'قانون مجازات اخلال‌گران در نظام اقتصادی', 'اخلال‌گران در نظام اقتصادی', 'قانون اخلال‌گران', 'قانون اخلالگران', 'قانون ۱۳۶۹'] },
    { id: 'tasfiye', slug: 'bankruptcy-administration-law-1318', label: 'قانون ادارهٔ تصفیهٔ امور ورشکستگی ۱۳۱۸', aliases: ['قانون اداره تصفیه امور ورشکستگی', 'قانون ادارهٔ تصفیهٔ امور ورشکستگی', 'قانون اداره تصفیه', 'قانون ۱۳۱۸'] },
    { id: 'atfal', slug: 'children-adolescents-protection-law', label: 'قانون حمایت از اطفال و نوجوانان', aliases: ['قانون حمایت از اطفال و نوجوانان', 'قانون حمایت اطفال و نوجوانان', 'قانون حمایت ۱۳۹۹'] },
    { id: 'tashdid', slug: 'aggravated-corruption-fraud-law-1367', label: 'قانون تشدید مجازات مرتکبین ارتشاء، اختلاس و کلاهبرداری ۱۳۶۷', aliases: ['قانون تشدید مجازات مرتکبین ارتشاء، اختلاس و کلاهبرداری', 'قانون تشدید مجازات مرتکبین ارتشا، اختلاس و کلاهبرداری', 'قانون تشدید', 'قانون ۱۳۶۷'] },
    { id: 'former-cpp', slug: 'former-criminal-procedure-code', label: 'قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور کیفری (سابق)', aliases: ['قانون آیین‌دادرسی دادگاه‌های عمومی و انقلاب در امور کیفری', 'قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور کیفری'] },
    { id: 'rayane', slug: 'computer-crimes-law', label: 'قانون جرایم رایانه‌ای', aliases: ['قانون جرایم رایانه‌ای', 'قانون جرایم رایانه ای', 'قانون رایانه‌ای'] },
    { id: 'barname-sheshom', slug: 'sixth-development-plan-law', label: 'قانون برنامهٔ ششم توسعه', aliases: ['قانون برنامهٔ پنج‌سالهٔ ششم توسعه', 'قانون برنامهٔ ششم توسعه', 'قانون برنامه ششم توسعه', 'قانون برنامهٔ ششم', 'قانون برنامه ششم', 'برنامهٔ ششم', 'برنامه ششم'] },
    { id: 'tashil', slug: 'business-licensing-facilitation-law', label: 'قانون تسهیل صدور مجوزهای کسب‌وکار', aliases: ['قانون تسهیل صدور مجوزهای کسب‌وکار', 'قانون تسهیل'] },
    { id: 'gomrok', slug: 'customs-law', label: 'قانون امور گمرکی', aliases: ['قانون امور گمرکی','امور گمرکی'] },
    { id: 'taeen-taklif', slug: 'unregistered-property-status-law', label: 'قانون تعیین تکلیف وضعیت ثبتی اراضی و ساختمان‌های فاقد سند رسمی', aliases: ['قانون تعیین تکلیف وضعیت ثبتی', 'قانون تعیین تکلیف'] },
    { id: 'afraz', slug: 'partition-sale-common-property-law', label: 'قانون افراز و فروش املاک مشاع', aliases: ['قانون افراز و فروش املاک مشاع', 'قانون افراز'] },
    { id: 'bazresi', slug: 'general-inspection-organization-law', label: 'قانون تشکیل سازمان بازرسی کل کشور', aliases: ['قانون تشکیل سازمان بازرسی کل کشور', 'قانون تشکیل سازمان بازرسی', 'قانون سازمان بازرسی'] },
    { id: 'ejra-ayinname', slug: 'enforcement-regulations-official-deeds', label: 'آیین‌نامهٔ اجرای مفاد اسناد رسمی لازم‌الاجرا', aliases: ['آیین‌نامهٔ اجرای مفاد اسناد رسمی لازم‌الاجرا', 'آیین‌نامه اجرای مفاد اسناد رسمی', 'آیین‌نامهٔ اجرای مفاد اسناد رسمی', 'آیین‌نامهٔ اجرا', 'آیین‌نامه اجرا'] },
    { id: 'civil-liability', slug: 'civil-liability-law', label: 'قانون مسئولیت مدنی', aliases: ['قانون مسئولیت مدنی', 'مسئولیت مدنی'] },
    { id: 'enteghal-mal-gheyr', slug: 'transfer-of-others-property-law-1308', label: 'قانون مجازات راجع به انتقال مال غیر ۱۳۰۸', aliases: ['قانون مجازات راجع به انتقال مال غیر', 'قانون انتقال مال غیر', 'قانون انتقال', 'قانون ۱۳۰۸'] },
    { id: 'rent-1376', slug: 'landlord-tenant-law-1376', label: 'قانون روابط موجر و مستأجر ۱۳۷۶', aliases: ['قانون روابط موجر و مستأجر ۱۳۷۶', 'قانون ۱۳۷۶'] },
    { id: 'rent-1356', slug: 'landlord-tenant-law-1356', label: 'قانون روابط موجر و مستأجر ۱۳۵۶', aliases: ['قانون روابط موجر و مستأجر ۱۳۵۶', 'قانون ۱۳۵۶'] },
    { id: 'samandehi-maskan', slug: 'housing-market-organization-law-1403', label: 'قانون ساماندهی بازار زمین، مسکن و اجاره‌بها', aliases: ['قانون ساماندهی بازار زمین، مسکن و اجاره‌بها', 'قانون ساماندهی بازار زمین', 'قانون ساماندهی'] },
    { id: 'owghaf', slug: 'endowments-organization-law', label: 'قانون تشکیلات و اختیارات سازمان اوقاف و امور خیریه', aliases: ['قانون تشکیلات و اختیارات سازمان حج و اوقاف و امور خیریه', 'قانون تشکیلات و اختیارات سازمان اوقاف و امور خیریه', 'قانون تشکیلات اوقاف', 'قانون تشکیلات'] },
    { id: 'rafe-mavane', slug: 'production-barriers-removal-law', label: 'قانون رفع موانع تولید رقابت‌پذیر', aliases: ['قانون رفع موانع تولید رقابت‌پذیر', 'قانون رفع موانع تولید', 'قانون رفع'] },
    { id: 'takhallofat-edari', slug: 'administrative-offences-law', label: 'قانون رسیدگی به تخلفات اداری', aliases: ['قانون رسیدگی به تخلفات اداری', 'قانون رسیدگی'] },
    { id: 'barname-haftom', slug: 'seventh-development-plan-law', label: 'قانون برنامهٔ هفتم پیشرفت', aliases: ['قانون برنامهٔ پنج‌سالهٔ هفتم پیشرفت', 'قانون برنامهٔ هفتم پیشرفت', 'قانون برنامه هفتم پیشرفت', 'قانون برنامهٔ هفتم', 'قانون برنامه هفتم', 'برنامهٔ هفتم', 'برنامه هفتم'] },
    { id: 'tamin-mali', slug: 'production-infrastructure-financing-law', label: 'قانون تأمین مالی تولید و زیرساخت‌ها', aliases: ['قانون تأمین مالی تولید و زیرساخت‌ها', 'قانون تأمین مالی تولید', 'قانون تأمین مالی'] },
    { id: 'sabt-ayinname', slug: 'registration-regulations', label: 'آیین‌نامهٔ قانون ثبت اسناد و املاک', aliases: ['آیین‌نامهٔ قانون ثبت اسناد و املاک', 'آیین‌نامه قانون ثبت', 'آیین‌نامهٔ ثبت املاک', 'آیین‌نامهٔ ثبت'] },
    { id: 'elzam-ayinname-3', slug: 'mandatory-registration-regulations-article-3', label: 'آیین‌نامهٔ مادهٔ ۳ قانون الزام به ثبت رسمی', aliases: ['آیین‌نامهٔ مادهٔ ۳ قانون الزام', 'آیین‌نامه ماده ۳ قانون الزام', 'آیین‌نامهٔ مادهٔ ۳'] },
    { id: 'elzam-ayinname-10', slug: 'mandatory-registration-regulations-article-10', label: 'آیین‌نامهٔ مادهٔ ۱۰ قانون الزام به ثبت رسمی', aliases: ['آیین‌نامهٔ مادهٔ ۱۰ قانون الزام', 'آیین‌نامه ماده ۱۰ قانون الزام', 'آیین‌نامهٔ مادهٔ ۱۰'] },
    { id: 'samane-ayinname', slug: 'electronic-judicial-services-regulations', label: 'آیین‌نامهٔ سامانه‌های رایانه‌ای یا مخابراتی', aliases: ['آیین‌نامهٔ سامانه‌های رایانه‌ای یا مخابراتی', 'آیین‌نامه سامانه‌های رایانه‌ای', 'آیین‌نامهٔ سامانه‌ها', 'آیین‌نامه سامانه‌ها'] },
    { id: 'elzam-ayinname-tab3', slug: 'mandatory-registration-regulations-note-3', label: 'آیین‌نامهٔ تبصرهٔ ۳ مادهٔ ۱۰ قانون الزام', aliases: ['آیین‌نامهٔ تبصرهٔ ۳ مادهٔ ۱۰', 'آیین‌نامهٔ تبصرهٔ ۳'] },
    { id: 'elzam-ayinname-tab10', slug: 'mandatory-registration-regulations-note-10', label: 'آیین‌نامهٔ تبصرهٔ ۱۰ مادهٔ ۱۰ قانون الزام', aliases: ['آیین‌نامهٔ تبصرهٔ ۱۰ مادهٔ ۱۰', 'آیین‌نامهٔ تبصرهٔ ۱۰'] },
    { id: 'elzam-ayinname-tab8', slug: 'mandatory-registration-regulations-note-8', label: 'آیین‌نامهٔ تبصرهٔ ۸ مادهٔ ۱۰ قانون الزام', aliases: ['آیین‌نامهٔ تبصرهٔ ۸ مادهٔ ۱۰', 'آیین‌نامهٔ تبصرهٔ ۸'] },
    { id: 'former-family', slug: 'former-family-protection-law-1353', label: 'قانون حمایت خانواده ۱۳۵۳ (سابق)', aliases: ['قانون حمایت خانواده ۱۳۵۳', 'حمایت خانواده ۱۳۵۳', 'قانون ۱۳۵۳'] },
    { id: 'bar-sandoogh', slug: 'lawyers-support-fund-law', label: 'قانون صندوق حمایت وکلا', aliases: ['قانون صندوق حمایت وکلا و کارگشایان', 'قانون صندوق حمایت', 'قانون صندوق'] },
    { id: 'sabt-ahval-ayinname', slug: 'civil-registration-regulations', label: 'آیین‌نامهٔ ثبت احوال', aliases: ['آیین‌نامهٔ ثبت احوال', 'آیین‌نامه ثبت احوال'] },
    { id: 'ejra-vahad-tolidi', slug: 'production-unit-auction-regulations', label: 'آیین‌نامهٔ بند ۲ تبصرهٔ ۴ مادهٔ ۳۴ اصلاحی قانون ثبت', aliases: ['آیین‌نامهٔ بند ۲ تبصرهٔ ۴ مادهٔ ۳۴ اصلاحی قانون ثبت', 'آیین‌نامهٔ خاص واحد تولیدی', 'آیین‌نامه خاص واحد تولیدی'] },
    { id: 'pishforosh', slug: 'building-presale-law', label: 'قانون پیش‌فروش ساختمان', aliases: ['قانون پیش‌فروش ساختمان', 'قانون پیش فروش ساختمان'] },
    { id: 'zamin-shahri', slug: 'urban-land-law', label: 'قانون زمین شهری', aliases: ['قانون زمین شهری'] },
    { id: 'dalalan', slug: 'brokers-law-1317', label: 'قانون راجع به دلالان ۱۳۱۷', aliases: ['قانون راجع به دلالان', 'قانون دلالان'] },
    { id: 'ghachagh-insan', slug: 'human-trafficking-law', label: 'قانون مبارزه با قاچاق انسان', aliases: ['قانون مبارزه با قاچاق انسان'] },
    { id: 'former-tashkil', slug: 'former-general-revolutionary-courts-law', label: 'قانون تشکیل دادگاه‌های عمومی و انقلاب (سابق)', aliases: ['قانون تشکیل دادگاه‌های عمومی و انقلاب', 'قانون تشکیل دادگاهها'] },
    { id: 'javani-jamiat', slug: 'population-family-support-law', label: 'قانون حمایت از خانواده و جوانی جمعیت', aliases: ['قانون حمایت از جوانی جمعیت و خانواده', 'قانون حمایت از خانواده و جوانی جمعیت', 'قانون جوانی جمعیت'] },
    { id: 'barname-panjom', slug: 'fifth-development-plan-law', label: 'قانون برنامهٔ پنج‌سالهٔ پنجم توسعه', aliases: ['قانون برنامهٔ پنج‌سالهٔ پنجم توسعه', 'قانون برنامه پنجم توسعه'] },
    { id: 'barname-sevom', slug: 'third-development-plan-law', label: 'قانون برنامهٔ سوم توسعه', aliases: ['قانون برنامهٔ سوم توسعه', 'قانون برنامه سوم'] },
    { id: 'eshtebahat-sabti', slug: 'registration-errors-conflicting-deeds-bill', label: 'لایحهٔ قانونی اشتباهات ثبتی و اسناد مالکیت معارض', aliases: ['لایحهٔ قانونی اشتباهات ثبتی و اسناد مالکیت معارض', 'لایحهٔ قانونی اشتباهات ثبتی', 'لایحهٔ قانونی اسناد معارض'] },
    { id: 'vosul-daramad', slug: 'government-revenues-collection-law', label: 'قانون وصول برخی از درآمدهای دولت', aliases: ['قانون وصول برخی از درآمدهای دولت و مصرف آن در موارد معین', 'قانون وصول برخی از درآمدهای دولت'] },
    { id: 'ahkam-daemi', slug: 'permanent-development-plan-provisions-law', label: 'قانون احکام دائمی برنامه‌های توسعهٔ کشور', aliases: ['قانون احکام دائمی برنامه‌های توسعهٔ کشور', 'قانون احکام دائمی برنامه‌های توسعه', 'قانون احکام دائمی'] },
    { id: 'dafatir-ayinname', slug: 'notary-offices-regulations', label: 'آیین‌نامهٔ قانون دفاتر اسناد رسمی', aliases: ['آیین‌نامهٔ اجرایی قانون دفاتر', 'آیین‌نامهٔ قانون دفاتر'] },
    { id: 'afraz-ayinname', slug: 'partition-law-regulations', label: 'آیین‌نامهٔ قانون افراز و فروش املاک مشاع', aliases: ['آیین‌نامهٔ قانون افراز'] },
    { id: 'taavoni', slug: 'cooperative-sector-law', label: 'قانون بخش تعاونی اقتصاد', aliases: ['قانون بخش تعاونی اقتصاد', 'قانون بخش تعاونی'] },
    { id: 'nezarat-ghozat', slug: 'judges-conduct-supervision-law', label: 'قانون نظارت بر رفتار قضات', aliases: ['قانون نظارت بر رفتار قضات'] },
    { id: 'matbuat', slug: 'press-law', label: 'قانون مطبوعات', aliases: ['قانون مطبوعات'] },
    { id: 'maliyat', slug: 'direct-taxation-law', label: 'قانون مالیات‌های مستقیم', aliases: ['قانون مالیات‌های مستقیم', 'قانون مالیاتها', 'مالیات‌های مستقیم'] },
    { id: 'zabitan-ayinname', slug: 'judicial-officers-regulations', label: 'آیین‌نامهٔ ضابطان دادگستری', aliases: ['آیین‌نامهٔ ضابطان دادگستری', 'آیین‌نامه ضابطان'] },
    { id: 'miyanjigari-ayinname', slug: 'criminal-mediation-regulations', label: 'آیین‌نامهٔ میانجیگری در امور کیفری', aliases: ['آیین‌نامهٔ میانجیگری در امور کیفری', 'آیین‌نامه میانجیگری در امور کیفری', 'آیین‌نامهٔ میانجیگری'] },
    { id: 'riba', slug: 'usury-law', label: 'قانون مجازات ربا', aliases: ['قانون مجازات ربا', 'قانون ربا'] },
    { id: 'modiriyat-khadamat', slug: 'civil-service-management-law', label: 'قانون مدیریت خدمات کشوری', aliases: ['قانون مدیریت خدمات کشوری', 'مدیریت خدمات کشوری'] },
    { id: 'sabt-ahval', slug: 'civil-registration-law', label: 'قانون ثبت احوال', aliases: ['قانون ثبت احوال'] },
    { id: 'tanzim-mali', slug: 'government-financial-regulations-law', label: 'قانون تنظیم بخشی از مقررات مالی دولت', aliases: ['قانون تنظیم بخشی از مقررات مالی دولت', 'قانون تنظیم بخشی'] },
    { id: 'elhagh-samandehi', slug: 'housing-organization-amendment-law', label: 'قانون الحاق موادی به قانون ساماندهی و حمایت از تولید و عرضهٔ مسکن', aliases: ['قانون الحاق موادی به قانون ساماندهی و حمایت از تولید و عرضهٔ مسکن', 'قانون الحاق موادی به قانون ساماندهی'] },
    { id: 'osul-mohakemat', slug: 'former-trial-principles-law', label: 'قانون اصول محاکمات (سابق)', aliases: ['قانون اصول محاکمات آزمایشی', 'اصول محاکمات آزمایشی', 'قانون اصول محاکمات'] },
    { id: 'elzam-ayinname-tarfe', slug: 'mandatory-registration-tariff-regulations', label: 'آیین‌نامهٔ تعرفهٔ تبصرهٔ ۱ مادهٔ ۳ قانون الزام', aliases: ['آیین‌نامهٔ تعرفهٔ تبصرهٔ ۱ مادهٔ ۳', 'آیین‌نامه تعرفه تبصره ۱ ماده ۳'] },
    { id: 'zendan', slug: 'prisons-organization-law', label: 'قانون تبدیل شورای سرپرستی زندان‌ها به سازمان زندان‌ها', aliases: ['قانون تبدیل شورای سرپرستی زندان‌ها به سازمان زندان‌ها', 'قانون تبدیل شورای سرپرستی زندانها'] },
    { id: 'bimeh-ejbari', slug: 'compulsory-insurance-law', label: 'قانون اصلاح قانون بیمهٔ اجباری مسئولیت مدنی', aliases: ['قانون اصلاح قانون بیمهٔ اجباری مسئولیت مدنی', 'قانون بیمهٔ اجباری'] },
    { id: 'niroohaye-mosallah', slug: 'armed-forces-crimes-law', label: 'قانون مجازات جرایم نیروهای مسلح', aliases: ['قانون مجازات جرایم نیروهای مسلح'] },
    { id: 'jangal', slug: 'forests-protection-law', label: 'قانون حفاظت و بهره‌برداری از جنگل‌ها و مراتع', aliases: ['قانون حفاظت و بهره‌برداری از جنگل‌ها', 'قانون حفاظت و بهره برداری از جنگلها', 'قانون جنگل‌ها'] },
    { id: 'bank-markazi', slug: 'central-bank-law-1402', label: 'قانون بانک مرکزی ۱۴۰۲', aliases: ['قانون بانک مرکزی'] },
    { id: 'tamin-ejtemaei', slug: 'social-security-law', label: 'قانون تأمین اجتماعی', aliases: ['قانون تأمین اجتماعی'] },
    { id: 'former-general-penal', slug: 'former-general-penal-code', label: 'قانون مجازات عمومی (سابق)', aliases: ['قانون مجازات عمومی'] },
    { id: 'former-justice-amendments-1356', slug: 'justice-laws-amendments-1356', label: 'قانون اصلاح پاره‌ای از قوانین دادگستری ۱۳۵۶', aliases: ['قانون اصلاح پاره‌ای از قوانین دادگستری'] },
    { id: 'elzam-ayinname-7', slug: 'mandatory-registration-regulations-article-7', label: 'آیین‌نامهٔ مادهٔ ۷ قانون الزام به ثبت رسمی', aliases: ['آیین‌نامهٔ مادهٔ ۷ قانون الزام', 'آیین‌نامهٔ مادهٔ ۷'] },
    { id: 'isar', slug: 'veterans-services-law', label: 'قانون جامع خدمات‌رسانی به ایثارگران', aliases: ['قانون جامع خدمات‌رسانی به ایثارگران', 'قانون جامع خدمات رسانی به ایثارگران', 'قانون جامع ایثارگران'] },
  ];
  const LAW_BY_ID = Object.fromEntries(LAWS.map(l => [l.id, l]));
  const COURSE_LAW = { civil: 'civil', acp: 'acp', comm: 'comm', pen: 'pen', cpp: 'cpp' };

  function courseOfDay(day) {
    if (day >= 1 && day <= 34) return 'civil';
    if (day >= 35 && day <= 61) return 'acp';
    if (day >= 62 && day <= 81) return 'comm';
    if (day >= 82 && day <= 110) return 'pen';
    if (day >= 111 && day <= 137) return 'cpp';
    if (day >= 138 && day <= 162) return 'reg';
    if (day >= 163 && day <= 178) return 'bar';
    return 'other';
  }
  function toEn(s) {
    return String(s == null ? '' : s)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  }
  function num(s) { const n = parseInt(toEn(s), 10); return Number.isFinite(n) ? n : null; }
  const _normCache = new Map();
  function norm(s) {
    const key = String(s == null ? '' : s);
    if (key.length <= 120 && _normCache.has(key)) return _normCache.get(key);
    const out = toEn(s).replace(/ق\.م\.ا\.?/g, 'قانون مجازات اسلامی').replace(/ق\.م\./g, 'قانون مدنی').replace(/ق\.ت\./g, 'قانون تجارت').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[‌\s]+/g, ' ').replace(/[ٰٔ]/g, '').trim();
    if (key.length <= 120) _normCache.set(key, out);
    return out;
  }
  const LAW_ALIASES = LAWS.flatMap(law => law.aliases.map(alias => ({ id: law.id, a: norm(alias) })));
  function lawLabel(id) { return (LAW_BY_ID[id] && LAW_BY_ID[id].label) || id || ''; }

  /* نزدیک‌ترین نام قانون به یک بازهٔ متنی؛ فاصلهٔ بیشتر از maxDist پذیرفته نمی‌شود. */
  function detectLawNear(text, start, end, maxDist) {
    const t = norm(text); const limit = maxDist == null ? 90 : maxDist;
    let best = null;
    for (const { id: lawId, a } of LAW_ALIASES) {
      { const law = { id: lawId };
        let i = t.indexOf(a);
        while (i >= 0) {
          const j = i + a.length;
          const dist = j <= start ? start - j : (i >= end ? i - end : 0);
          // «مدنی» در «آیین دادرسی مدنی» و «تجارت» در عبارت‌های دیگر نباید قانون جدا بسازد.
          const shadowed = (law.id === 'civil' && /آیین دادرسی\s*$/.test(t.slice(Math.max(0, i - 14), i)))
            || (law.id === 'comm' && (/^\s*الکترونیکی/.test(t.slice(j, j + 14)) || /لایحه(?:ٔ)? اصلاحی\s*$/.test(t.slice(Math.max(0, i - 16), i))));
          if (!shadowed && dist <= limit && (!best || dist < best.dist || (dist === best.dist && a.length > best.len))) {
            best = { id: law.id, dist, len: a.length };
          }
          i = t.indexOf(a, i + 1);
        }
      }
    }
    return best ? best.id : null;
  }
  function aliasIn(t, a) {
    let i = t.indexOf(a);
    while (i >= 0) {
      const after = t[i + a.length] || '';
      if (!/[آ-ی]/.test(after)) return i;
      i = t.indexOf(a, i + 1);
    }
    return -1;
  }
  function detectLawIn(text) {
    const found = new Set();
    const t = norm(text);
    for (const { id, a } of LAW_ALIASES) {
    if (a === 'مدنی' && !t.includes('قانون مدنی')) continue;
    if (a === 'تجارت' && !t.includes('قانون تجارت')) continue;
    if (aliasIn(t, a) >= 0) found.add(id);
  }
    if (found.has('acp')) found.delete('civil');
    if (found.has('tejarat-electronic') || found.has('eslahi-tejarat')) found.delete('comm');
    if (found.has('sabt-sherkat') || found.has('elzam-sabt') || found.has('hadnegar')) found.delete('sabt');
    if (found.has('former-family')) found.delete('family');
    if (found.has('enteghal-mal-gheyr')) found.delete('pen');
    if (found.has('bar-ayinname')) found.delete('bar-esteghlal');
    if (found.has('ejra') || found.has('civil-liability')) found.delete('civil');
    if (found.has('sabt-ayinname') || found.has('ejra-vahad-tolidi')) found.delete('sabt');
    if (['elzam-ayinname-3','elzam-ayinname-10','elzam-ayinname-tab3','elzam-ayinname-tab10','elzam-ayinname-tab8'].some(x => found.has(x))) { found.delete('elzam-sabt'); found.delete('sabt'); }
    if (found.has('ghachagh-insan')) found.delete('ghachagh');
    if (found.has('dafatir-ayinname')) found.delete('dafatir');
    if (found.has('miyanjigari-ayinname')) found.delete('cpp');
    if (found.has('malekiyat-sanati')) found.delete('comm');
    if (found.has('rent-1376') || found.has('rent-1356') || found.has('samandehi-maskan')) found.delete('civil');
    if (found.size === 1) return Array.from(found)[0];
    if (!found.size) return null;
    // عنوان چندقانونی: بلندترین نام قانونِ حاضر، قانون بخش است؛ نام کوتاهِ درون آن قانون جدا نیست.
    let best = null;
    for (const { id, a } of LAW_ALIASES) {
      if (!found.has(id)) continue;
      const i = aliasIn(t, a);
      if (i >= 0 && (!best || a.length > best.len)) best = { id, len: a.length };
    }
    return best ? best.id : null;
  }
  /* قانون صریح فقط وقتی چسبیده به ارجاع است: «مادهٔ ۱۲ قانون شوراها» یا «حمایت خانواده، مادهٔ ۱۲».
     نام قانونی که چند جمله قبل آمده، قانون این ماده نیست. */
  function detectExplicitLaw(text, start, end) {
    const after = norm(String(text || '').slice(end, end + 56));
    const before = norm(String(text || '').slice(Math.max(0, start - 56), start));
    let best = null;
    const consider = (id, dist, len) => {
      if (!best || dist < best.dist || (dist === best.dist && len > best.len)) best = { id, dist, len };
    };
    for (const { id: lawId, a } of LAW_ALIASES) {
      { const law = { id: lawId };
        const ai = after.indexOf(a);
        if (ai >= 0 && ai <= 20 && /^[\s،:()\-–—]*(?:مکرر)?[\s،:()\-–—]*(?:اصلاحی|الحاقی)?[\s،:()\-–—]*(?:در|طبق)?[\s،:()\-–—]*$/.test(after.slice(0, ai))) consider(law.id, ai, a.length);
        const bi = before.lastIndexOf(a);
        if (a === 'مدنی' && bi >= 0 && /(?:مسؤولیت|مسئولیت)\s*$/.test(before.slice(0, bi))) continue;
        if (bi >= 0) {
          const gap = before.slice(bi + a.length);
          const clauseBeforeAlias = before.slice(Math.max(before.lastIndexOf('؛', bi), before.lastIndexOf('.', bi), before.lastIndexOf('|', bi)) + 1, bi);
          if (!/(?:ماده|مواد)\s*[0-9]/.test(clauseBeforeAlias) && gap.length <= 24 && /^[\s،,:()\-–—]*(?:[0-9]{4}\s*)?(?:در|طبق|به موجب)?[\s،,:()\-–—]*$/.test(gap)) consider(law.id, gap.length + 2, a.length);
        }
      }
    }
    return best ? best.id : null;
  }
  function defaultLawForDay(day) {
    if ([66, 67, 68, 69].includes(day)) return 'eslahi-tejarat';
    if ([72, 73, 74].includes(day)) return 'sodoor-chek';
    if ([79, 80, 108, 110, 152, 153, 161, 162, 164, 165, 174, 175, 176, 177, 178].includes(day)) return null;
    if (day >= 166 && day <= 173) return 'bar-ayinname';
    const course = courseOfDay(day);
    if (COURSE_LAW[course]) return COURSE_LAW[course];
    if (course === 'reg') {
      if (day === 143 || day === 144) return 'dafatir';
      if (day >= 145 && day <= 147) return 'ejra-ayinname';
      if (day === 148) return 'afraz';
      if (day === 149) return 'taeen-taklif';
      if (day === 150 || day === 151) return 'elzam-sabt';
      if (day >= 154 && day <= 160) return 'hesbi';
      return 'sabt';
    }
    return null;
  }
  const LAW_MAX_ARTICLE = { family: 58, shora: 41, hesbi: 378, sabt: 164, dafatir: 80, afraz: 20, 'taeen-taklif': 20, 'elzam-sabt': 15, hadnegar: 20, 'bar-keyfiyat': 10, 'bar-vokala': 58, 'bar-esteghlal': 26, 'bar-ayinname': 164, 'bar-sandoogh': 30, bazar: 60, 'tosee-abzar': 18, tasfiye: 58, 'sodoor-chek': 30, davari: 36, 'tejarat-electronic': 81, masraf: 22, atfal: 51, ghachagh: 80, mokhadder: 46, ekhlal: 10, 'malekiyat-sanati': 150, 'civil-liability': 16, 'rent-1376': 13, 'rent-1356': 32, tashil: 10, isar: 70, kahesh: 15, tashdid: 10, 'enteghal-mal-gheyr': 10, 'elzam-ayinname-3': 32, 'elzam-ayinname-10': 45, 'elzam-ayinname-tab3': 55, 'elzam-ayinname-tab10': 20, 'elzam-ayinname-tab8': 20, mahkumiyat: 30, ejra: 250, cpp: 700, acp: 600, civil: 1335, comm: 600, 'eslahi-tejarat': 300, 'sabt-ayinname': 220, 'ejra-ayinname': 220, 'sabt-ahval-ayinname': 40, 'takhallofat-edari': 27, dalalan: 20, 'afraz-ayinname': 20, 'dafatir-ayinname': 80, maliyat: 300, 'zabitan-ayinname': 40, 'barname-sheshom': 120, 'barname-haftom': 120, 'miyanjigari-ayinname': 40, 'samandehi-maskan': 20, 'modiriyat-khadamat': 130, 'sabt-ahval': 60, 'tanzim-mali': 120, 'elhagh-samandehi': 30, 'osul-mohakemat': 300, 'elzam-ayinname-tarfe': 40, 'zamin-shahri': 20, 'zendan': 30, 'bimeh-ejbari': 40, 'niroohaye-mosallah': 150, 'samane-ayinname': 60, 'sabt-sherkat': 20, 'dafatir-ayinname': 100, 'afraz-ayinname': 30, pishforosh: 30, rayane: 756, tazirat: 756, pen: 728, riba: 10, 'former-family': 30, 'ejra-vahad-tolidi': 30, 'sabt-ahval-ayinname': 40, owghaf: 30, family: 58 };
  function lawPlausible(law, article) {
    if (!law || article == null) return !!law;
    if (law === 'pen') return article <= 728;
    if (law === 'tazirat') return article >= 498 && article <= 756;
    const max = LAW_MAX_ARTICLE[law];
    return !max || article <= max;
  }
  /* «مواد ۲۸ تا ۳۶ آیین‌نامه» و «مادهٔ ۱ لایحه و مادهٔ ۲ آیین‌نامه» در یک سرتیتر:
     قانون هر بازه از برچسب چسبیده به همان بازه خوانده می‌شود، نه از کل سرتیتر. */
  function headingLawForArticle(heading, article, sourceDay) {
    const hd = String(heading || '');
    const re = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
    let m;
    while ((m = re.exec(hd))) {
      const from = num(m[1]), to = m[2] ? num(m[2]) : from;
      if (!(article >= from && article <= to)) continue;
      const tail = hd.slice(m.index + m[0].length, m.index + m[0].length + 90);
      const seg = tail.split(/(?:مواد|مادهٔ?|ماده)\s*[0-9۰-۹]/)[0];
      let law = detectExplicitLaw(hd, m.index, m.index + m[0].length);
      if (!law && courseOfDay(sourceDay) === 'bar' && /^\s*آیین‌نامه/.test(seg)) law = 'bar-ayinname';
      if (!law && courseOfDay(sourceDay) === 'bar' && /^\s*لایحه/.test(seg)) law = 'bar-esteghlal';
      if (!law) law = detectLawIn(seg);
      if (law && lawPlausible(law, article)) return law;
    }
    return null;
  }

  const EXCLUDED = /افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی و نخ روایی|تست‌های تألیفی|تمرین تستی|تست‌ها|سؤال‌های واقعی|سوال‌های واقعی|سؤالات واقعی|سوالات واقعی|سؤال واقعی|پاسخنامه|کلید تست|فلش‌کارت|تمرین شفاهی|خودآزمایی|آزمون\s*[0-9۰-۹]+\s*(?:سؤالی|سوالی|تستی)|آزمون(?:\s+\S+){0,3}:\s*[0-9۰-۹]+\s*تست|(?:^|\/)\s*[0-9۰-۹]+[-.]\s*[0-9۰-۹]+\s*تست(?:\s|$|\/)|تمرین تستی،\s*[0-9۰-۹]+\s*سؤال|آزمون جامع|ایستگاه شفاهی/;
  function isExcludedSection(trail) {
    // عنوان روز («آزمون جامع» در H1 روزهای ۹۰ و ۱۳۷) کل روز را حذف نمی‌کند.
    const tr = trail || []; const t = (tr.length > 1 && /^روز\s/.test(tr[0] || '') ? tr.slice(1) : tr).join(' / ');
    if (/پاسخ پرونده/.test(t)) return false;
    return EXCLUDED.test(t);
  }

  const N = '[0-9۰-۹٠-٩]+';
  const REF_RE = new RegExp([
    // رأی وحدت رویه / رأی شماره
    '(?<prec>رأی\\s+وحدت\\s+رویه(?:ٔ|ی)?\\s*(?:شمارهٔ?\\s*)?(?<precNum>' + N + '))',
    '(?<prec2>رأی\\s+(?:شمارهٔ?\\s*)?(?<prec2Num>' + N + '))',
    // نظریهٔ مشورتی شماره
    '(?<adv>نظریهٔ?\\s+(?:مشورتی\\s+)?(?:شمارهٔ?\\s*)?(?<advNum>' + N + '\\s*/\\s*' + N + '\\s*/\\s*' + N + '))',
    // بند/تبصرهٔ ماده، مواد بازه‌ای و فهرستی، مادهٔ منفرد
    '(?<art>(?:بند(?:ها)?ی?ٔ?\\s*(?<band>' + N + '|الف|ب|پ|ت|ث|ج|چ|ح|خ|د|ذ|ر|ز|ژ|س|ش|ص|ض|ط|ظ|ع|غ|ف|ق|ک|گ|ل|م|ن|ه|ی)\\s+(?:و\\s+بند\\s*(?:' + N + '|[الف-ی])\\s+)?)?(?:تبصرهٔ?\\s*(?<tab>' + N + ')?\\s*)?(?:مواد|مادهٔ?|ماده)\\s*(?<a1>' + N + ')(?:\\s*(?<mokFlag>مکرر)(?:\\s*(?<mok>' + N + '))?)?(?:\\s*(?:تا|-|–)\\s*(?<a2>' + N + '))?(?:\\s*[،,]\\s*' + N + '(?![0-9۰-۹٠-٩])(?!\\s*(?:دقیقه|روز|ماه|سال|ریال|تومان|درصد|نفر|متر|کیلو))(?:\\s*مکرر(?:\\s*' + N + ')?)?(?:\\s*(?:تا|-|–)\\s*' + N + ')?)*(?:\\s*و\\s*' + N + '(?![0-9۰-۹٠-٩])(?!\\s*(?:دقیقه|روز|ماه|سال|ریال|تومان|درصد|نفر|متر|کیلو))(?:\\s*مکرر(?:\\s*' + N + ')?)?(?:\\s*(?:تا|-|–)\\s*' + N + ')?)*)',
    // روز دیگر
    '(?<dayRef>روز\\s+(?<dayNum>' + N + '))',
  ].join('|'), 'g');

  function parseReferenceMatch(m, ctx) {
    const g = m.groups || {};
    const text = m[0];
    if (g.prec || g.prec2) {
      const pn = num(g.precNum || g.prec2Num);
      if (!pn || pn > 1000) return null; // «رأی ۱۳۷۵» سال رأی است، شمارهٔ وحدت رویه نیست
      return { kind: 'precedent', text, start: m.index, end: m.index + text.length, number: pn };
    }
    if (g.adv) {
      return { kind: 'advisory', text, start: m.index, end: m.index + text.length, number: toEn(g.advNum).replace(/\s+/g, '') };
    }
    if (g.dayRef) {
      const d = num(g.dayNum);
      const after = (ctx.paragraph || '').slice(m.index + text.length, m.index + text.length + 14);
      if (!d || d < 1 || d > 178 || d === ctx.sourceDay) return null;
      if (/^\s*از\s*[0-9۰-۹]/.test(after)) return null; // «روز ۱ از ۲۲» ارجاع به روز آموزشی نیست
      if (/روزهای|هر روز/.test((ctx.paragraph || '').slice(Math.max(0, m.index - 8), m.index + text.length))) return null;
      const para = ctx.paragraph || '';
      if (para.trim().startsWith('|')) return null; // «روز ۳» در جدول می‌تواند روز سوم همان درس باشد
      if (/شماره‌گذاری قدیم|نقشه راه این روز|روز\s*[0-9۰-۹]+\s*بود/.test(para)) return null;
      if (!/منتقل|مراجعه|تفصیل|خوانده می‌شود|می‌آید|پیوند|در روز|به روز|روز\s*[0-9۰-۹]+\s*(?:مدنی|تجارت|جزا|ثبت|حسبی|وکالت|آیین)|روز\s*[0-9۰-۹]+\s*(?:است|می‌شود)/.test(para)) return null;
      return { kind: 'day', text, start: m.index, end: m.index + text.length, day: d };
    }
    if (g.art) {
      const a1 = num(g.a1);
      if (!a1 || a1 > 3000) return null;
      const kw = text.search(/مواد|ماده/);
      const tail = kw >= 0 ? text.slice(kw) : text;
      const list = []; const listMokarrar = []; let to = null; let mokarrar = null;
      const tokenRe = new RegExp('(' + N + ')(\\s*مکرر(?:\\s*(' + N + '))?)?(\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
      let tm; let first = true;
      while ((tm = tokenRe.exec(tail))) {
        const val = num(tm[1]); if (!val || val > 3000) continue;
        const isMok = !!tm[2]; const mokNum = tm[3] ? num(tm[3]) : null;
        const rangeTo = tm[5] ? num(tm[5]) : null;
        if (first && rangeTo && /^\s*(?:مواد|مادهٔ?|ماده)\s*[0-9۰-۹٠-٩]+(?:\s*مکرر)?\s*(?:تا|-|–)\s*[0-9۰-۹٠-٩]+\s*$/.test(tail)) to = rangeTo;
        list.push(val); listMokarrar.push(isMok);
        if (first) mokarrar = isMok ? mokNum : null;
        if (rangeTo && !to) {
          // عضو بازه‌ای در فهرست مرکب: هر دو سر بازه عضو فهرست‌اند، بازهٔ ساده ساخته نمی‌شود.
          if (rangeTo > val && rangeTo - val <= 200) { for (let x = val + 1; x <= rangeTo; x++) { list.push(x); listMokarrar.push(false); } }
          else { list.push(rangeTo); listMokarrar.push(false); }
        }
        first = false;
      }
      if (to && to < a1) return null;
      if (to) { list.length = 0; list.push(a1); listMokarrar.length = 0; listMokarrar.push(!!g.mokFlag); }
      return {
        kind: 'article', text, start: m.index, end: m.index + text.length,
        article: a1, to: to || null, list: list.length ? list : [a1],
        listMokarrar: listMokarrar.length ? listMokarrar : [!!g.mokFlag],
        band: g.band ? num(g.band) : null, bandLabel: g.band && !num(g.band) ? g.band : null, tab: g.tab ? num(g.tab) : null,
        mokarrar,
      };
    }
    return null;
  }

  function scoreTarget(t, ctx, explicitLaw, ref) {
    let s = t.priority || 50;
    if (t.day === ctx.sourceDay) s += s >= 80 ? 55 : s >= 55 ? 25 : 5;
    // مقصد اصلی صلاحیت خانواده/صلح در آیین دادرسی مدنی است، نه ذکر گذرای آن در روز مدنی.
    if ((t.law === 'shora' || t.law === 'family') && courseOfDay(t.day) === 'acp') s += 25;
    if ((t.law === 'shora' || t.law === 'family') && /صلاحیت/.test(t.heading || '')) s += 15;
    if (t.law === 'shora' && /دادگاه صلح/.test(t.heading || '')) s += 90;
    if (/بند الف/.test(t.heading || '') && ref.band == null && ref.tab == null) s -= 80;
    if (/تبصره آن/.test(t.heading || '')) s += 60;
    if (explicitLaw) s += 15;
    if (/مرور/.test(t.heading || '') && ctx.sourceDay !== t.day) s -= 45;
    if (t.day === 134 && ctx.sourceDay !== 134) s -= 70; // روز مرور مرحله‌ای مقصد اصلی نیست
    if (t.day === 163 && ctx.sourceDay !== 163) s -= 180; // نقشه منابع روز ۱۶۳
    if (/برداشت‌های رایج|اشارهٔ گذرا|نقشهٔ مواد/.test(t.heading || '')) s -= 65;
    if (/تله‌های آزمون|دام‌های آزمونی|تله‌های این روز/.test(t.heading || '')) s -= 55;
    if (ref && ref.law === 'shora' && ref.article === 12 && ref.tab === 4) s += t.day === 37 ? 120 : t.day === 36 ? -80 : 0;
    if (/^شرح (?:ماده‌به‌ماده|قیدمحور)/.test(t.heading || '')) s -= 18;
    if ((t.priority || 50) <= 40 && ctx.sourceDay !== t.day) s -= 25;
    if (/جدول ماده‌ها و نکات کلیدی/.test(t.heading || '') && ctx.sourceDay !== t.day && !t.exact) s -= 35;
    if ((t.priority || 50) <= 40) s -= 18;
    if (/^(?:[0-9۰-۹]+[-.]\s*)?(?:رأی|نظریه)/.test(t.heading || '') && ref && ref.kind === 'article') s -= 45;
    if (/جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|نقشه راه|آرایی که به روزهای بعد|راهنمای برچسب‌ها/.test(t.heading || '')) s -= 90;
    if (/جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|جدول مرور|مرور سریع/.test(t.heading || '')) s -= 55;
    if (ref && (ref.kind === 'advisory' || ref.kind === 'precedent') && /نظری[هات]|رویه|رأی وحدت|وحدت رویه/.test(t.heading || '')) s += 45;
    if (ref && (ref.kind === 'advisory' || ref.kind === 'precedent') && t.day === ctx.sourceDay) s += 75;
    if (ref && ref.kind === 'article' && /مکرر/.test(ref.text || '')) s += /مکرر/.test((t.heading || '') + ' ' + (t.anchor || '')) ? 90 : -60;
    if (t.from != null && t.to != null) {
      const width = t.to - t.from;
      s -= ref && ref.to ? Math.min(20, width / 4) : Math.min(45, width * 2);
    }
    if (ref && ref.kind === 'article' && ref.list && ref.list.length === 1) {
      const hn = norm(t.heading || '').replace(/^(?:\d+(?:-\d+)?[-.]\s*){0,2}/, '');
      if (hn.startsWith('ماده ' + ref.article + ' ') || hn.startsWith('ماده ' + ref.article + ' —') || hn.startsWith('ماده ' + ref.article + ' -') || hn === 'ماده ' + ref.article) s += 22;
      else if (new RegExp('ماده ' + ref.article + '(?:\\s|$)').test(hn)) s += 10;
      if (/تبصره/.test(hn) && ref.tab == null) s -= 28;
      if (/^بند \d+ ماده/.test(hn) && ref.band == null) s -= 20;
      if (/بند/.test(hn) && ref.band == null && ref.tab == null) s -= 45;
    }
    if (ref && ref.kind === 'article' && ref.law === 'hadnegar' && ref.article === 2) {
      const cadastreExact = t.day === 138 && t.from === 2 && t.to === 2;
      s += cadastreExact ? 80 : -40;
    }
    if (ref && ref.kind === 'article' && ref.band != null) {
      const hn3 = norm(t.heading || '');
      const bandMatch = new RegExp('بند\\s*' + ref.band + '\\s+ماده\\s*' + ref.article).test(hn3);
      const rangeM = hn3.match(/بندهای (\d+) تا (\d+)/);
      if (rangeM) s += (ref.band >= +rangeM[1] && ref.band <= +rangeM[2]) ? 85 : -70;
      else s += bandMatch ? 65 : -25;
    }
    if (ref && ref.kind === 'article' && ref.tab != null) {
      const hn2 = norm(t.heading || '');
      const exactTab = new RegExp('تبصره ' + ref.tab + ' ماده ' + ref.article).test(hn2);
      const otherTab = /تبصره \d+ ماده/.test(hn2) && !exactTab;
      s += exactTab ? 85 : otherTab ? -45 : /تبصره/.test(hn2) ? 40 : -15;
    }
    if (ref && ref.kind === 'article' && !/مکرر/.test(ref.text || '') && /مکرر/.test(t.heading || '')) s -= 130;
    if (ref && ref.kind === 'article' && ref.list && ref.list.length === 1 && !ref.to) {
      const ranges = [];
      let hrm; const hrRe = /(?:مواد|ماده) (\d+)(?: تا (\d+))?((?: و \d+)*)/g;
      const hnAll = norm(t.heading || '');
      while ((hrm = hrRe.exec(hnAll))) {
        ranges.push([+hrm[1], hrm[2] ? +hrm[2] : +hrm[1]]);
        for (const extra of (hrm[3] || '').match(/\d+/g) || []) ranges.push([+extra, +extra]);
      }
      if (ranges.length && !ranges.some(([a, b]) => ref.article >= a && ref.article <= b)) s -= 55;
      if (/پیوند با کلیات|نکات مقایسه‌ای|مقایسه با|در برابر/.test(t.heading || '')) s -= 35;
    }
    if (t.exact && ref && ref.kind === 'article') {
      const exactMatch = ref.to ? (t.from === ref.article && t.to === ref.to)
        : ((ref.list.length === 1 && t.from === ref.article && t.to === ref.article) ||
          (t.from === Math.min(...ref.list) && t.to === Math.max(...ref.list) && ref.list.length === t.to - t.from + 1));
      s += exactMatch ? 30 : 6;
    } else if (t.exact) s += 6;
    return s;
  }
  function dedupeTargets(list) {
    const seen = new Map();
    for (const t of list) {
      const k = t.day + '|' + norm(t.heading || '').replace(/\[[^\]]*(?:تأییدشده|تاییدشده|حل‌نشده|اجتهادی)[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!seen.has(k) || t._score > seen.get(k)._score) seen.set(k, t);
    }
    return Array.from(seen.values()).sort((a, b) => b._score - a._score);
  }
  function finish(ref, candidates, ctx, explicitLaw) {
    // مقصدی که صریحاً بند/تبصرهٔ دیگری از همان ماده است، مقصد این ارجاع نیست.
    if (ref.kind === 'article' && (ref.band != null || ref.bandLabel || ref.tab != null)) {
      candidates = candidates.filter(t => {
        const hn = norm(t.heading || '');
        if (ref.band != null) {
          const bm = hn.match(/بند (\d+) ماده (\d+)/);
          if (bm && +bm[2] === ref.article && +bm[1] !== ref.band) return false;
          const br = hn.match(/بندهای (\d+) تا (\d+)/);
          if (br && !(ref.band >= +br[1] && ref.band <= +br[2])) return false;
          const bl = hn.match(/بندهای ((?:\d+)(?:\s*(?:و|،)\s*\d+)+)/);
          if (bl && !(bl[1].match(/\d+/g) || []).map(Number).includes(ref.band)) return false;
        }
        if (ref.tab != null) {
          const tm = hn.match(/تبصره (\d+) ماده (\d+)/);
          if (tm && +tm[2] === ref.article && +tm[1] !== ref.tab) return false;
        }
        return true;
      });
    }
    let scored = dedupeTargets(candidates.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
    // جدول پوشش/عنوان روز مقصد آموزشی نیست؛ اگر مقصد آموزشی هست حذف، وگرنه بی‌مقصد.
    const teaching = scored.filter(t => !/جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|نقشه راه/.test(t.heading || '') && !/^روز \d+/.test(t.heading || ''));
    if (teaching.length) scored = teaching;
    const nonGeneric = scored.filter(t => {
      if (/جدول ماده‌ها/.test(t.heading || '') && (t.priority || 0) >= 85) return true;
      return !/نکات مقایسه‌ای|رویه و منبع|رویه، منبع/.test(t.heading || '') && !(/جدول ماده‌ها/.test(t.heading || '') && t.day !== ctx.sourceDay);
    });
    if (nonGeneric.length) scored = nonGeneric;
    else if (scored.length && ref.kind === 'article') return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
    // ارجاع کلی به مادهٔ چندبندی: زیربخش‌های بندمحور همه باید بیایند، نه فقط نخستین.
    if (ref.kind === 'article' && ref.band == null && !ref.bandLabel && ref.tab == null && ref.list && ref.list.length === 1 && !ref.to) {
      const sub = scored.filter(t => {
        const hn = norm(t.heading || '').replace(/^(?:\d+(?:-\d+)?[-.]\s*){0,2}/, '');
        return new RegExp('^(?:ماده ' + ref.article + ' [الف-ی](?: |—|-)|ماده ' + ref.article + '[، ]+بند|بندهای? \d+ تا \d+|بند \d+ ماده ' + ref.article + ')').test(hn)
          || (t.from === ref.article && t.to === ref.article && /بندهای? \d+/.test(hn));
      });
      const parent = scored.filter(t => !sub.includes(t) && (t.to - t.from) >= 0 && /ماده/.test(t.heading || '') && !/بند/.test(norm(t.heading || '')));
      const clauseContext = /بندهای?\s*[0-9۰-۹]+\s*تا\s*[0-9۰-۹]+/.test(ctx.paragraph || '');
      if (sub.length >= 2 && (!parent.some(t => t.from === ref.article && t.to === ref.article) || clauseContext || sub.some(t => t.day === ctx.sourceDay))) {
        const sameDaySub = sub.filter(t => t.day === ctx.sourceDay);
        const chosenSub = sameDaySub.length >= 2 ? sameDaySub : sub;
        return Object.assign(ref, { status: 'choices', choices: chosenSub.map(stripScore), reason: 'multiple-targets' });
      }
    }
    // سرتیتر مادر کنار سرتیتر دقیقِ همان روز انتخاب بی‌جهت نمی‌سازد.
    if (ref.kind === 'article' && ref.list && ref.list.length === 1 && !ref.to) {
      const narrow = scored.filter(t => t.from === ref.article && t.to === ref.article && t.priority >= 85);
      if (narrow.length) scored = scored.filter(t => t === narrow[0] || !(narrow.some(n => n.day === t.day && n.from >= t.from && n.to <= t.to) && !(t.from === ref.article && t.to === ref.article && t.priority >= 85)));
    }
    // ذکر بدنه‌ای کم‌اولویت (۴۰) کنار مقصد سرتیتری/رویه‌ای (≥۹۰) مقصد رقیب نیست؛
    // اما اگر قوی‌ترین مقصد فقط خط بولد (۸۵) است، بخش آموزشی هم‌روز (مثل رأی ۵۳۶ روز ۷۲) می‌ماند.
    const maxPriority = scored.reduce((a, t) => Math.max(a, t.priority || 0), 0);
    if (maxPriority >= 80) scored = scored.filter(t => (t.priority || 0) > 40 ||
      ((ref.kind === 'precedent' || ref.kind === 'advisory') && t.day === ctx.sourceDay && maxPriority < 90));
    if (ref.kind === 'article') {
      const exactStrong = scored.filter(t => (t.priority || 0) >= 85 && (t.to - t.from) <= (ref.to ? ref.to - ref.article + 4 : 12));
      if (exactStrong.length) scored = scored.filter(t => !((t.to - t.from) >= 20 && t.from <= ref.article && !exactStrong.includes(t)));
    }
    if ((ref.kind === 'precedent' || ref.kind === 'advisory') && scored.some(t => (t.priority || 0) >= 90)) {
      scored = scored.filter(t => (t.priority || 0) >= 90 || (t.day === ctx.sourceDay && (t.priority || 0) > 45));
    } else if ((ref.kind === 'precedent' || ref.kind === 'advisory') && scored.some(t => (t.priority || 0) >= 80)) {
      scored = scored.filter(t => (t.priority || 0) > 45 || t.day === ctx.sourceDay);
    }
    // والدِ هم‌روز/هم‌قانون کنار فرزند دقیق، و مقصد گذرا کنار مقصد آموزشی، choice نمی‌سازد.
    if (ref.kind === 'article' && scored.length > 1) {
      const prunedParent = scored.filter(t => !scored.some(o => o !== t && o.day === t.day && o.law === t.law &&
        o.from >= t.from && o.to <= t.to && (o.to - o.from) < (t.to - t.from) && (o.priority || 0) >= 80));
      if (prunedParent.length) scored = prunedParent;
      const nonTransient = scored.filter(t => !/برداشت‌های رایج|جدول پوشش|نقشهٔ مواد/.test(t.heading || ''));
      if (nonTransient.length && nonTransient.length < scored.length && nonTransient.some(t => (t.priority || 0) >= 80)) scored = nonTransient;
    }
    if (scored.length && scored.every(t => (t.priority || 0) <= 40) && !(ref.to && scored.some(t => t.from === ref.article && t.to === ref.to)) && (ref.kind === 'article' || !scored.some(t => t.day === ctx.sourceDay))) {
      return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
    }
    if (!scored.length) return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
    const top = scored[0];
    const near = scored.filter(t => top._score - t._score <= 5);
    if (near.length > 1 && near.every(t => t.day === top.day)) return Object.assign(ref, { status: 'linked', target: stripScore(top) });
    if (near.length > 1 && top.day === ctx.sourceDay && (top.priority || 0) >= 85) return Object.assign(ref, { status: 'linked', target: stripScore(top) });
    if (near.length > 1) {
      const pruned = near.filter(t => !near.some(o => o !== t && o.day === t.day && o.law === t.law && o.from >= t.from && o.to <= t.to && (o.to - o.from) < (t.to - t.from)));
      if (pruned.length === 1) return Object.assign(ref, { status: 'linked', target: stripScore(pruned[0]) });
      return Object.assign(ref, { status: 'choices', choices: pruned.slice(0, 6).map(stripScore), reason: 'multiple-targets' });
    }
    return Object.assign(ref, { status: 'linked', target: stripScore(top) });
  }
  function stripScore(t) { const c = Object.assign({}, t); delete c._score; return c; }

  function lastLawBefore(text, pos) {
    const t = norm(String(text || '').slice(0, pos));
    let best = null;
    for (const { id: lawId, a } of LAW_ALIASES) {
      const law = { id: lawId }; let i = t.lastIndexOf(a);
      while (i > 0 && /[آ-ی]/.test(t[i + a.length] || '')) i = t.lastIndexOf(a, i - 1);
      if (i === 0 && /[آ-ی]/.test(t[a.length] || '')) i = -1;
      if (i >= 0 && (!best || i + a.length > best.i + best.len || (i + a.length === best.i + best.len && a.length > best.len))) best = { id: law.id, i, len: a.length };
    }
    return best ? best.id : null;
  }
  function lawSlug(id) { return (LAW_BY_ID[id] && LAW_BY_ID[id].slug) || id || 'unknown-law'; }
  /* شناسهٔ یکتای قانون‌محور مستند؛ شمارهٔ ماده به‌تنهایی هرگز شناسه نیست. */
  function documentId(ref) {
    if (!ref) return null;
    if (ref.kind === 'precedent') return (ref.precedentType === 'admin' ? 'admin-precedent:' : 'unification-precedent:') + ref.number;
    if (ref.kind === 'advisory') return 'advisory-opinion:' + ref.number;
    if (ref.kind === 'day') return 'study-day:' + ref.day;
    if (ref.memberLaws && ref.list && ref.list.length > 1 && new Set(ref.memberLaws).size > 1) {
      return 'mixed:' + ref.list.map((a, i) => lawSlug(ref.memberLaws[i]) + ':' + a + ((ref.listMokarrar || [])[i] ? '-mokarrar' : '')).join('+');
    }
    const slug = lawSlug(ref.law || (ref.target && ref.target.law));
    const listHasMarker = ref.list && ref.list.length > 1 && (ref.listMokarrar || []).some(Boolean);
    const base = slug + ':' + (listHasMarker
      ? 'articles-' + ref.list.map((a, i) => String(a) + (ref.listMokarrar[i] ? '-mokarrar' : '')).join('-')
      : ref.article + (ref.mokarrar != null ? ':mokarrar-' + ref.mokarrar : ref.mokarrar === null && /مکرر/.test(ref.text || '') ? ':mokarrar' : ''));
    let id = base;
    if (ref.to) id += '-' + ref.to;
    else if (!listHasMarker && ref.list && ref.list.length > 1) id += '+' + ref.list.slice(1).join('+');
    if (ref.band != null) id += ':clause-' + ref.band; else if (ref.bandLabel) id += ':clause-' + ref.bandLabel;
    if (ref.tab != null) id += ':note-' + ref.tab;
    else if (/تبصره/.test(ref.text || '')) id += ':note';
    return id;
  }
  function registryStatus(ref) {
    return ref.status === 'linked' ? 'resolved' : ref.status === 'choices' ? 'ambiguous' : 'unresolved';
  }
  const _lawCache = new WeakMap();
  function intervalsForLaw(index, law) {
    let byLaw = _lawCache.get(index);
    if (!byLaw) { byLaw = new Map(); _lawCache.set(index, byLaw); }
    if (!byLaw.has(law)) byLaw.set(law, (index.intervals || []).filter(t => !law || t.law === law));
    return byLaw.get(law);
  }
  function resolveReference(ref, ctx, index) {
    ctx = ctx || {}; index = index || root.__EK_REF_INDEX || { intervals: [], precedents: {}, advisories: {}, days: {} };
    if (ref.kind === 'day') {
      if (ctx.sourceDay === 65 && ref.day === 6 && /مواعد مجامع سهامی/.test(ctx.paragraph || '')) ref.day = 67;
      const d = index.days[ref.day] || index.days[String(ref.day)];
      if (!d) return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      return Object.assign(ref, { status: 'linked', target: { day: ref.day, heading: d.heading, title: d.title, law: null, anchor: d.heading } });
    }
    if (ref.kind === 'precedent' || ref.kind === 'advisory') {
      if (ref.kind === 'precedent' && /هیأت عمومی دیوان عدالت اداری|هیئت عمومی دیوان عدالت اداری/.test((ctx.paragraph || '').slice(ref.end, ref.end + 60))) {
        ref.precedentType = 'admin';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      const table = ref.kind === 'precedent' ? index.precedents : index.advisories;
      const cands = (table && (table[ref.number] || table[String(ref.number)])) || [];
      return finish(ref, cands, ctx, false);
    }
    // ماده
    const paragraph = ctx.paragraph || ref.text;
    const pStart = ctx.paragraphStart != null ? ctx.paragraphStart + ref.start : paragraph.indexOf(ref.text);
    const pEnd = pStart >= 0 ? pStart + ref.text.length : ref.end;
    let law = pStart >= 0 ? detectExplicitLaw(paragraph, pStart, pEnd) : null;
    let explicitLaw = !!law; let lawSource = law ? 'explicit-near' : null;
    if (pStart >= 0 && /آیین‌نامهٔ?\s*$/.test(paragraph.slice(Math.max(0, pStart - 16), pStart)) &&
        ((ref.article === 3 || ref.article === 10) || (ref.article === 10 && [3, 8, 10].includes(ref.tab)))) {
      law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article';
    }
    if (!law && pStart >= 0 && /^\s*آن قانون/.test(paragraph.slice(pEnd, pEnd + 16))) {
      const before = norm(paragraph.slice(0, pStart));
      let bestPos = -1;
      for (const cand of LAWS) for (const a of cand.aliases) {
        const pos = before.lastIndexOf(norm(a));
        if (pos > bestPos && a.length >= 4) { bestPos = pos; law = cand.id; }
      }
      if (law) { explicitLaw = true; lawSource = 'antecedent-that-law'; }
    }
    if (!law && pStart >= 0 && paragraph.trim().startsWith('|')) {
      // جدول پوشش: نام قانون در ستون اول همان ردیف است.
      const firstCell = paragraph.split('|')[1] || '';
      law = detectLawIn(firstCell);
      explicitLaw = !!law; if (law) lawSource = 'coverage-table-row';
    }
    if (!law && courseOfDay(ctx.sourceDay) === 'bar' && pEnd >= 0 &&
        /^\s*آیین‌نامه/.test(paragraph.slice(pEnd, pEnd + 24))) {
      law = 'bar-ayinname'; explicitLaw = true; lawSource = 'explicit-near';
    }
    const window = pStart >= 0 ? paragraph.slice(Math.max(0, pStart - 70), pEnd + 70) : '';
    const clause = pStart >= 0 ? paragraph.slice(Math.max(paragraph.lastIndexOf('؛', pStart - 1), paragraph.lastIndexOf('.', pStart - 1), paragraph.lastIndexOf('،', pStart - 1)) + 1,
      Math.min(...[paragraph.indexOf('؛', pEnd), paragraph.indexOf('.', pEnd)].filter(i => i >= 0).concat([paragraph.length]))) : '';
    const nearText = paragraph.slice(Math.max(0, pStart - 45), Math.min(paragraph.length, pEnd + 45));
    // fresh18: قانون خاص بافت و نفی نسخ.
    {
      const around18 = paragraph.slice(Math.max(0, pStart - 360), pEnd + 360);
      const before18 = paragraph.slice(Math.max(0, pStart - 220), pStart);
      const after18 = paragraph.slice(pEnd, pEnd + 120);
      if (ref.article === 36 && /تشکیل دادگاه‌های صلح|قانون شوراها|دادگاه صلح/.test(around18)) { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-36'; }
      else if (ref.article === 12 && /انجمن‌های حمایت از مصرف‌کننده|حمایت مصرف‌کنندگان|وظایف: آگاه‌سازی/.test(around18)) { law = 'masraf'; explicitLaw = true; lawSource = 'context-masraf-association-12'; }
      else if (ref.article === 34 && /رأی داوری/.test(before18.slice(-60))) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-award-34'; }
      else if (/قانون بانک مرکزی/.test(after18)) { law = 'bank-markazi'; explicitLaw = true; lawSource = 'explicit-bank-markazi'; }
      else if (ref.article === 11 && /آیین‌نامهٔ خاص/.test(after18)) { law = 'ejra-vahad-tolidi'; explicitLaw = true; lawSource = 'context-ejra-special-11'; }
      else if (/قانون تأمین اجتماعی/.test(after18)) { law = 'tamin-ejtemaei'; explicitLaw = true; lawSource = 'explicit-tamin'; }
      else if (/برنامهٔ سوم/.test(after18)) { law = 'barname-sevom'; explicitLaw = true; lawSource = 'explicit-barname-sevom'; }
      else if (ref.article === 5 && (ref.mokarrar || (ref.listMokarrar || [])[0] || /مکرر/.test(ref.text || '')) && /سوء ?اثر بانکی|چک/.test(around18)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-5mokarrar'; }
      else if (ctx.sourceDay === 110 && ref.article === 9 && /چک|قابل تعقیب کیفری/.test(around18)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-9'; }
      else if (ctx.sourceDay === 141 && ref.article === 108) {
        ref.law = 'sabt'; ref.explicitLaw = true; ref.lawSource = 'sabt-108-no-teaching-section';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      else if (ref.list && ref.list.includes(1100) && /امارات قانونی/.test(around18)) {
        ref.law = 'civil'; ref.explicitLaw = true; ref.lawSource = 'civil-presumptions-list';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
    }
    // fresh17: نسخ/حذف/شمارهٔ قدیم و قانون خاص بافت.
    {
      const around17 = paragraph.slice(Math.max(0, pStart - 360), pEnd + 360);
      const before17 = paragraph.slice(Math.max(0, pStart - 220), pStart);
      const after17 = paragraph.slice(pEnd, pEnd + 120);
      const trail17 = (ctx.headingTrail || []).join(' ');
      if (ref.kind === 'precedent') {}
      if (/حذف\s*$/.test(before17.slice(-24)) || /\|\s*نسخ/.test(after17.slice(0, 60)) || /^\s*(?:قانون[^|؛.]{0,40})?\|\s*نسخ/.test(after17) || (/منسوخ\s*:[^.;]{0,90}$/.test(paragraph.slice(Math.max(0,pStart-110), pStart)) && ref.list && ref.list.length > 1)) {
        ref.law = /قانون ۱۳۶۷/.test(paragraph.slice(pEnd, pEnd + 80)) ? 'tashdid' : (law || defaultLawForDay(ctx.sourceDay)); ref.explicitLaw = !!ref.law; ref.lawSource = 'repealed-context';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-article' });
      }
      if (/شماره‌های قدیم|شمارهٔ قدیم/.test(around17) && ref.to) {
        ref.law = law || 'comm'; ref.explicitLaw = true; ref.lawSource = 'former-numbering';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (/قانون دفتر اسناد رسمی مصوب ۱۳۱۶|قانون دفاتر اسناد رسمی مصوب ۱۳۱۶/.test(after17)) {
        ref.law = 'dafatir'; ref.explicitLaw = true; ref.lawSource = 'former-dafatir-1316';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (ref.article === 53 && ref.tab === 11 && /مالیاتی|مالیات‌های مستقیم|ساماندهی/.test(around17)) { law = 'maliat'; explicitLaw = true; lawSource = 'context-maliat-53-note11'; }
      else if (ctx.sourceDay === 69 && [46, 49].includes(ref.article) && /بورس|بازار/.test(around17)) { law = 'bazar'; explicitLaw = true; lawSource = 'context-bazar-penalty'; }
      else if (ctx.sourceDay === 107 && ref.article === 3 && /فهرست ماده ۳|بانک خصوصی|مأمور به خدمات عمومی/.test(around17)) { law = 'tashdid'; explicitLaw = true; lawSource = 'context-tashdid-3-list'; }
      else if (ctx.sourceDay === 108 && ref.article === 19 && /کالای قاچاق|قاچاق/.test(around17)) { law = 'ghachagh'; explicitLaw = true; lawSource = 'context-ghachagh-19'; }
      else if (ref.to && ref.article === 73 && ref.to === 75 && /تضمین|ستاد|قانون‌های مؤخر/.test(around17)) { law = 'ejra'; explicitLaw = true; lawSource = 'context-ejra-73-75'; }
      else if (ctx.sourceDay === 101 && ref.article === 1 && /انتقال مال غیر|۱۳۰۸|مجازات عددی/.test(around17)) { law = 'enteghal-mal-gheyr'; explicitLaw = true; lawSource = 'context-enteghal-1'; }
      else if (ctx.sourceDay === 149 && ref.article === 10 && /مواعد|سامانه/.test(around17)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'explicit-elzam-10'; }
      else if (ref.article === 10 && /^\s*قانون الزام/.test(after17)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'explicit-elzam-10'; }
      else if (ref.to && /آیین‌نامهٔ مادهٔ ۱۰/.test(before17.slice(-90))) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'explicit-elzam-ayin10-range'; }
      else if (ref.list && ref.list.includes(27) && ref.list.includes(32) && /قانون ثبت/.test(before17)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-27-32'; }
    }
    // fresh16: هویت‌های صریحی که پیش‌فرض روز/سرتیتر نباید بر آن‌ها غلبه کند.
    {
      const around16 = paragraph.slice(Math.max(0, pStart - 360), pEnd + 360);
      const before16 = paragraph.slice(Math.max(0, pStart - 220), pStart);
      const after16 = paragraph.slice(pEnd, pEnd + 80);
      const trail16 = (ctx.headingTrail || []).join(' ');
      if (/^\s*قانون مجازات عمومی/.test(after16)) {
        ref.law = 'former-general-penal'; ref.explicitLaw = true; ref.lawSource = 'explicit-former-general-penal';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (ref.list && ref.list.length > 1 && /قانون اصلاح پاره‌ای از قوانین دادگستری/.test(paragraph.slice(pEnd, pEnd + 220))) {
        ref.law = 'former-justice-amendments-1356'; ref.explicitLaw = true; ref.lawSource = 'repealed-1356-list';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }
      if (ref.article === 728 && /رأی ۷۶۴|آزادی مشروط زندانیان|قانون آزادی مشروط/.test(paragraph + ' ' + trail16)) {
        ref.law = 'pen'; ref.explicitLaw = true; ref.lawSource = 'pen-final-article-context';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      if (ref.article === 8 && /^\s*۱۳۰۸/.test(after16)) { law = 'enteghal-mal-gheyr'; explicitLaw = true; lawSource = 'context-enteghal-1308'; }
      else if (ref.list && ref.list.includes(48) && ref.list.includes(50) && /اوراق/.test(around16)) { law = 'bazar'; explicitLaw = true; lawSource = 'context-bazar-48-50'; }
      else if (ref.article === 48 && /اوراق/.test(around16) && ctx.sourceDay === 110) { law = 'bazar'; explicitLaw = true; lawSource = 'context-bazar-48'; }
      else if (ref.article === 153 && /جانشین بازرس|بازرس شرکت/.test(around16)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-inspector-153'; }
      else if (ref.article === 423 && /ورشکستگی|توقف|طلبکار/.test(around16 + ' ' + trail16)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-423-bankruptcy'; }
      else if (ref.article === 522 && /ترتیب پرداخت|طلبکاران ممتاز|اداره تصفیه|ورشکستگی/.test(around16 + ' ' + trail16) && !/آیین دادرسی مدنی/.test(paragraph.slice(pEnd, pEnd + 40))) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-522-bankruptcy'; }
      else if (ref.article === 10 && /آیین‌نامهٔ?\s+مادهٔ?\s*۳\s*،\s*$/.test(before16.slice(-40))) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (ctx.sourceDay === 80 && ref.article === 38 && /انصراف|مصرف‌کننده|تأمین‌کننده/.test(around16)) { law = 'tejarat-electronic'; explicitLaw = true; lawSource = 'context-ecommerce-withdrawal-38'; }
      else if (ctx.sourceDay === 80 && ref.article === 24 && /عدم دفاع خوانده|اقرار نیست/.test(around16)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-24-defence'; }
      else if (/آیین‌نامهٔ?\s*$/.test(before16.slice(-24)) && [3, 7, 10].includes(ref.article) && courseOfDay(ctx.sourceDay) === 'reg') { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (/آیین‌نامه‌های?\s*$/.test(before16.slice(-28)) && ref.article === 10 && courseOfDay(ctx.sourceDay) === 'reg') { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (/آیین‌نامهٔ?\s+(?:مادهٔ?\s*۱۰|تبصرهٔ?\s*(?:۳|۸|۱۰))\s*$/.test(before16.slice(-40)) && ref.article === 10) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (/تبصرهٔ?\s*(?:۳|۸|۱۰)\s*$/.test(before16.slice(-24)) && ref.article === 10 && /آیین‌نامه/.test(before16.slice(-60))) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (ref.article === 7 && /آیین‌نامه‌های/.test(before16.slice(-80)) && courseOfDay(ctx.sourceDay) === 'reg') { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'elzam-regulation-title-article'; }
      else if (/آیین‌نامهٔ?\s+مادهٔ?\s*۱۰\s*$/.test(before16.slice(-36)) && ref.article !== 10) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'explicit-elzam-ayin10-article'; }
      else if (/آیین‌نامهٔ?\s+تبصرهٔ?\s*۸\s*$/.test(after16) || /^\s*اصلاحی\s+آیین‌نامهٔ?\s+تبصرهٔ?\s*۸/.test(after16)) { law = 'elzam-ayinname-tab8'; explicitLaw = true; lawSource = 'explicit-elzam-tab8-article'; }
      else if (ref.article === 12 && /اصلاحی آیین‌نامهٔ تبصرهٔ ۸/.test(after16 + ' ' + around16)) { law = 'elzam-ayinname-tab8'; explicitLaw = true; lawSource = 'explicit-elzam-tab8-article'; }
      else if (ref.article === 23 && /آیین‌نامهٔ مادهٔ ۱۰/.test(after16 + ' ' + around16)) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'explicit-elzam-ayin10-article'; }
    }
    const formerNear = /(?:قانون|مادهٔ?)\s*(?:قدیم|سابق|پیشین)|آ\.د\.م\.\s*قدیم|آ\.د\.ک\.?\s*سابق/.test(nearText)
      || (ctx.headingTrail || []).some(h => new RegExp('ماده\\s*' + ref.article + '\\s+قانون سابق').test(norm(h)));
    if (!law && formerNear && !/امروز با ماده|مواد تعلیق ۱۳۹۲/.test(paragraph)) {
      ref.law = /قانون مجازات عمومی/.test(paragraph) ? 'former-general-penal' : (['pen', 'cpp'].includes(courseOfDay(ctx.sourceDay)) ? 'former-cpp' : null);
      ref.explicitLaw = !!ref.law; ref.lawSource = ref.law ? 'former-law-context' : null;
      return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
    }
    if (!law && pStart >= 0 && /(?:همان قانون|قانون مذکور|قانون مزبور|همان آیین‌نامه)/.test(paragraph.slice(pEnd, pEnd + 24))) {
      law = lastLawBefore(paragraph, pStart);
      explicitLaw = !!law; lawSource = 'same-law-antecedent';
      if (!law && ctx.sourceDay === 85 && /قانون حمایت/.test(paragraph)) { law = 'atfal'; explicitLaw = true; lawSource = 'context-atfal-antecedent'; }
      if (!law && ctx.sourceDay === 153 && ref.article >= 12 && /تبصرهٔ ۳|تبصره ۳|جدول پوشش/.test((ctx.headingTrail || []).join(' ') + ' ' + paragraph)) { law = 'elzam-ayinname-tab3'; explicitLaw = true; lawSource = 'context-elzam-tab3-same'; }
      if (!law) { ref.law = null; return Object.assign(ref, { status: 'unresolved', reason: 'same-law-antecedent-missing' }); }
    }
    // بافت‌های قطعی‌ای که نام قانون چسبیده ندارند.
    if (!law && /سهمیه|ایثارگران/.test(paragraph) && [13, 52, 59].includes(ref.article)) { law = 'isar'; explicitLaw = true; lawSource = 'context-isar'; }
    if (!law && courseOfDay(ctx.sourceDay) === 'bar' && /^\s*آیین‌نامه/.test(paragraph.slice(pEnd, pEnd + 20))) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-bar-ayinname'; }
    if (!law && courseOfDay(ctx.sourceDay) === 'bar' && /^\s*لایحه(?:[\s،.:؛)|]|$)/.test(paragraph.slice(pEnd, pEnd + 20))) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-bar-layehe'; }
    if (!law && /آن قانون/.test(paragraph.slice(pEnd, pEnd + 20))) { law = lastLawBefore(paragraph, pStart); if (law) { explicitLaw = true; lawSource = 'that-law-antecedent'; } }
    if (!law && /^\s*آن(?=[\s،.:؛)]|$)/.test(paragraph.slice(pEnd, pEnd + 12))) { law = lastLawBefore(paragraph, pStart); if (law) { explicitLaw = true; lawSource = 'that-antecedent'; } }
    if (!law) {
      const lineStart0 = paragraph.lastIndexOf('\n', Math.max(0, pStart - 1)) + 1;
      const lineEnd0 = paragraph.indexOf('\n', pEnd);
      const sameLine = paragraph.slice(lineStart0, lineEnd0 >= 0 ? lineEnd0 : paragraph.length);
      const ana = sameLine.search(/(?:همان قانون|آن قانون)/);
      if (ana >= 0 && lineStart0 + ana < pStart && pStart - (lineStart0 + ana) <= 180) {
        const candLaw = lastLawBefore(paragraph, lineStart0 + ana);
        const maxArt = { 'malekiyat-sanati': 200, family: 60, shora: 50, 'bar-keyfiyat': 10, 'bar-vokala': 58, 'bar-esteghlal': 26, 'bar-ayinname': 164, isar: 70, hadnegar: 20, 'elzam-sabt': 20, tashil: 10, 'barname-sheshom': 120 }[candLaw];
        if (candLaw && (!maxArt || ref.article <= maxArt)) { law = candLaw; explicitLaw = true; lawSource = 'paragraph-anaphora'; }
      }
    }
    if (!law && /^\s*\)/.test(paragraph.slice(pEnd, pEnd + 4)) && /\(\s*$/.test(paragraph.slice(Math.max(0, pStart - 4), pStart))) {
      const sentStart = Math.max(paragraph.lastIndexOf('.', pStart - 1), paragraph.lastIndexOf('؛', pStart - 1)) + 1;
      law = lastLawBefore(paragraph.slice(sentStart, pStart), pStart - sentStart);
      if (law === 'civil' && !/قانون مدنی/.test(paragraph.slice(sentStart, pStart))) law = null;
      if (law === 'comm' && !/قانون تجارت/.test(paragraph.slice(sentStart, pStart))) law = null;
      if (law === 'acp' && courseOfDay(ctx.sourceDay) === 'cpp') law = null;
      if (law === 'cpp' && courseOfDay(ctx.sourceDay) === 'acp') law = null;
      if (law) { explicitLaw = true; lawSource = 'parenthetical-sentence-law'; }
    }
    if (!law && /منابع:/.test(paragraph.slice(Math.max(0, pStart - 260), pStart))) {
      law = lastLawBefore(paragraph, pStart); if (law) { explicitLaw = true; lawSource = 'sources-antecedent'; }
    }
    if (!law) {
      const beforePara = paragraph.slice(0, pStart);
      const sameArt = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*([0-9۰-۹٠-٩]+)', 'g');
      let sm; while ((sm = sameArt.exec(beforePara))) {
        if (num(sm[1]) !== ref.article) continue;
        const cand = detectExplicitLaw(paragraph, sm.index, sm.index + sm[0].length)
          || (/^\s*آیین‌نامه/.test(paragraph.slice(sm.index + sm[0].length, sm.index + sm[0].length + 16)) && courseOfDay(ctx.sourceDay) === 'bar' ? 'bar-ayinname' : null);
        if (cand) { law = cand; explicitLaw = true; lawSource = 'same-article-antecedent'; }
      }
    }
    if (!law && pEnd >= 0 && ref.list && ref.list.length === 1 && !ref.to) {
      const after80 = paragraph.slice(pEnd, pEnd + 90);
      const lm = after80.match(/^[\sو،]*(?:قسمت\s+\S+\s*)?(?:مادهٔ?\s*[0-9۰-۹]+\s*)?(قانون\s+[^،.؛()]{3,60})/);
      if (lm) { const cand = detectLawIn(lm[1]); if (cand && lawPlausible(cand, ref.article)) { law = cand; explicitLaw = true; lawSource = 'explicit-law-after-list'; } }
    }
    if (!law && ref.list && ref.list.length > 1) {
      const firstIdx = paragraph.indexOf(ref.text);
      if (firstIdx >= 0 && firstIdx < pStart) {
        const cand = detectExplicitLaw(paragraph, firstIdx, firstIdx + ref.text.length);
        if (cand) { law = cand; explicitLaw = true; lawSource = 'same-list-antecedent'; }
      }
    }
    if (!law && /(?:خانواده|شوراها|صلح)\s*$/.test(paragraph.slice(Math.max(0, pStart - 24), pStart))) {
      law = /خانواده\s*$/.test(paragraph.slice(Math.max(0, pStart - 24), pStart)) ? 'family' : 'shora';
      explicitLaw = true; lawSource = 'short-law-name-before';
    }
    if (!law && ctx.sourceDay === 85 && /^\s*قانون حمایت(?![\u0600-\u06FF])/.test(paragraph.slice(pEnd, pEnd + 24))) { law = 'atfal'; explicitLaw = true; lawSource = 'context-atfal-short'; }
    if (!law && ctx.sourceDay === 80 && /^\s*قانون ۱۳۸۸/.test(paragraph.slice(pEnd, pEnd + 24))) { law = 'masraf'; explicitLaw = true; lawSource = 'context-masraf-1388'; }
    if (!law && ctx.sourceDay === 63 && /^\s*قانون ۱۴۰۳/.test(paragraph.slice(pEnd, pEnd + 24))) { law = 'malekiyat-sanati'; explicitLaw = true; lawSource = 'context-malekiyat-1403'; }
    if (!law && ref.article === 54 && courseOfDay(ctx.sourceDay) === 'bar' && /کارآموزی|اصلاحیه/.test(paragraph)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-ayinname-54'; }
    if (!law && ref.article === 37 && /تخفیف|تقلیل|تبدیل مجازات/.test(paragraph)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-37'; }
    if (!law && ref.article === 88 && /برنامهٔ ششم|برنامه ششم/.test(paragraph)) { law = 'barname-sheshom'; explicitLaw = true; lawSource = 'context-barname-88'; }
    if (!law && /سامانهٔ ساماندهی اسناد غیررسمی|اسناد غیررسمی/.test(paragraph) && ref.article === 10) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-system'; }
    if (!law && ctx.sourceDay === 138 && ref.article >= 1284 && ref.article <= 1295) { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-documents'; }
    if (!law && ref.article === 13 && /رأی ۷۰۵|مهریهٔ منقول|مهریه منقول/.test(paragraph)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-13'; }
    if (!law && ref.article >= 83 && ref.article <= 86 && (ctx.headingTrail || []).some(h => /امور حسبی/.test(h))) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-heading'; }
    if (!law && ref.article === 3 && /تجاری‌بودن|تجاری بودن|اعمال تجاری/.test(paragraph)) { law = 'comm'; explicitLaw = true; lawSource = 'context-commercial-act'; }
    if (!law && /در قانون مدنی\s*$/.test(paragraph.slice(Math.max(0, pStart - 30), pStart))) { law = 'civil'; explicitLaw = true; lawSource = 'context-in-civil-code'; }
    if (!law && ref.article === 3 && courseOfDay(ctx.sourceDay) === 'bar' && /صدر مادهٔ?\s*۳|سهمیه/.test(paragraph)) { law = 'bar-keyfiyat'; explicitLaw = true; lawSource = 'context-keyfiyat-3'; }
    if (!law && [36, 41].includes(ref.article) && courseOfDay(ctx.sourceDay) === 'acp' && /شورا|قانون ۱۴۰۲|قانون ۱۳۹۴/.test(paragraph) && /نسخ|انتقالی|تشکیل دادگاه‌های صلح|قانون شوراها/.test(paragraph)) { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-transitional'; }
    if (!law && /^\s*آیین دادرسی(?![\u0600-\u06FF])/.test(paragraph.slice(pEnd, pEnd + 24)) && !/^\s*آیین دادرسی\s+(?:مدنی|کیفری)/.test(paragraph.slice(pEnd, pEnd + 24))) {
      law = courseOfDay(ctx.sourceDay) === 'cpp' ? 'cpp' : 'acp'; explicitLaw = true; lawSource = 'context-ayin-dadrasi';
    }
    if (ref.article >= 498 && /تعزیرات|کتاب پنجم/.test(paragraph.slice(pEnd, pEnd + 30))) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-tazirat-book5'; }
    // خانواده‌های fresh6: هویت قانون از بافت یکتا، نه پیش‌فرض روز.
    const _explicitLaw0 = law, _explicitSource0 = lawSource;
    {
      const aroundF = paragraph.slice(Math.max(0, pStart - 320), pEnd + 520);
      const trailF = (ctx.headingTrail || []).join(' ');
      if (courseOfDay(ctx.sourceDay) === 'comm' && ref.list && ref.list.every(a => [67,70].includes(a)) && /منسوخ|اوراق قابل تعویض/.test(paragraph + ' ' + trailF)) { ref.law='eslahi-tejarat'; ref.explicitLaw=true; ref.lawSource='repealed-eslahi-67-70'; return Object.assign(ref,{status:'unresolved',reason:'repealed-list'}); }
      if (/رأی(?: وحدت رویهٔ?)?\s*۶۷۱|قانون مجازات اسلامی پیشین|ق\.م\.ا\. پیشین/.test(aroundF + ' ' + trailF) && ref.article === 25) {
        ref.law = 'pen'; ref.explicitLaw = true; ref.lawSource = 'former-pen-context';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (ref.article === 129 && /معامله|مدیر|ذی‌نفع|لایحه/.test(paragraph)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-129'; }
      else if (ctx.sourceDay === 161 && ref.article === 18 && /ثبت عمومی|قانون ثبت/.test(paragraph)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-18'; }
      else if (ref.article === 29 && /داوری|هیئت داوری|هیأت داوری/.test(aroundF)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-29'; }
      else if ([103, 104].includes(ctx.sourceDay) && ref.article >= 1 && ref.article <= 54 && !/ق\.م\.ا\./.test(paragraph.slice(Math.max(0,pStart-160),pStart)) && /شماره‌گذاری|شمارهٔ اصلی|شماره اصلی/.test(paragraph) && (/اصلی/.test(paragraph.slice(Math.max(0, pStart - 40), pEnd + 60)) || /[0-9۰-۹]{3}\s*$/.test(paragraph.slice(Math.max(0, pStart - 12), pStart)))) { ref.article += 728; if (ref.to) ref.to += 728; ref.list = (ref.list || []).map(a => a + 728); law = 'rayane'; explicitLaw = true; lawSource = 'computer-original-numbering'; }
      else if (/قانون مطبوعات/.test(aroundF) && ref.article <= 50) { law = 'matbuat'; explicitLaw = true; lawSource = 'context-press'; }
      else if (law === 'rayane' && ref.article >= 1 && ref.article <= 28 && /قانون (?:جرایم )?رایانه|داده سری|تبدیل شماره|شمارهٔ اصلی/.test(aroundF + ' ' + trailF)) {
        const shift = 728;
        ref.article += shift; if (ref.to) ref.to += shift;
        ref.list = (ref.list || []).map(a => a + shift);
        lawSource = 'computer-original-numbering';
      }
      else if (ref.article === 104 && /قابل‌گذشت|قابل گذشت|اصلاحی ۱۴۰۳/.test(aroundF + ' ' + trailF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-104'; }
      else if (ref.article === 27 && /مواد تعلیق ۱۳۹۲|محاسبهٔ بازداشت|بازداشت قبلی/.test(aroundF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-27'; }
      else if (ctx.sourceDay === 108 && ref.article === 2 && ref.tab === 2 && /اخلال|عضوگیری|زنجیره/.test(aroundF + ' ' + trailF)) { law = 'ekhlal'; explicitLaw = true; lawSource = 'context-ekhlal-note2'; }
      else if (ctx.sourceDay === 110 && lawSource !== 'context-cheque-5mokarrar' && ref.article === 5 && /قاچاق انسان|مؤسسه.*قاچاق/.test(aroundF + ' ' + trailF)) { law = 'ghachagh-insan'; explicitLaw = true; lawSource = 'context-human-trafficking-5'; }
      else if (ctx.sourceDay === 80 && lawSource !== 'context-masraf-association-12' && ref.list && ref.list[0] === 12 && /اسکرین‌شات|پیام‌رسان|داده‌پیام|تجارت الکترونیکی/.test(aroundF + ' ' + trailF)) { law = 'tejarat-electronic'; explicitLaw = true; lawSource = 'context-ecommerce-list'; }
      else if (ctx.sourceDay === 64 && ref.article === 143 && /مختلط غیرسهامی/.test(aroundF + ' ' + trailF)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-143-mixed'; }
      else if (ref.article === 467 && /ورشکستگی|طلبکار|تشخیص و تصدیق/.test(aroundF + ' ' + trailF)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-467'; }
      else if (ref.article === 21 && ref.mokarrar != null && /صیاد|دسته‌چک|صدور چک|حساب جاری/.test(aroundF + ' ' + trailF)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-21mokarrar'; }
      else if (ctx.sourceDay === 66 && ref.list && ref.list.every(a => [63, 64].includes(a)) && /اوراق قابل تعویض|قابل تبدیل|لایحه/.test(aroundF + ' ' + trailF)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-repealed-63-64'; }
      else if (ctx.sourceDay === 150 && ref.article === 10 && /درج ادعا|سامانهٔ ساماندهی|اسناد غیررسمی/.test(aroundF)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-10-claim'; }
      else if (ctx.sourceDay === 153 && ref.article === 2 && /تبصرهٔ ۱۰|تبصره ۱۰/.test(trailF)) { law = 'elzam-ayinname-tab10'; explicitLaw = true; lawSource = 'context-elzam-tab10-article2'; }
      else if (ref.article === 2 && /قانون مدنی/.test(aroundF) && /لازم‌الاجرا/.test(aroundF)) { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-2-effective'; }
      else if (ctx.sourceDay === 154 && ref.article === 16 && /مواعد|امور حسبی/.test(aroundF + ' ' + trailF)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-16'; }
      else if (ref.article === 10 && /آگهی ثبت عمومی|اولین آگهی/.test(aroundF)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-10-notice'; }
      else if (ref.tab === 3 && ref.article === 9 && /تأمین مالی|نوبت سوم/.test(aroundF)) { law = 'tamin-mali'; explicitLaw = true; lawSource = 'context-tamin-mali-note3'; }
      else if (ctx.sourceDay === 147 && ref.article === 138 && /آیین‌نامهٔ ۱۳۸۷|آیین‌نامه ۱۳۸۷/.test(aroundF)) { law = 'ejra-ayinname'; explicitLaw = true; lawSource = 'context-ejra-ayinname-138'; }
      else if (ctx.sourceDay === 108 && ref.article === 73 && /پایگاه محکومان قاچاق|قاچاق کالا/.test(aroundF + ' ' + trailF)) { law = 'ghachagh'; explicitLaw = true; lawSource = 'context-ghachagh-73'; }
      else if (ctx.sourceDay === 44 && ref.article === 24 && /مستثنیات دین|محکومیت‌های مالی/.test(aroundF + ' ' + trailF)) { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-24'; }
      else if (ref.article === 7 && /دستور موقت/.test(aroundF) && /خانواده|نفقه|زوجه/.test(aroundF + ' ' + trailF)) { law = 'family'; explicitLaw = true; lawSource = 'context-family-7-interim'; }
      else if (ctx.sourceDay === 152 && ref.tab === 3 && ref.article === 14 && /خارج از روزهای/.test(aroundF)) {
        ref.law = 'elzam-ayinname-tab3'; ref.explicitLaw = true; ref.lawSource = 'outside-programme';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      else if (ctx.sourceDay === 79 && ref.article === 560) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-560'; }

      else if (ref.article === 5 && /مستأجر مدعی حق|دستور تخلیه/.test(aroundF)) { law = 'rent-1376'; explicitLaw = true; lawSource = 'context-rent-5'; }
      else if (ref.article === 17 && /اختصاص‌یافته به زراعت|در حکم غیرمنقول/.test(aroundF)) { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-17-farm'; }
      else if (ref.article === 13 && /شورا در مالی|پنجاه درصد/.test(aroundF)) { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-13-fee'; }
      else if (ref.article === 13 && /آیین‌نامه|ثنا|ابلاغ واقعی/.test(aroundF + ' ' + trailF) && courseOfDay(ctx.sourceDay) === 'acp') { law = 'samane-ayinname'; explicitLaw = true; lawSource = 'context-samane-13-f7'; }
      else if (/مالکیت صنعتی|نام تجاری/.test(trailF) && ref.article >= 90) { law = 'malekiyat-sanati'; explicitLaw = true; lawSource = 'context-malekiyat-heading'; }
      else if (ref.article === 14 && /دستور عدم پرداخت/.test(aroundF)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-14-stop'; }
      else if (ref.article === 12 && /گذشت شاکی|حکم قطعی/.test(aroundF) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-12-forgiveness'; }
      else if (courseOfDay(ctx.sourceDay) === 'comm' && ref.article === 24 && lawSource !== 'context-davari-24-defence' && /چک تضمین‌شده/.test(aroundF)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-24'; }
      else if (ref.article === 6 && /دادگاه ماده ۶|داوری|رأی داوری/.test(aroundF + ' ' + trailF)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-6'; }
      else if (ref.article === 131 && /سه سال|مدیر/.test(aroundF) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-131'; }
      else if (ref.article === 299 && /لایحه/.test(aroundF)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-299'; }
      else if (ref.article === 21 && courseOfDay(ctx.sourceDay) === 'comm' && /صلاحیت.*ورشکستگی|آیین دادرسی مدنی/.test(aroundF)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-21-bankruptcy'; }
      else if (ref.article === 439 && /تجارت|مستثنیات دین/.test(aroundF + ' ' + trailF)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-439'; }
      else if (ref.article === 134 && /مواد مخدر|تعدد/.test(aroundF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-134'; }
      else if (/مادهٔ?\s*[۰-۹]+\s+پولشویی|پولشویی/.test(paragraph.slice(pEnd,pEnd+30)) && ref.article <= 20) { law = 'poolshooyi'; explicitLaw = true; lawSource = 'context-poolshooyi'; }
      else if (ref.article === 2 && /اخلال‌گران|قصد ضربه به نظام/.test(aroundF)) { law = 'ekhlal'; explicitLaw = true; lawSource = 'context-ekhlal-2'; }
      else if (ref.article === 674 && /خیانت در امانت|اوراق بهادار|تعزیرات/.test(aroundF)) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-tazirat-674'; }
      else if (ref.article === 2 && /مادهٔ?\s*۲\s+کیفیت|قانون کیفیت/.test(aroundF) && courseOfDay(ctx.sourceDay)==='bar') { law = 'bar-keyfiyat'; explicitLaw = true; lawSource = 'context-keyfiyat-2'; }
      else if (ref.article === 108 && /برنامهٔ هفتم|ستاد/.test(aroundF)) { law = 'barname-haftom'; explicitLaw = true; lawSource = 'context-barname7-108'; }
      else if (ref.article === 18 && /آیین‌نامه/.test(aroundF) && /ثبت احوال|انحصار وراثت/.test(aroundF + ' ' + trailF)) { law = 'sabt-ahval-ayinname'; explicitLaw = true; lawSource = 'context-sabt-ahval-18'; }
      else if (ref.article === 147 && /سابق|پرونده‌های ماده|اصلاحی قانون ثبت/.test(aroundF + ' ' + trailF)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-147-transitional'; }
      else if (ref.article === 13 && /آیین‌نامهٔ مادهٔ ۳/.test(aroundF)) { law = 'elzam-ayinname-3'; explicitLaw = true; lawSource = 'context-elzam-ayin3-13'; }
      else if (ref.article === 13 && /آیین‌نامهٔ تبصرهٔ ۸|تبصرهٔ ۸/.test(aroundF)) { law = 'elzam-ayinname-tab8'; explicitLaw = true; lawSource = 'context-elzam-tab8-13'; }
      else if (ref.article === 132 && /اجرای احکام مدنی|آن قانون/.test(aroundF)) { law = 'ejra'; explicitLaw = true; lawSource = 'context-ejra-132'; }
      else if (/اصلاح پاره‌ای از قوانین دادگستری/.test(aroundF)) {
        ref.law = 'former-justice-amendments-1356'; ref.explicitLaw = true; ref.lawSource = 'repealed-1356-law';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }
      else if (ctx.sourceDay === 132 && ref.article === 6 && /آیین‌نامه|مأمور مراقبتی/.test(aroundF)) { law = 'cpp'; explicitLaw = true; lawSource = 'context-ayinname-557-6'; }

      else if (ref.article === 44 && /حاضن|محجور|حمایت خانواده/.test(aroundF)) { law = 'family'; explicitLaw = true; lawSource = 'context-family-44'; }
      else if (ref.article === 19 && /شورا|پنجاه درصد|هزینه/.test(aroundF) && courseOfDay(ctx.sourceDay) === 'acp') { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-19-fee'; }
      else if (courseOfDay(ctx.sourceDay) === 'acp' && ref.article === 4 && /تعرفه|کارشناسان رسمی/.test(aroundF)) { law = 'tarfe-karshenas'; explicitLaw = true; lawSource = 'context-tarfe-4'; }
      else if (ctx.sourceDay === 153 && ref.article === 2 && /تبصرهٔ ۳|فاقد سند رسمی/.test(aroundF + ' ' + trailF)) { law = 'elzam-ayinname-tab3'; explicitLaw = true; lawSource = 'context-elzam-tab3-2'; }
      else if (ref.article === 30 && (ctx.sourceDay === 152 || /آیین‌نامهٔ مادهٔ ۱۰|اصلاح ادعا/.test(aroundF))) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'context-elzam-ayin10-30'; }
      else if (ref.article === 14 && /تحدید حدود|قانون ثبت/.test(aroundF)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-14'; }
      else if (ref.article === 44 && /امور حسبی|اعتراض ذی‌نفع/.test(aroundF)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-44'; }
      else if (ref.tab === 3 && ref.article === 14 && /قانون الزام|آیین‌نامهٔ اجرایی مادهٔ ۱۴/.test(aroundF + ' ' + trailF)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-14-tab3'; }
      else if (ref.article === 2 && /قولنامهٔ رسمی مادهٔ ۲|در قانون الزام/.test(aroundF)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-2'; }
      else if (/کلاهبرداری ۱۳۶۷|ارتشا|قانون تشدید/.test(aroundF) && ref.article <= 10) { law = 'tashdid'; explicitLaw = true; lawSource = 'context-tashdid'; }
      else if (ref.article === 8 && /مواد مخدر|موضوع ماده ۸/.test(aroundF)) { law = 'mokhadder'; explicitLaw = true; lawSource = 'context-mokhadder-8'; }
      else if (ref.article === 3 && /قاچاق انسان/.test(aroundF)) { law = 'ghachagh-insan'; explicitLaw = true; lawSource = 'context-human-3'; }
      else if (ref.article === 47 && /قانون مجازات اسلامی/.test(aroundF) && law !== 'bazar' && !/قانون بازار/.test(paragraph.slice(pEnd, pEnd + 30))) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-47-explicit'; }
      else if (ref.article === 7 && /چک بی‌محل|مجازات ماده ۷|چک بلامحل/.test(aroundF)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-7'; }
      else if (ref.article === 471 && /آیین دادرسی مدنی/.test(aroundF)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-471'; }
      else if (/اداره تصفیه|عضو ناظر|طبقات ماده/.test(clause + ' ' + (ctx.headingTrail || []).slice(-1).join(' ')) && [1,58].includes(ref.article)) { law = 'tasfiye'; explicitLaw = true; lawSource = 'context-tasfiye'; }
      else if (/داوری/.test(aroundF) && [7,16].includes(ref.article)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-article'; }
      else if (/محکومیت‌های مالی|فرار از دین|اختفا/.test(aroundF) && ref.article <= 26) { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-article'; }
      else if (courseOfDay(ctx.sourceDay) === 'comm' && ref.list && ref.list.every(a => [67,70].includes(a)) && /منسوخ/.test(paragraph + ' ' + trailF)) {
        ref.law = 'eslahi-tejarat'; ref.explicitLaw = true; ref.lawSource = 'repealed-eslahi-67-70';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }

      else if (ref.article === 17 && /شورا|دادگاه صلح/.test(aroundF + ' ' + trailF)) {
        ref.law = 'shora'; ref.explicitLaw = true; ref.lawSource = 'shora-17-no-teaching';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      else if (ctx.sourceDay === 152 && /آیین‌نامهٔ مادهٔ ۳/.test(trailF)) { law = 'elzam-ayinname-3'; explicitLaw = true; lawSource = 'heading-elzam-ayin3'; }
      else if (ctx.sourceDay === 153 && /آیین‌نامهٔ تبصرهٔ ۳/.test(trailF)) { law = 'elzam-ayinname-tab3'; explicitLaw = true; lawSource = 'heading-elzam-tab3'; }
      else if (ctx.sourceDay === 153 && /آیین‌نامهٔ تبصرهٔ ۸/.test(trailF)) { law = 'elzam-ayinname-tab8'; explicitLaw = true; lawSource = 'heading-elzam-tab8'; }
      else if (ref.article === 16 && /قانون ثبت|تحدید حدود/.test(aroundF)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-16'; }
      else if (ctx.sourceDay === 154 && ref.article === 12 && /امور حسبی|تعطیلی/.test(aroundF + ' ' + trailF)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-12'; }
      else if (ref.article === 134 && /آیین‌نامهٔ اجرا|مزایده/.test(aroundF + ' ' + trailF)) { law = 'ejra-ayinname'; explicitLaw = true; lawSource = 'context-ejra-ayin-134'; }
      else if (ref.article === 15 && /واحد تولیدی/.test(aroundF + ' ' + trailF)) { law = 'ejra-vahad-tolidi'; explicitLaw = true; lawSource = 'context-vahad-15'; }
      else if ([3,11,19,23].includes(ref.article) && /چک|اجراییه|امضاکننده|علل عدم پرداخت/.test(aroundF + ' ' + trailF) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-article'; }
      else if (ref.article === 33 && /داوری|ابطال رأی/.test(aroundF)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-33'; }
      else if (ref.article === 19 && courseOfDay(ctx.sourceDay) === 'comm' && /مصرف‌کنندگان|جریمه/.test(aroundF + ' ' + trailF)) { law = 'masraf'; explicitLaw = true; lawSource = 'context-masraf-19'; }
      else if (ref.article === 15 && /اعسار تاجر|محکومیت‌های مالی/.test(aroundF)) { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-15'; }
      else if (ref.article === 15 && /تجارت الکترونیکی|داده‌پیام مطمئن/.test(aroundF)) { law = 'tejarat-electronic'; explicitLaw = true; lawSource = 'context-ecommerce-15'; }
      else if (ref.article === 37 && /مواد مخدر|بازداشت/.test(aroundF)) { law = 'mokhadder'; explicitLaw = true; lawSource = 'context-mokhadder-37'; }
      else if (courseOfDay(ctx.sourceDay) === 'pen' && ref.article >= 492 && ref.article <= 537 && /تسبیب|روز ۹۵|دیه/.test(aroundF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-diyat-range'; }
      else if (ctx.sourceDay === 85 && ref.article === 92) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-92'; }
      else if (ref.article === 130 && /سردستگی|قانون ۱۳۹۲/.test(aroundF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-130'; }
      else if (ref.article === 703 && /روز ۱۰۶|ورود/.test(aroundF)) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-tazirat-703'; }
      else if (ref.article === 70 && /قاچاق کالا|حمل و نقل/.test(aroundF + ' ' + trailF)) { law = 'ghachagh'; explicitLaw = true; lawSource = 'context-ghachagh-70'; }
      else if (ctx.sourceDay === 164 && ref.to && ref.article === 24 && /انتخابات|هیأت‌مدیره/.test(aroundF + ' ' + trailF)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-bar-election-range'; }
      else if (ctx.sourceDay === 165 && ref.article === 8 && /لایحه|مسیرهای خاص/.test(aroundF)) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-esteghlal-8'; }
      else if (ref.article === 13 && /دیه|ق\.م\.ا/.test(aroundF) && courseOfDay(ctx.sourceDay) === 'cpp') { law = 'cpp'; explicitLaw = true; lawSource = 'context-cpp-13'; }
      else if (ref.list && ref.list.includes(29) && /حمایت خانواده/.test(aroundF)) { law = 'family'; explicitLaw = true; lawSource = 'context-family-list-29'; }
      else if (/حمایت خانوادهٔ? ۱۳۵۳|قانون سابق/.test(aroundF) && [15,16].includes(ref.article)) { law = 'former-family'; explicitLaw = true; lawSource = 'context-former-family'; }

      else if (ref.tab === 5 && ref.article === 12 && /شورا|دادگاه صلح|قطعیت رأی/.test(aroundF)) { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-12-tab5'; }
      else if (ref.to && ref.article === 85 && /آیین‌نامه/.test(aroundF + ' ' + trailF)) { law = 'ejra-ayinname'; explicitLaw = true; lawSource = 'context-ejra-ayin-85-97'; }
      else if (ctx.sourceDay === 152 && ref.article === 15 && /آیین‌نامهٔ مادهٔ ۱۰/.test(aroundF + ' ' + trailF)) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'context-elzam-ayin10-15'; }
      else if (ctx.sourceDay === 154 && ref.article === 21) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-21'; }
      else if (ref.article === 4 && ref.list && ref.list.length === 1 && /^\s*قانون حمایت خانواده/.test(paragraph.slice(pEnd, pEnd + 40))) { law = 'family'; explicitLaw = true; lawSource = 'context-family-4'; }
      else if (ref.article === 4 && /حذف/.test(aroundF) && (/پیش‌فروش/.test(aroundF + ' ' + trailF) || ctx.sourceDay === 150) && !/حمایت خانواده|قانون کیفیت/.test(aroundF) && ctx.sourceDay !== 148) {
        ref.law = 'pishforosh'; ref.explicitLaw = true; ref.lawSource = 'pishforosh-deleted';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-article' });
      }
      else if (ref.article === 7 && law !== 'elzam-sabt' && /خارج از روزهای ۱۵۰ تا ۱۵۳/.test(aroundF)) {
        ref.law = 'elzam-ayinname-7'; ref.explicitLaw = true; ref.lawSource = 'outside-programme-ayin7';
        return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      }
      else if (ref.article === 129 && /مدیر ذی‌نفع|معاملهٔ? مدیر|لایحه/.test(paragraph)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-129'; }
      else if (ctx.sourceDay === 161 && ref.article === 18 && /ثبت عمومی|قانون ثبت/.test(paragraph)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-18'; }
      else if (ctx.sourceDay === 162 && ref.list && /همان لایحه|اشتباهات ثبتی|مالکیت معارض/.test(aroundF)) { law = 'eshtebahat-sabti'; explicitLaw = true; lawSource = 'context-eshtebahat-list'; }
      else if (ref.article === 105 && /مسئولیت محدود/.test(aroundF + ' ' + trailF)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-105'; }
      else if (ref.article === 129 && /مدیر ذی‌نفع|معاملهٔ? مدیر|لایحه/.test(aroundF)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-129'; }
      else if (ref.article === 36 && /اقتصادی|۱۴ میلیارد|ق\.م\.ا/.test(aroundF)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-36'; }
      else if (/پولشویی/.test(aroundF) && [4,9].includes(ref.article)) { law = 'poolshooyi'; explicitLaw = true; lawSource = 'context-poolshooyi-article'; }
      else if (ref.article === 35 && /قانون وکالت|مخارج لازمه/.test(aroundF)) { law = 'bar-vokala'; explicitLaw = true; lawSource = 'context-vokala-35'; }
      else if (ref.article === 10 && /موانع|لایحهٔ استقلال/.test(aroundF) && courseOfDay(ctx.sourceDay) === 'bar') { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-esteghlal-10'; }
      else if (ref.article === 294 && /امور حسبی|وصیت‌نامه|آگهی دادگاه/.test(aroundF)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-294'; }
      else if (/حمایت خانواده ۱۳۵۳|حمایت خانوادهٔ ۱۳۵۳/.test(aroundF)) { law = 'former-family'; explicitLaw = true; lawSource = 'context-former-family-1353'; }
      else if (ctx.sourceDay === 164 && ref.list && ref.article === 18 && /انتخابات|رأی‌گیری|قرائت آرا/.test(aroundF + ' ' + trailF)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-bar-election-articles'; }
    }
    if (_explicitSource0 === 'explicit-near' && _explicitLaw0 && law !== _explicitLaw0 && !['context-davari-29','computer-original-numbering','context-family-4','context-ejra-ayin-134','context-hesbi-21','context-sabt-18','context-eslahi-129','context-eslahi-inspector-153','context-comm-423-bankruptcy','context-ecommerce-withdrawal-38','context-davari-24-defence','context-bazar-48','context-bazar-48-50','context-enteghal-1308','elzam-regulation-title-article','explicit-elzam-ayin10-article','explicit-elzam-tab8-article'].includes(lawSource)) { law = _explicitLaw0; explicitLaw = true; lawSource = _explicitSource0; }
    const lineStart = paragraph.lastIndexOf('\n', Math.max(0, pStart - 1)) + 1;
    const lineEndIdx = paragraph.indexOf('\n', pEnd); const refLine = paragraph.slice(lineStart, lineEndIdx >= 0 ? lineEndIdx : paragraph.length);
    const prevLine = paragraph.slice(paragraph.lastIndexOf('\n', Math.max(0, lineStart - 2)) + 1, Math.max(0, lineStart - 1));
    const repealedContext = /منسوخ|نسخ/.test(refLine.slice(Math.max(0, pStart - lineStart - 60), pEnd - lineStart + 60))
      || (/منسوخ اعلام|فهرست پیوست/.test(prevLine + ' ' + paragraph.slice(Math.max(0, lineStart - 220), lineStart)) && /^\s*-\s*از\s+(?:قانون|لایحه)/.test(refLine));
    if (repealedContext && ref.list && (ref.list.length >= 2 || ref.band != null) && courseOfDay(ctx.sourceDay) === 'comm' &&
        !/(?:باقی است|باقی‌اند|منسوخ نیست|نسخ نشده|ارجاع.*باقی|در فهرست.*نیست|نیستند|نیامده|خارج از فهرست|همچنان موضوع دارد|از بین نمی‌برد|نسخ مشروط|تأییدنشده در تحقق شرط)/.test(refLine + ' ' + paragraph.slice(pEnd, pEnd + 180)) &&
        !(ref.list.includes(268) && /مدیر تصفیه/.test(paragraph))) {
      ref.law = /مصرف‌کننده|قانون ۱۳۸۸/.test(refLine) ? 'masraf' : (ref.list[0] === 51 || (ctx.sourceDay === 66 && ref.list.every(a => a >= 51 && a <= 71)) || /از لایحه/.test(refLine.slice(0, Math.max(0, pStart - lineStart)))) ? 'eslahi-tejarat' : (law || 'comm');
      ref.explicitLaw = true; ref.lawSource = 'repealed-list';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
    }
    // قانون سابق و بخش منسوخ، حتی با شمارهٔ همسان قانون جاری، لینک جاری نمی‌گیرد.
    if (law === 'former-cpp' || ([270, 272].includes(ref.article) && /قانون آیین[‌ ]?دادرسی دادگاه‌های عمومی و انقلاب در امور کیفری|قانون آیین دادرسی قدیم|قانون قدیم/.test(paragraph + ' ' + (ctx.headingTrail || []).join(' ')))) {
      ref.law = 'former-cpp'; ref.explicitLaw = true; ref.lawSource = 'explicit-former-law';
      return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
    }
    if (ref.article === 756 && /قانون (?:جرایم )?رایانه/.test(paragraph) && /منسوخ/.test(paragraph)) {
      ref.law = 'rayane'; ref.explicitLaw = true; ref.lawSource = 'explicit-repealed-section';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-section' });
    }
    if (law === 'tashdid' && ref.article === 36) { law = 'pen'; lawSource = 'context-pen-article-36'; }
    // جدول قانون کاهش حبس: ستون اول مادهٔ خود قانون اصلاحی است؛ ستون تغییر، مادهٔ
    // مقصد در کلیات ق.م.ا. یا کتاب پنجم تعزیرات است و نباید قانون سرتیتر را بگیرد.
    const inKaheshSection = (ctx.headingTrail || []).some(h => /قانون کاهش مجازات حبس تعزیری/.test(h));
    if (inKaheshSection && law === 'tashdid' && [1, 5].includes(ref.article) && /نسخ/.test(paragraph)) {
      ref.law = 'tashdid'; ref.explicitLaw = true; ref.lawSource = 'kahesh-repeal-row';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-note' });
    }
    if (!law && inKaheshSection && pStart >= 0) {
      const cell = paragraph.trim().startsWith('|')
        ? paragraph.slice(0, pStart).split('|').length - 1 : 0;
      if (/قانون ۱۳۶۷/.test(paragraph) && cell > 1 && [1, 5].includes(ref.article)) {
        ref.law = 'tashdid'; ref.explicitLaw = true; ref.lawSource = 'kahesh-repeal-row';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-note' });
      }
      if (cell === 1) { law = 'kahesh'; explicitLaw = true; lawSource = 'kahesh-table-own-article'; }
      else if (ref.article >= 498) { law = 'tazirat'; explicitLaw = true; lawSource = 'kahesh-table-target-book5'; }
      else if ([10, 18, 19, 28, 37, 47, 57, 62, 72, 104, 122, 134, 137, 139].includes(ref.article)) {
        law = 'pen'; explicitLaw = true; lawSource = 'kahesh-table-target-general-part';
      }
    }
    if (!law && pEnd >= 0) {
      const afterLaw = paragraph.slice(pEnd, pEnd + 40).match(/^\s*(قانون|لایحهٔ?|آیین‌نامهٔ?)\s+([\u0600-\u06FF]{2,})/);
      const sameDayExact = index && index.intervals && index.intervals.some(t => t.day === ctx.sourceDay && t.from <= ref.article && t.to >= ref.article && (t.priority || 0) >= 80);
      if (!sameDayExact && afterLaw && !/^(?:است|بود|می‌شود|جدید|خاص|عام|مذکور|مزبور|درباره|در|حکم|ناظر|مربوط|حاکم|جاری|سابق|قدیم|اصلاحی|الحاقی|مجازات‌ها|مجازاتها|تعلیق|را|که|و|به|نیز|پس|دو|اجتهادی|دعوای|عدم|صادر|ساقط|قرار|گواهی|نحوه|می|است؛|و،)$/.test(afterLaw[2])) {
        ref.law = null; ref.explicitLaw = false;
        return Object.assign(ref, { status: 'unresolved', reason: 'unknown-law', unknownLawText: (afterLaw[1] + ' ' + afterLaw[2]).trim() });
      }
    }
    if (ref.article === 186 && /تقاضای سازش/.test(window + ' ' + (ctx.headingTrail || []).join(' ')) && courseOfDay(ctx.sourceDay) === 'acp') {
      law = 'acp'; explicitLaw = true; lawSource = 'context';
    }
    if (!law && ref.article === 12 && ref.list.length === 1 && !ref.to && !(ctx.headingTrail || []).some(h => /حمایت خانواده/.test(h)) && (/(?:دادگاه صلح|قانون صلح|بند\s*[0-9۰-۹]+)\s*$/.test(paragraph.slice(Math.max(0, pStart - 30), pStart)) || /^\s*(?:قانون\s+)?صلح/.test(paragraph.slice(pEnd, pEnd + 16)) || (ref.band != null && /دادگاه صلح|نصاب/.test(paragraph)))) { law = 'shora'; explicitLaw = true; lawSource = 'context'; }
    if (!law && ref.article === 29 && ref.list.length === 1 && /مهریه|خانواده/.test(paragraph) && courseOfDay(ctx.sourceDay) === 'acp') { law = 'family'; explicitLaw = true; lawSource = 'context'; }
    if (!law && pStart > 0) {
      const segStart = Math.max(paragraph.lastIndexOf('؛', pStart - 1), paragraph.lastIndexOf('.', pStart - 1)) + 1;
      const segment = paragraph.slice(segStart, pStart);
      if (segment.length <= 220 && (/^\s*(?:منابع:|[-*]?\s*)(?:قانون|لایحه)/.test(segment) || /منابع:/.test(paragraph.slice(0, pStart)))) {
        law = lastLawBefore(segment, segment.length);
        if (law) { explicitLaw = true; lawSource = 'segment-law'; }
      }
    }
    {
      const weakLaw = !law || ['day-default', 'section-heading', 'section-heading-law', 'same-day-heading-exact', 'same-day-single-law'].includes(lawSource);
      const paraHead = (ctx.headingTrail || []).join(' ');
      if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article <= 26 && /(?:مادهٔ?\s*[0-9۰-۹]+\s+لایحه|لایحهٔ استقلال)/.test(paragraph.slice(Math.max(0, pStart - 260), pStart)) && !/آیین‌نامه/.test(paragraph.slice(Math.max(0, pStart - 260), pStart))) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-layehe-antecedent-carry'; }
      else if (weakLaw && [152, 153].includes(ctx.sourceDay) && ref.article === 11 && /ضمانت اجرای مادهٔ?\s*۱۱\s+قانون|مادهٔ?\s*۱۱\s+قانون الزام/.test(paragraph)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-11-parent'; }
      if (weakLaw && ref.article === 10 && /سرقفلی/.test(paragraph) && /قانون ۱۳۷۶|تبصره‌های ماده ۶/.test(paragraph)) { law = 'rent-1376'; explicitLaw = true; lawSource = 'context-rent-1376-10'; }
      else if (weakLaw && ref.article === 104 && /تبصره/.test(ref.text) && /حبس|قابل‌گذشت|قابل گذشت/.test(paragraph)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-104-note'; }
      else if (weakLaw && ref.article === 14 && /توقف پرداخت|سوء اثر|سوءاثر/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-stop-payment'; }
      else if (weakLaw && ref.article <= 30 && /چک/.test(paragraph) && /قرار موقوفی|اجراییه|تعقیب کیفری/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-procedure'; }
      else if (weakLaw && ref.article === 522 && /خسارت|اعسار|توانایی پرداخت/.test(paragraph)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-522'; }
      else if (weakLaw && ref.article === 143 && /تقصیر|مدیر|ورشکستگی/.test(paragraph + ' ' + paraHead) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-143'; }
      else if (weakLaw && ref.article === 58 && /اداره تصفیه|قانون ۱۳۱۸/.test(clause + ' ' + (ctx.headingTrail || []).slice(-1).join(' '))) { law = 'tasfiye'; explicitLaw = true; lawSource = 'context-tasfiye-58'; }
      else if (weakLaw && ref.article === 29 && /نحله|اجرت‌المثل|اجرت المثل/.test(paragraph)) { law = 'family'; explicitLaw = true; lawSource = 'context-family-29'; }
      else if (weakLaw && ref.article === 4 && /قانون افراز/.test(paragraph.slice(0, pStart))) { law = 'afraz'; explicitLaw = true; lawSource = 'context-afraz-antecedent'; }
      else if (weakLaw && ref.article >= 217 && ref.article <= 228 && /ادعای جعل|انکار و تردید/.test(paragraph)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-forgery'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article === 54 && /کارآموزی|دورهٔ کامل|جدول مقایسه/.test(paragraph + ' ' + paraHead)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-ayinname-54-table'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && /نه\s*$/.test(paragraph.slice(Math.max(0, pStart - 6), pStart)) && /لایحه/.test(paragraph.slice(Math.max(0, pStart - 80), pStart))) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-negated-layehe'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article <= 30 && /صندوق/.test(paragraph) && !/صندوق رأی|صندوق رای|هیأت عمومی|هیئت عمومی|انتخابات/.test(paragraph + ' ' + paraHead)) { law = 'bar-sandoogh'; explicitLaw = true; lawSource = 'context-sandoogh'; }
      else if (weakLaw && [152, 153].includes(ctx.sourceDay) && [10, 15].includes(ref.article) && /قانون الزام|تبصره‌های|نسخ/.test(paragraph + ' ' + paraHead)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent-article'; }
      else if (weakLaw && ref.article === 526 && /تسبیب|مباشرت/.test(paragraph + ' ' + paraHead)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-526'; }
      else if (weakLaw && ref.article >= 498 && /کتاب پنجم/.test(paragraph.slice(Math.max(0, pStart - 240), pEnd + 60))) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-book5-wide'; }
      else if (weakLaw && ctx.sourceDay >= 111 && ctx.sourceDay <= 118 && /آیین‌نامه/.test(paragraph.slice(Math.max(0, pStart - 30), pStart)) && /کارت|ضابط/.test(paragraph + ' ' + paraHead)) { law = 'zabitan-ayinname'; explicitLaw = true; lawSource = 'context-zabitan-regulation'; }
      else if (weakLaw && ref.article === 12 && /قانون شوراهای حل اختلاف|شوراهای حل اختلاف ۱۴۰۲/.test(paragraph.slice(Math.max(0, pStart - 260), pStart))) { law = 'shora'; explicitLaw = true; lawSource = 'context-shora-12-antecedent'; }
      else if (weakLaw && ref.article === 1 && /مسئولیت محدود سهامدار/.test(paragraph)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-1'; }
      else if (weakLaw && ref.article === 526 && ctx.sourceDay < 99) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-526'; }
      else if (weakLaw && ctx.sourceDay === 109 && ref.article <= 46 && ref.article !== 19 && /مفسد فی‌الارض|مواد مخدر/.test(paragraph)) { law = 'mokhadder'; explicitLaw = true; lawSource = 'context-narcotics-45'; }
      else if (weakLaw && ref.article === 12 && /قرار موقوفی تعقیب/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-12'; }
      else if (weakLaw && ctx.sourceDay === 85 && /قانون حمایت/.test(paragraph)) { law = 'atfal'; explicitLaw = true; lawSource = 'context-atfal-antecedent'; }
      else if (weakLaw && ctx.sourceDay === 107 && [5, 7].includes(ref.article) && /اختلاس|تعلیق از شغل|کیفرخواست/.test(paragraph)) { law = 'tashdid'; explicitLaw = true; lawSource = 'context-tashdid-107'; }
      else if (weakLaw && ref.article >= 12 && ref.article <= 17 && ctx.sourceDay !== 153 && /گواهی انحصار وراثت|ثبت احوال/.test(paragraph)) { law = 'sabt-ahval-ayinname'; explicitLaw = true; lawSource = 'context-sabt-ahval-certificate'; }
      else if (weakLaw && ref.article === 11 && /اظهارنامه/.test(paragraph) && /اعتراض به اصل ثبت/.test(paragraph)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-11'; }
      else if (weakLaw && ctx.sourceDay === 161 && /همان لایحه/.test(paragraph.slice(pEnd, pEnd + 24))) { law = 'eshtebahat-sabti'; explicitLaw = true; lawSource = 'context-eshtebahat-layehe'; }
      else if (weakLaw && ctx.sourceDay === 18 && ref.article <= 13 && /سرقفلی|قانون ۱۳۷۶|جدول تمایز/.test(paragraph + ' ' + paraHead)) { law = 'rent-1376'; explicitLaw = true; lawSource = 'context-rent-1376-cluster'; }
      else if (weakLaw && ref.article >= 1 && ref.article <= 6 && /قانون افراز/.test(paragraph.slice(0, pStart))) { law = 'afraz'; explicitLaw = true; lawSource = 'context-afraz-antecedent'; }
      else if (weakLaw && ref.article >= 276 && ref.article <= 290 && /وصیت اضطراری|وصیت‌نامه|امور حسبی/.test(paragraph + ' ' + paraHead)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-will'; }
      else if (weakLaw && ref.article === 13 && courseOfDay(ctx.sourceDay) !== 'cpp' && /ثنا|سامانه|مقرره|ابلاغ الکترونیکی/.test(paragraph + ' ' + paraHead)) { law = 'samane-ayinname'; explicitLaw = true; lawSource = 'context-samane-13'; }
      else if (weakLaw && ref.article === 150 && /قانون ۱۴۰۳|مالکیت صنعتی/.test(paragraph + ' ' + paraHead)) { law = 'malekiyat-sanati'; explicitLaw = true; lawSource = 'context-malekiyat-150'; }
      else if (weakLaw && ref.article === 118 && (ctx.sourceDay === 81 || /مدیر سهامی|اختیار مدیر|شرکت سهامی|محدودیت اختیار|در برابر ثالث/.test(paragraph + ' ' + paraHead))) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-118'; }
      else if (weakLaw && ref.article >= 286 && ref.article <= 287 && /برات|ضمان|دارنده/.test(paragraph + ' ' + paraHead)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-bill'; }
      else if (weakLaw && ref.article === 127 && /تضامنی/.test(paragraph + ' ' + paraHead)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-127'; }
      else if (weakLaw && ctx.sourceDay === 80 && ref.article === 11 && /داوری/.test(paragraph + ' ' + paraHead) && !/داده‌پیام|تجارت الکترونیکی/.test(paragraph + ' ' + paraHead)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-11'; }
      else if (weakLaw && /متن ۱۳۹۴|قانون ۱۳۹۴/.test(paragraph) && ref.article <= 30 && courseOfDay(ctx.sourceDay) === 'comm') { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-1394'; }
      else if (weakLaw && [52, 262].includes(ref.article) && /لایحه|اوراق قرضه/.test(paragraph + ' ' + paraHead)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-repeal-list'; }
      else if (weakLaw && ref.article >= 310 && ref.article <= 319 && /قانون تجارت/.test(paragraph)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-310'; }
      else if (weakLaw && ref.article === 36 && /اداره تصفیه|تصفیه امور ورشکستگی/.test(clause + ' ' + (ctx.headingTrail || []).slice(-1).join(' '))) { law = 'tasfiye'; explicitLaw = true; lawSource = 'context-tasfiye-36'; }
      else if (weakLaw && ref.list && ref.list.every(a => [14, 15, 17].includes(a)) && /مصرف‌کننده|قانون ۱۳۸۸|حمایت از حقوق مصرف/.test(paragraph + ' ' + paraHead)) { law = 'masraf'; explicitLaw = true; lawSource = 'context-masraf-repealed'; }
      else if (weakLaw && ref.article >= 73 && ref.article <= 75 && /قانون اجرای احکام/.test(paragraph)) { law = 'ejra'; explicitLaw = true; lawSource = 'context-ejra-73'; }
      else if (weakLaw && ctx.sourceDay === 153 && ref.article === 15 && /نسخ|پیش‌فروش/.test(paragraph + ' ' + paraHead)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-15'; }
      else if (weakLaw && ctx.sourceDay === 153 && ref.article >= 8 && ref.article <= 17 && /تبصرهٔ ۱۰|تبصره ۱۰/.test(paragraph + ' ' + paraHead)) { law = 'elzam-ayinname-tab10'; explicitLaw = true; lawSource = 'context-elzam-tab10'; }
      else if (weakLaw && [152, 153].includes(ctx.sourceDay) && ref.article <= 3 && /قانون الزام|ضمانت اجرای مادهٔ ۱ قانون|تبصرهٔ ۵ مادهٔ ۱|تبصرهٔ ۱ مادهٔ ۳/.test(paragraph + ' ' + paraHead)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent'; }
      else if (weakLaw && ref.list && ref.list.length > 1 && /گواهی انحصار وراثت|ثبت احوال/.test(paragraph + ' ' + paraHead) && /آیین‌نامه/.test(paragraph)) { law = 'sabt-ahval-ayinname'; explicitLaw = true; lawSource = 'context-sabt-ahval-list'; }
      else if (weakLaw && ref.article === 99 && /قانون شهرداری|کمیسیون مادهٔ ۹۹/.test(paragraph)) { law = 'shahrdari'; explicitLaw = true; lawSource = 'context-shahrdari-99'; }
      else if (weakLaw && /همان آیین‌نامه/.test(paragraph.slice(pEnd, pEnd + 24)) && /تبصرهٔ ۳|تبصره ۳/.test(paragraph.slice(Math.max(0, pStart - 300), pStart) + ' ' + paraHead)) { law = 'elzam-ayinname-tab3'; explicitLaw = true; lawSource = 'context-elzam-tab3-same'; }
      else if (weakLaw && ref.article === 57 && /نیمه‌آزادی/.test(paragraph + ' ' + paraHead)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-57'; }
      else if (weakLaw && ref.article === 19 && /درجه‌بندی حبس|درجه‌بندی تعزیرات/.test(paragraph)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-19'; }
      else if (weakLaw && ref.article === 2 && ref.mokarrar != null || weakLaw && /ماده ۲ مکرر/.test(ref.text) && /قاچاق ارز|قاچاق کالا/.test(paragraph + ' ' + paraHead)) { law = 'ghachagh'; explicitLaw = true; lawSource = 'context-ghachagh-2mokarrar'; }
      else if (weakLaw && ref.article === 19 && /مسؤولیت متضامن|مسئولیت متضامن|صادرکننده و صاحب امضا/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-19'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article === 18 && /تعلیق موقت|مواد ۸۹ و ۹۰|مادهٔ ۱۷ لایحه/.test(paragraph)) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-layehe-18'; }
      else if (weakLaw && ref.article === 682 && /محجوریت|محجور/.test(paragraph)) { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-682'; }
      else if (weakLaw && ctx.sourceDay === 101 && ref.list && ref.list.length > 1 && /قانون تشدید|ارتشاء، اختلاس و کلاهبرداری/.test(paragraph)) { law = 'tashdid'; explicitLaw = true; lawSource = 'context-tashdid-source-list'; }
      else if (weakLaw && ref.article >= 648 && ref.article <= 650 && /قانون مجازات اسلامی ۱۳۷۵|تعزیرات/.test(paragraph)) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-tazirat-648'; }
      else if (weakLaw && ref.article === 6 && ctx.sourceDay === 132 && /آیین‌نامه/.test(paragraph)) {
        ref.law = null; ref.explicitLaw = false; ref.lawSource = 'context-ayinname-557-unknown';
        return Object.assign(ref, { status: 'unresolved', reason: 'unknown-law' });
      }
    }
    {
      const around = paragraph.slice(Math.max(0, pStart - 90), pEnd + 90);
      const afterRef = paragraph.slice(pEnd, pEnd + 30);
      if ([150,151,152,153].includes(ctx.sourceDay) && /^\s*قانون(?![\u0600-\u06FF])/.test(afterRef) && /الزام|سامانهٔ ساماندهی|اسناد غیررسمی/.test(paragraph) && ref.article <= 15 && lawSource !== 'explicit-near' && !/^context-elzam-tab/.test(lawSource || '')) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent-law'; }
      else if (!law && /هیأت نظارت|هیئت نظارت/.test(around) && ref.article === 25) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-supervisory-board'; }
      else if (!law && /چک|صیاد/.test(around) && [72,73,74,75,110].includes(ctx.sourceDay) && ref.article <= 30) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque'; }
      else if (!law && /اخلال‌گران|اخلالگران/.test(around) && ctx.sourceDay === 108) { law = 'ekhlal'; explicitLaw = true; lawSource = 'context-ekhlal'; }
      else if (!law && /مواد مخدر/.test(around) && ref.article <= 46) { law = 'mokhadder'; explicitLaw = true; lawSource = 'context-narcotics'; }
      else if (!law && /اوراق بهادار/.test(around) && ctx.sourceDay === 110 && ref.article <= 60) { law = 'bazar'; explicitLaw = true; lawSource = 'context-securities'; }
      else if (!law && /داده‌پیام|تجارت الکترونیکی/.test(around) && ctx.sourceDay === 80) { law = 'tejarat-electronic'; explicitLaw = true; lawSource = 'context-ecommerce'; }
      else if (!law && /داوری/.test(around) && ctx.sourceDay === 80 && ref.article <= 36) { law = 'davari'; explicitLaw = true; lawSource = 'context-arbitration'; }
      if (lawSource !== 'explicit-near' && ctx.sourceDay === 169 && ref.article >= 600) { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-agency'; }
      if (ref.article > 728 && ref.article <= 756 && courseOfDay(ctx.sourceDay) === 'pen') { law = 'tazirat'; explicitLaw = true; lawSource = 'context-computer-crimes'; }
      if (lawSource !== 'explicit-near' && ((/ورشکستگی به تقصیر/.test(paragraph) && ref.article >= 660) || (/مزاحمت تلفنی/.test(paragraph) && ref.article >= 498))) { law = 'tazirat'; explicitLaw = true; lawSource = 'context-tazirat-topic'; }
      if (lawSource !== 'explicit-near' && !/^context-(elzam-tab|mahkumiyat|enteghal)/.test(lawSource || '') && ref.article <= 15 && /قانون الزام|الزام به ثبت|سامانهٔ ساماندهی/.test(paragraph) && /قانون/.test(around) && !(ctx.sourceDay === 161 && /اظهارنامه/.test(paragraph))) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent'; }
      if (lawSource !== 'explicit-near' && ctx.sourceDay === 66 && /قانون ۱۳۸۴|بازار اوراق/.test(around) && !(ref.list && ref.list.every(a => a === 51 || (a >= 53 && a <= 71)) && /لایحه|منسوخ/.test(paragraph))) { law = 'bazar'; explicitLaw = true; lawSource = 'context-securities-1384'; }
      if (/قانون ۱۳۹۲/.test(afterRef) && courseOfDay(ctx.sourceDay) === 'pen') { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-1392'; }
    }
    if (!law && ctx.headingTrail && ctx.headingTrail.length) {
      // قانون بخش جاری (نزدیک‌ترین سرتیتر قانون‌دار) بر پیش‌فرض روز و قانون جملهٔ قبل مقدم است.
      for (let i = ctx.headingTrail.length - 1; i >= 1 && !law; i--) {
        const hd = ctx.headingTrail[i] || '';
        const cand = detectLawIn(hd) || (ctx.sourceDay === 80 && /تجارت الکترونیکی|داده‌پیام/.test(hd) ? 'tejarat-electronic' : null)
          || (ctx.sourceDay === 80 && /داوری/.test(hd) ? 'davari' : null)
          || (ctx.sourceDay === 80 && /مصرف‌کننده|مصرف کننده/.test(hd) ? 'masraf' : null)
          || (/آیین‌نامهٔ میانجیگری/.test(hd) ? 'miyanjigari-ayinname' : null)
          || (/مالکیت صنعتی|نام تجاری/.test(hd) && ctx.sourceDay === 63 ? 'malekiyat-sanati' : null)
          || (/آیین‌نامهٔ تبصرهٔ ۱۰/.test(hd) ? 'elzam-ayinname-tab10' : null)
          || (/آیین‌نامهٔ تبصرهٔ ۸/.test(hd) ? 'elzam-ayinname-tab8' : null)
          || (/آیین‌نامهٔ تبصرهٔ ۳/.test(hd) ? 'elzam-ayinname-tab3' : null)
          || (/آیین‌نامهٔ مادهٔ ۱۰/.test(hd) ? 'elzam-ayinname-10' : null)
          || (/آیین‌نامهٔ مادهٔ ۳/.test(hd) ? 'elzam-ayinname-3' : null);
        if (!cand || !lawPlausible(cand, ref.article)) continue;
        const ranges = [];
        let rm; const rangeRe = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
        while ((rm = rangeRe.exec(hd))) ranges.push([num(rm[1]), rm[2] ? num(rm[2]) : num(rm[1])]);
        // سرتیتر قانون‌دارِ بخش، حتی بدون بازهٔ ماده، قانون همان بخش است؛
        // اما سرتیتر مقایسه‌ای با بازهٔ ناسازگار قانون ارجاع نیست.
        if (ranges.length && !ranges.some(([a, b]) => ref.article >= a - 2 && ref.article <= b + 12) && i === ctx.headingTrail.length - 1) continue;
        // سرتیتر نزدیکِ ماده‌دار بدون نام قانون، قانون بخش والدِ مقایسه‌ای را نمی‌گیرد.
        const nearest = ctx.headingTrail[ctx.headingTrail.length - 1] || '';
        if (i < ctx.headingTrail.length - 1 && new RegExp('(?:مواد|ماده)\\s*' + ref.article + '(?![0-9])').test(norm(nearest)) && !detectLawIn(nearest)) break;
        law = cand; explicitLaw = true; lawSource = 'section-heading-law';
      }
    }
    if (law === 'ejra-ayinname' && courseOfDay(ctx.sourceDay) === 'cpp' && ref.article > 60) { law = 'cpp'; lawSource = 'context-cpp-not-ejra-ayinname'; }
    if (law && !lawPlausible(law, ref.article)) { if (ref.list && ref.list.length > 1 && ref.list.some(a => lawPlausible(law, a))) ref._explicitListLaw = law; law = null; explicitLaw = false; lawSource = null; }
    if (!law && ctx.headingTrail && ctx.headingTrail.length) {
      for (let i = ctx.headingTrail.length - 1; i >= 0 && !law; i--) {
        const hd = ctx.headingTrail[i] || '';
        if (i === 0) continue; // H1 عنوان روز است، قانون بخش نیست
        const ranges = [];
        let rm; const rangeRe = new RegExp('(?:مواد|مادهٔ?|ماده)\\s*(' + N + ')(?:\\s*(?:تا|-|–)\\s*(' + N + '))?', 'g');
        while ((rm = rangeRe.exec(hd))) ranges.push([num(rm[1]), rm[2] ? num(rm[2]) : num(rm[1])]);
        law = headingLawForArticle(hd, ref.article, ctx.sourceDay) || detectLawIn(hd);
        if (law && !lawPlausible(law, ref.article)) law = null;
        const maxArt = { family: 58, shora: 41, hesbi: 378, 'bar-keyfiyat': 10, 'bar-vokala': 58, 'bar-esteghlal': 26, 'bar-ayinname': 164, hadnegar: 20, 'elzam-sabt': 20, tashil: 10, 'civil-liability': 16, 'rent-1376': 13, 'rent-1356': 32 }[law];
        if (law && maxArt && ref.article > maxArt) law = null;
        if (law && ranges.length && !ranges.some(([a, b]) => ref.article >= a && ref.article <= b) && law !== defaultLawForDay(ctx.sourceDay) && maxArt && ref.article > Math.max(...ranges.map(r => r[1])) + 80) law = null;
        if (!law && courseOfDay(ctx.sourceDay) === 'bar') {
          if (/آیین‌نامه/.test(hd) && !/لایحه/.test(hd.slice(0, hd.indexOf('آیین‌نامه')))) law = 'bar-ayinname';
          else if (/لایحه/.test(hd) && !/آیین‌نامه/.test(hd)) law = 'bar-esteghlal';
        }
        if (!law && /آیین‌نامهٔ مادهٔ ۳/.test(hd)) law = 'elzam-ayinname-3';
        if (!law && /آیین‌نامهٔ مادهٔ ۱۰/.test(hd)) law = 'elzam-ayinname-10';
        if (!law && /آیین‌نامهٔ تبصرهٔ ۳/.test(hd)) law = 'elzam-ayinname-tab3';
        if (!law && /آیین‌نامهٔ تبصرهٔ ۱۰/.test(hd)) law = 'elzam-ayinname-tab10';
        if (!law && /آیین‌نامهٔ تبصرهٔ ۸/.test(hd)) law = 'elzam-ayinname-tab8';
        if (!law && courseOfDay(ctx.sourceDay) === 'bar' && /قانون وکالت/.test(hd) && /لایحه/.test(hd) && ref.article > 26 && ref.article <= 58) law = 'bar-vokala';
        if (law === 'civil' && !/قانون مدنی/.test(hd)) law = null;
        if (law === 'comm' && !/قانون تجارت/.test(hd)) law = null;
      }
      if (law) { explicitLaw = true; lawSource = 'section-heading'; }
    }
    if (!law && index && index.intervals) {
      const arts0 = ref.to ? [ref.article, ref.to] : (ref.list || [ref.article]);
      let byDay = _lawCache.get(index);
      if (!byDay) { byDay = new Map(); _lawCache.set(index, byDay); }
      if (!byDay.has('day:' + ctx.sourceDay)) byDay.set('day:' + ctx.sourceDay, index.intervals.filter(t => t.day === ctx.sourceDay && (t.priority || 0) >= 80));
      const same = byDay.get('day:' + ctx.sourceDay).filter(t => arts0.every(a => t.from <= a && t.to >= a));
      const nearest = (ctx.headingTrail || []).filter(Boolean).pop();
      const headingIntervals = byDay.get('day:' + ctx.sourceDay).filter(t => norm(t.heading || '') === norm(nearest || '') && t.from <= ref.article && t.to >= (ref.to || ref.article));
      if (headingIntervals.length && new Set(headingIntervals.map(t => t.law)).size === 1 && lawPlausible(headingIntervals[0].law, ref.article)) {
        law = headingIntervals[0].law; explicitLaw = true; lawSource = 'same-day-heading-exact';
      }
      const exactHeading = same.filter(t => norm(t.heading || '') === norm(nearest || ''));
      const pool = exactHeading.length ? exactHeading : same;
      const laws0 = new Set(pool.map(t => t.law));
      if (!law && pool.length && laws0.size === 1 && (ctx.headingTrail || []).length) { law = pool[0].law; explicitLaw = true; lawSource = exactHeading.length ? 'same-day-heading-exact' : 'same-day-single-law'; }
    }
    if (!law && courseOfDay(ctx.sourceDay) === 'bar' && ref.article > 58 && ref.article <= 164) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-bar-article-range'; }
    if (law === 'ejra-ayinname' && courseOfDay(ctx.sourceDay) === 'cpp' && ref.article > 60) { law = 'cpp'; lawSource = 'context-cpp-not-ejra-ayinname'; }
    if (!law) { law = defaultLawForDay(ctx.sourceDay); if (law) lawSource = 'day-default'; }
    if (law === 'pen' && ref.article >= 498 && ctx.sourceDay >= 99 && ctx.sourceDay <= 110) { law = 'tazirat'; lawSource = 'context-tazirat-book5-number'; }
    if (law === 'comm' && ref.article > 600 && ref.list.length === 1 && !ref.to) { law = ref.article <= 756 ? 'tazirat' : 'civil'; lawSource = ref.article <= 756 ? 'context-tazirat-number' : 'context-civil-number'; }
    if (law === 'sodoor-chek' && ref.article > 30 && ref.list.length === 1 && !ref.to) { law = 'comm'; lawSource = 'context-comm-number'; }
    if (law === 'tashdid' && ref.article === 36) { law = 'pen'; lawSource = 'context-pen-article-36'; }
    if (!/^(explicit|context-bar)/.test(lawSource || '')) {
      const around2 = paragraph.slice(Math.max(0, pStart - 90), pEnd + 90);
      const after2 = paragraph.slice(pEnd, pEnd + 48);
      if (/^\s*(?:قانون\s+)?۱۳۶۷/.test(after2) || /کلاهبرداری مادهٔ?\s*۱\s*۱۳۶۷/.test(around2)) { law = 'tashdid'; explicitLaw = true; lawSource = 'explicit-1367'; }
      else if (/^\s*قاچاق انسان/.test(after2)) { law = 'ghachagh-insan'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/^\s*(?:قانون\s+)?صدور چک/.test(after2) && ref.article <= 30) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'explicit-cheque'; }
      else if (/^\s*(?:قانون\s+)?آیین دادرسی مدنی/.test(after2)) { law = 'acp'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/ق\.م\.ا/.test(after2) && ref.article >= 498) { law = 'tazirat'; explicitLaw = true; lawSource = 'explicit-tazirat'; }
      else if (courseOfDay(ctx.sourceDay) === 'bar' && /^\s*آیین‌نامه/.test(after2) && ref.article <= 164) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'explicit-ayinname'; }
      else if (/^\s*قانون ساماندهی/.test(after2)) { law = 'samandehi-maskan'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/^\s*قانون حمایت خانوادهٔ?\s*۱۳۵۳/.test(after2)) { law = 'former-family'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/^\s*قانون حمایت خانواده/.test(after2)) { law = 'family'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/مواد مخدر/.test(around2) && ref.article <= 46 && ctx.sourceDay >= 108) { if (!(courseOfDay(ctx.sourceDay) === 'bar' && /کیفیت/.test(paragraph))) { law = 'mokhadder'; explicitLaw = true; lawSource = 'explicit-narcotics'; } }
      else if (/کتاب پنجم/.test(around2) && ref.article >= 498) { law = 'tazirat'; explicitLaw = true; lawSource = 'explicit-book5'; }
      else if (/جرایم رایانه‌ای|رایانه‌ای/.test(around2) && ref.article >= 729) { law = 'rayane'; explicitLaw = true; lawSource = 'explicit-computer'; }
    }
    // قانون ناممکن از نظر بازهٔ مواد، قانون ارجاع نیست؛ جایگزین هم‌خانوادهٔ روشن یا بی‌قانون.
    if (law && !lawPlausible(law, ref.article)) {
      const alt = law === 'bar-esteghlal' && ref.article <= 58 ? 'bar-vokala'
        : law === 'bar-ayinname' && ref.article > 164 ? 'civil'
        : law === 'civil' && courseOfDay(ctx.sourceDay) === 'bar' && ref.article <= 164 ? 'bar-ayinname'
        : /^elzam-ayinname/.test(law) && ref.article <= 15 ? 'elzam-sabt'
        : law === 'ejra-vahad-tolidi' ? 'barname-haftom'
        : law === 'sabt-ayinname' && ctx.sourceDay >= 145 && ctx.sourceDay <= 147 ? 'ejra-ayinname'
        : law === 'comm' && ref.article <= 300 ? 'eslahi-tejarat'
        : null;
      law = alt; explicitLaw = !!alt; lawSource = alt ? 'law-range-correction' : null;
    }
    if (law === 'bar-esteghlal' && ref.article > 26 && ref.article <= 58) { law = 'bar-vokala'; lawSource = 'law-range-correction'; }
    if (courseOfDay(ctx.sourceDay) === 'bar' && ref.article > 164 && law === 'bar-ayinname') { law = 'civil'; lawSource = 'law-range-correction'; }
    if (courseOfDay(ctx.sourceDay) === 'pen' && ref.article >= 729 && ref.article <= 756) { law = 'rayane'; lawSource = 'context-computer-crimes'; }
    else if (courseOfDay(ctx.sourceDay) === 'pen' && ref.article >= 498 && ref.article <= 728 && law === 'pen' && !explicitLaw
        && !/دیه|قصاص|حدود|جنایت|ارش/.test((ctx.headingTrail || []).join(' ') + ' ' + paragraph.slice(Math.max(0, pStart - 80), pEnd + 80))) {
      law = 'tazirat'; lawSource = 'context-tazirat-number';
    }
    // «قانون تجارت» صریحِ چسبیده به ارجاع بر قرینهٔ بخش مدیران مقدم است.
    if (law === 'comm' && lawSource !== 'context-comm-105' && ctx.sourceDay >= 65 && ctx.sourceDay <= 81 && /مدیران|سرمایه|شرکت سهامی|مسئولیت مدیران/.test((ctx.headingTrail || []).join(' ') + ' ' + paragraph.slice(Math.max(0, pStart - 80), pEnd + 80)) && ref.article <= 300 &&
        !/قانون تجارت(?!\s*۱۳۴۷)|ق\.ت\./.test(paragraph.slice(Math.max(0, pStart - 40), pStart) + paragraph.slice(pEnd, pEnd + 40))) {
      law = 'eslahi-tejarat'; lawSource = 'context-eslahi-section';
    }
    if (ctx.sourceDay === 66 && ref.list && ref.list.length > 1 && ref.list[0] !== 51 && /قانون ۱۳۱۱|ردیف قانون تجارت|منسوخ/.test(paragraph) && law === 'eslahi-tejarat') {
      ref.law = 'comm'; ref.explicitLaw = true; ref.lawSource = 'repealed-comm-1311-list';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
    }
    if (ref.article >= 756 && (ref.to || ref.article) >= 756 && /الحاقی|تعزیرات|ملغی|منسوخ/.test(paragraph) && ['cpp', 'pen'].includes(courseOfDay(ctx.sourceDay))) {
      ref.law = 'tazirat'; ref.explicitLaw = true; ref.lawSource = 'repealed-range-756';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
    }
    // fresh12: هویت قانون از بافت روشن، نه همسایه/پیش‌فرض روز
    {
      const around12 = paragraph.slice(Math.max(0, pStart - 320), pEnd + 320);
      const before12 = paragraph.slice(Math.max(0, pStart - 320), pStart);
      if (/شماره‌ی قدیم|شمارهٔ قدیم/.test(before12.slice(-120)) && /تطبیق قطعی نکرده|قطعی نشده/.test(around12)) {
        ref.law = law || 'eslahi-tejarat'; ref.explicitLaw = true; ref.lawSource = 'former-unconfirmed';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (/تبصره قدیمی ماده/.test(before12.slice(-80) + ' ' + (ctx.headingTrail||[]).join(' ') + ' ' + paragraph.slice(pEnd,pEnd+120)) || (ref.article === 18 && /تبصره/.test(ref.text||'') && /ایام بازداشت قبلی/.test(paragraph.slice(pEnd,pEnd+220)))) {
        ref.law = 'pen'; ref.explicitLaw = true; ref.lawSource = 'former-note';
        return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      }
      if (ref.list && ref.list.length > 3 && !/در این فهرست نیست/.test(paragraph.slice(pEnd, pEnd + 40)) && /نامعتبر اعلام|منسوخ اعلام|فهرست قوانین و احکام نامعتبر/.test(paragraph) && ['comm','eslahi-tejarat'].includes(law)) {
        ref.law = law; ref.explicitLaw = true; ref.lawSource = 'repealed-list-identity';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }
      if (ctx.sourceDay === 65 && ref.article >= 94 && ref.article <= 115 && /سهم‌الشرکه|مسئولیت محدود/.test(around12)) { law = 'comm'; explicitLaw = true; lawSource = 'context-llc-comm'; }
      else if (ref.article === 22 && /ماده ۲۱ آیین دادرسی مدنی/.test(before12)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-antecedent'; }
      else if (ref.article === 15 && /اعسار/.test(around12) && /تاجر|ورشکستگی/.test(around12) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-15b'; }
      else if (ref.article === 11 && /داور/.test(around12) && /تابعیت|مقام ناصب|سرداور/.test(around12)) { law = 'davari'; explicitLaw = true; lawSource = 'context-davari-11'; }
      else if (ref.article === 126 && /شرکا/.test(around12) && /مسئول دیون|تضامنی/.test(around12)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-126'; }
      else if (ref.article === 19 && /تبصره/.test(around12) && /درجه/.test(around12) && courseOfDay(ctx.sourceDay) === 'pen') { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-19'; }
      else if (ref.list && ref.list.includes(48) && ref.list.includes(50) && /اوراق/.test(around12)) { law = 'bazar'; explicitLaw = true; lawSource = 'context-bazar-48-50'; }
      else if (/ق\.م\.ا\.\s*۱۳۹۲/.test(before12) && before12.lastIndexOf('ق.م.ا.') > before12.lastIndexOf('قانون حمایت') && courseOfDay(ctx.sourceDay) === 'pen' && ref.article <= 200) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-1392-list'; }
    }
    {
      const around13 = paragraph.slice(Math.max(0, pStart - 320), pEnd + 320);
      const before13 = paragraph.slice(Math.max(0, pStart - 320), pStart);
      if (ref.article === 128 && /ملازمه/.test(around13) && /ورشکستگی/.test(around13)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-128'; }
      else if (ref.article === 20 && /شخص حقوقی|مجازات/.test(around13) && ctx.sourceDay === 85) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-20'; }
      else if (ctx.sourceDay === 109 && ref.article <= 46 && /مواد مخدر|کیلوگرم/.test(around13) && !/کلیات ق\.م\.ا|درجه‌بندی/.test((ctx.headingTrail||[]).join(' ') + ' ' + around13)) { law = 'mokhadder'; explicitLaw = true; lawSource = 'context-mokhadder-day109'; }
      else if (/امور گمرکی/.test(around13)) { law = 'gomrok'; explicitLaw = true; lawSource = 'context-gomrok'; }
      else if (ctx.sourceDay === 149 && ref.article === 1 && /موانع چهارگانه|تعیین تکلیف/.test(around13)) { law = 'taeen-taklif'; explicitLaw = true; lawSource = 'context-taeen-1'; }
      else if (ctx.sourceDay === 150 && ref.article >= 3 && ref.article <= 14 && /نقشهٔ مواد|روز ۱۵۱/.test(around13)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-map'; }
      else if (ref.article === 1 && /تبصرهٔ ۱ مادهٔ ۱ قانون/.test(paragraph.slice(Math.max(0,pStart-20),pEnd+20)) && courseOfDay(ctx.sourceDay) === 'reg') { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-tab1'; }
      else if (ctx.sourceDay === 148 && ref.article === 4 && /قانون افراز|واحد ثبتی|شریک/.test(around13)) { law = 'afraz'; explicitLaw = true; lawSource = 'context-afraz-4'; }
      else if (ref.article === 313 && /امور حسبی/.test(around13)) { law = 'hesbi'; explicitLaw = true; lawSource = 'context-hesbi-313'; }
      else if (ref.article === 21 && /اناطه/.test(before13.slice(-60))) { law = 'cpp'; explicitLaw = true; lawSource = 'context-cpp-enate'; }
      else if (ref.article === 11 && /تعرفه/.test(around13) && ctx.sourceDay === 49) { law = 'tarfe-karshenas'; explicitLaw = true; lawSource = 'context-tarfe-11'; }
      else if (ref.article === 4 && /قانون کیفیت/.test(paragraph.slice(pEnd,pEnd+40))) { law = 'bar-keyfiyat'; explicitLaw = true; lawSource = 'context-keyfiyat-4'; }
    }
    {
      const around14 = paragraph.slice(Math.max(0, pStart - 360), pEnd + 360);
      const before14 = paragraph.slice(Math.max(0, pStart - 360), pStart);
      const trail14 = (ctx.headingTrail || []).join(' ');
      if (/مشمول قانون ۱۳۵۶|قانون ۱۳۵۶/.test(before14) && ref.list && ref.list.some(a => a > 13)) { law = 'rent-1356'; explicitLaw = true; lawSource = 'context-rent-1356-list'; }
      else if (ref.article === 3 && /مهریه|چهارده سکه/.test(around14)) { law = 'mahkumiyat'; explicitLaw = true; lawSource = 'context-mahkumiyat-mehrieh'; }
      else if (ctx.sourceDay === 152 && /آیین‌نامهٔ مادهٔ ۱۰/.test(trail14) && /^\s*\*\*ماده/.test(paragraph.slice(Math.max(0,pStart-4),pStart+10))) { law = 'elzam-ayinname-10'; explicitLaw = true; lawSource = 'context-elzam-ayin10-own'; }
      else if (ctx.sourceDay === 153 && /آیین‌نامهٔ تبصرهٔ ۱۰/.test(trail14) && lawSource !== 'explicit-near' && !/^(explicit-elzam|elzam-regulation)/.test(lawSource || '')) { law = 'elzam-ayinname-tab10'; explicitLaw = true; lawSource = 'context-elzam-tab10-own'; }
      else if (ctx.sourceDay === 149 && lawSource !== 'explicit-elzam-10' && ref.article >= 1 && ref.article <= 20 && /تعیین تکلیف|هیأت/.test(around14 + ' ' + trail14)) { law = 'taeen-taklif'; explicitLaw = true; lawSource = 'context-taeen-day149'; }
      else if (ref.article === 10 && /سامانهٔ مادهٔ ۱۰|سامانه ماده ۱۰/.test(around14)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-samane10'; }
      else if (ref.article === 16 && /قرارداد یکسان/.test(around14) && ctx.sourceDay === 152) { law = 'elzam-ayinname-3'; explicitLaw = true; lawSource = 'context-elzam-ayin3-16'; }
      else if (ref.article === 48 && /قانون ثبت/.test(around14)) { law = 'sabt'; explicitLaw = true; lawSource = 'context-sabt-48'; }
      else if (ref.article === 1 && /قانون الزام|الزام به ثبت رسمی|سند عادی|قولنامه/.test(paragraph) && courseOfDay(ctx.sourceDay) === 'comm' && ctx.sourceDay === 63) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-comm'; }
      else if (ref.to && ref.article >= 120 && ref.to <= 140 && /تضامنی|نسبی/.test(around14)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-tazamoni-range'; }
      else if (ref.list && ref.list[0] === 51 && ref.list.length > 1 && /لایحه/.test(around14)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-repealed-list'; }
      else if (ctx.sourceDay === 66 && ref.list && ref.list.every(a => a >= 51 && a <= 71)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-66'; }
      else if (ref.list && ref.list.includes(355) && /نسخ مشروط|تأییدنشده در تحقق شرط/.test(around14)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-conditional-repeal'; }
      else if (ref.list && ref.list.includes(268) && /مدیر تصفیه/.test(around14)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-268'; }
      else if (ref.article === 51 && /قانون ۱۳۱۱|در فهرست نسخ ۱۴۰۳ نیست/.test(around14)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-51-remaining'; }
      else if (ref.article === 135 && /لایحهٔ ۱۳۴۷|مدیر/.test(around14)) { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-135'; }
      else if (ref.to && ref.article === 33 && /بازار ثانویه|کارگزاری|بورس/.test(around14)) { law = 'bazar'; explicitLaw = true; lawSource = 'context-bazar-33-39'; }
      else if (ref.article === 2 && /قاچاق است/.test(paragraph.slice(pEnd, pEnd + 80))) { law = 'ghachagh'; explicitLaw = true; lawSource = 'context-ghachagh-2'; }
      else if (ref.list && ref.list.length > 1 && /قانون تشکیل دادگاه‌های عمومی و انقلاب/.test(paragraph.slice(pEnd, pEnd + 220))) {
        ref.law = 'former-tashkil'; ref.explicitLaw = true; ref.lawSource = 'repealed-tashkil-list';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }
      else if (ref.list && /قانون اصلاح پاره‌ای از قوانین دادگستری/.test(paragraph.slice(pEnd, pEnd + 220))) {
        ref.law = 'former-justice-amendments-1356'; ref.explicitLaw = true; ref.lawSource = 'repealed-1356-list';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
      }
    }
    {
      const around15 = paragraph.slice(Math.max(0, pStart - 360), pEnd + 360);
      const before15 = paragraph.slice(Math.max(0, pStart - 360), pStart);
      const trail15 = (ctx.headingTrail || []).join(' ');
      if (ref.article > 100 && /قانون ۱۳۵۶/.test(before15) && courseOfDay(ctx.sourceDay) === 'civil') { law = 'civil'; explicitLaw = true; lawSource = 'context-civil-over-rent'; }
      else if (ctx.sourceDay === 65 && ref.article >= 94 && ref.article <= 115) { law = 'comm'; explicitLaw = true; lawSource = 'context-llc-day65'; }
      else if (ref.article === 94 && /LLC|مسئولیت محدود/.test(around15)) { law = 'comm'; explicitLaw = true; lawSource = 'context-llc-94'; }
      else if (ref.article === 413 && /توقف|ورشکستگی|اظهار/.test(around15)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-413'; }
      else if (ref.list && ref.list.every(a => [14, 15, 17].includes(a)) && /مصرف‌کننده|قانون ۱۳۸۸/.test(around15) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'masraf'; explicitLaw = true; lawSource = 'context-masraf-repealed'; }
      else if (ref.article === 108 && /بند «الف»|ستاد|مزایده/.test(around15) && ctx.sourceDay === 146) { law = 'barname-haftom'; explicitLaw = true; lawSource = 'context-barname7-108b'; }
      else if (ctx.sourceDay === 152 && ref.article <= 32 && !(ref.article === 1 && ref.tab === 1) && /آیین‌نامهٔ مادهٔ ۳/.test(trail15)) { law = 'elzam-ayinname-3'; explicitLaw = true; lawSource = 'heading-elzam-ayin3-own'; }
      else if (ctx.sourceDay === 153 && ref.article <= 20 && /آیین‌نامهٔ تبصرهٔ ۳/.test(trail15)) { law = 'elzam-ayinname-tab3'; explicitLaw = true; lawSource = 'heading-elzam-tab3-own'; }
      else if (ref.article === 1 && ref.tab === 4 && /قانون الزام/.test(around15)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-tab4-1'; }
      else if (/آیین‌نامهٔ مادهٔ ۳/.test(paragraph.slice(pEnd, pEnd + 40))) { law = 'elzam-ayinname-3'; explicitLaw = true; lawSource = 'explicit-elzam-ayin3'; }
      else if (ref.article === 1 && ref.tab === 4 && /قانون الزام/.test(around15)) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-tab4-1'; }
      // قانون مجازات اسلامیِ صریحِ چسبیده به ارجاع (مثل بند ت مادهٔ ۲۲۴) بر پیش‌فرض آ.د.ک مقدم است.
      else if (courseOfDay(ctx.sourceDay) === 'cpp' && ref.article >= 200 && ref.article <= 400 && law === 'pen' &&
        !/قانون مجازات اسلامی|ق\.م\.ا/.test(paragraph.slice(Math.max(0, pStart - 40), pStart) + paragraph.slice(pEnd, pEnd + 40))) { law = 'cpp'; explicitLaw = true; lawSource = 'context-cpp-article'; }
      else if (ctx.sourceDay === 132 && ref.article === 6 && /مأمور مراقبتی|تعلیق اجرای مجازات/.test(around15)) { law = 'cpp-ayinname-557'; explicitLaw = true; lawSource = 'context-ayinname-557-6b'; }
      else if (ref.article === 1 && /۱۳۶۷/.test(before15.slice(-40))) { law = 'tashdid'; explicitLaw = true; lawSource = 'context-tashdid-1367-1'; }
      else if (ref.article === 547 && /ق\.ت\.|قانون تجارت|ورشکسته/.test(around15)) { law = 'comm'; explicitLaw = true; lawSource = 'context-comm-547'; }
      else if (ref.article === 6 && law === 'tashdid' && /منسوخ/.test(around15)) {
        ref.law = 'tashdid'; ref.explicitLaw = true; ref.lawSource = 'tashdid-6-repealed';
        return Object.assign(ref, { status: 'unresolved', reason: 'repealed-article' });
      }
      else if (ref.article === 3 && (/قاچاق انسان|فحشا|دختر.*زیر ۱۸|از مرز خارج/.test(paragraph) || (ctx.sourceDay === 110 && /حبس|وجوه|محاربه/.test(paragraph.slice(pEnd,pEnd+120))))) { law = 'ghachagh-insan'; explicitLaw = true; lawSource = 'context-human-3b'; }
      else if (ref.article === 326 && courseOfDay(ctx.sourceDay) === 'acp') { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-326-repealed'; }
      else if (courseOfDay(ctx.sourceDay) === 'bar' && ref.article >= 100 && ref.article <= 164 && /آیین‌نامه|انتظامی|ازکارافتادگی/.test(around15 + ' ' + trail15)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-bar-ayinname-article'; }
    }
    ref.law = law; ref.explicitLaw = explicitLaw; ref.lawSource = lawSource;
    {
      const repealedSets = {
        civil: [706, 1306, 1307, 1308, 1310, 1311], acp: [326, 411, 412],
        masraf: [14, 15, 17], cpp: [],
        comm: [21, 40, 43, 46, 47, 48, 49, 52, 53, 54, 55, 56, 76, 77, 78, 79, 80, 81, 82, 83, 88],
        'eslahi-tejarat': [51, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71],
      };
      const artsR = ref.to ? Array.from({ length: ref.to - ref.article + 1 }, (_, i) => ref.article + i) : (ref.list || [ref.article]);
      const setR = repealedSets[law];
      const nearAfter = paragraph.slice(pEnd, pEnd + 55);
      const nearBefore = paragraph.slice(Math.max(0, pStart - 55), pStart);
      const afterSeg = nearAfter.split(/(?:ماده|مواد)\s*[0-9۰-۹]|؛|\./)[0];
      const repealedWord = (afterSeg.length <= 38 && /^\s*(?:(?:قانون|لایحه|آیین‌نامه)[^؛.]{0,24}?)?(?:منسوخ|حذف شده|حذف‌شده|ملغی|برداشته شده)(?:\s+(?:است|شده|اعلام|اند|‌اند)|[.|\n،]|$)/.test(afterSeg))
        || /(?:منسوخ|حذف شده|حذف‌شده|ملغی)\s*(?:است|:|،)?\s*$/.test(nearBefore);
      const negated = /(?:نیست|نیستند|باقی است|باقی‌اند|در فهرست نسخ نیست)/.test(nearAfter + nearBefore + paragraph.slice(pEnd, pEnd + 160));
      if (law === 'former-tashkil') return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      if (!negated && repealedWord && law !== 'kahesh') {
        return Object.assign(ref, { status: 'unresolved', reason: artsR.length > 1 ? 'repealed-list' : 'repealed-article' });
      }
      if (setR && artsR.length && artsR.every(a => setR.includes(a)) && /(?:منسوخ|نسخ|حذف|ملغی|سابق|قدیم|فهرست|نامعتبر)/.test(paragraph + ' ' + (ctx.headingTrail || []).join(' ')) && !negated) {
        return Object.assign(ref, { status: 'unresolved', reason: artsR.length > 1 ? 'repealed-list' : 'repealed-article' });
      }
    }

    const arts = ref.to ? null : ref.list;
    let cands = intervalsForLaw(index, law).filter(t => {
      if (ref.to) return t.from <= ref.article && t.to >= ref.to;
      return arts.every(a => t.from <= a && t.to >= a);
    });
    if (law === 'hadnegar' && ref.article === 2 && !ref.to) {
      const cadastreExact = cands.filter(t => t.day === 138 && t.from === 2 && t.to === 2);
      if (cadastreExact.length) cands = cadastreExact;
    }
    if (!ref.to && arts.length > 1) {
      let cache0 = _lawCache.get(index);
      if (!cache0) { cache0 = new Map(); _lawCache.set(index, cache0); }
      const gkey = 'groups:' + law;
      if (!cache0.has(gkey)) {
        const groups0 = new Map();
        for (const t of intervalsForLaw(index, law)) {
          const k = t.day + '|' + norm(t.heading || '').replace(/\[[^\]]*(?:تأییدشده|تاییدشده|حل‌نشده|اجتهادی)[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
          if (!groups0.has(k)) groups0.set(k, []);
          groups0.get(k).push(t);
        }
        cache0.set(gkey, groups0);
      }
      const groups = cache0.get(gkey);
      for (const group of groups.values()) {
        if (arts.every(a => group.some(t => t.from <= a && t.to >= a))) {
          cands.push(group.slice().sort((a, b) => (b.priority || 0) - (a.priority || 0))[0]);
        }
      }
    }
    if (!ref.to && arts.length > 1) {
      const picked = []; const missing = []; const memberLaws = [];
      arts.forEach((a, i) => {
        if (law === 'tashdid' && a === 6 && /منسوخ/.test(paragraph)) { memberLaws[i] = 'tashdid'; return; }
        const memberRef = Object.assign({}, ref, { article: a, list: [a], text: 'ماده ' + a + ((ref.listMokarrar || [])[i] ? ' مکرر' : '') });
        let memberCands = intervalsForLaw(index, law).filter(t => t.from <= a && t.to >= a);
        let memberLaw = law;
        if (ref._explicitListLaw && i === arts.length - 1 && lawPlausible(ref._explicitListLaw, a)) memberLaw = ref._explicitListLaw;
        if (law === 'pen' && a >= 498 && !(a <= 555 && /روز ۹۵|اجتماع اسباب|دیات|موجبات ضمان|مباشرت|تسبیب/.test(paragraph + ' ' + (ctx.headingTrail || []).join(' ')))) memberLaw = 'tazirat';
        if (ctx.sourceDay === 108 && a <= 72 && /قاچاق/.test(paragraph)) memberLaw = 'ghachagh';
        if (law === 'comm' && a === 143 && /تقصیر|مدیر|ورشکستگی/.test(paragraph)) memberLaw = 'eslahi-tejarat';
        if (law === 'sodoor-chek' && a >= 300) memberLaw = 'comm';
        if (law === 'kahesh' && a > 15) memberLaw = 'pen';
        if (law === 'rayane' && a >= 498 && a <= 728) memberLaw = 'tazirat';
        if (law === 'pen' && a < 498 && !(ctx.sourceDay === 108 && a <= 72 && /قاچاق/.test(paragraph))) memberLaw = 'pen';
        if (memberLaw !== law) memberCands = intervalsForLaw(index, memberLaw).filter(t => t.from <= a && t.to >= a);
        const primaryLaw = defaultLawForDay(ctx.sourceDay);
        if (primaryLaw && law !== primaryLaw && lawPlausible(primaryLaw, a) && ['day-default', 'section-heading'].includes(lawSource)) {
          const primarySame = intervalsForLaw(index, primaryLaw).filter(t => t.day === ctx.sourceDay && t.from <= a && t.to >= a && (t.priority || 0) >= 85);
          if (primarySame.length) memberCands = primarySame;
        }
        if (!memberCands.length && (!law || !lawPlausible(law, a))) {
          const other = (index.intervals || []).filter(t => t.day === ctx.sourceDay && t.from <= a && t.to >= a && (t.priority || 0) >= 90);
          if (other.length) memberCands = memberCands.concat(other);
        }
        const scored = dedupeTargets(memberCands.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, memberRef) })));
        const strong = scored.filter(t => (t.priority || 0) > 40);
        const best = (strong.length ? strong : scored)[0];
        memberLaws[i] = best ? (best.law || memberLaw) : memberLaw;
        if (!best) missing.push(a);
        else {
          const clauseLimited = /بندهای? \d+/.test(norm(best.heading || ''));
          const extras = clauseLimited ? scored.filter(t => t !== best && t.day === best.day && t.law === best.law && t.from === a && t.to === a && /بندهای? \d+/.test(norm(t.heading || '')) && (t.priority || 0) > 40) : [];
          for (const cand of [best, ...extras]) {
            const dup = picked.find(t => t.day === cand.day && norm(t.heading || '') === norm(cand.heading || ''));
            if (dup) { if (!(dup.members || []).includes(a)) dup.members = (dup.members || [dup.member]).concat(a); }
            else picked.push(Object.assign({}, cand, { member: a, members: [(ref.listMokarrar || [])[i] ? a + 'مکرر' : a] }));
          }
        }
      });
      ref.memberLaws = memberLaws;
      if (missing.length && !picked.length) return Object.assign(ref, { status: 'unresolved', reason: 'no-target', missingArticles: missing });
      if (missing.length) return Object.assign(ref, { status: 'choices', choices: picked.slice(0, 64).map(stripScore), reason: 'list-member-no-target', missingArticles: missing });
      const prunedPicked = picked.filter(t => (t.law === law || (t.members || []).some(a => memberLaws[arts.indexOf(a)] === t.law)) && !/جدول پوشش|برداشت‌های رایج|نقشهٔ مواد/.test(t.heading || '') &&
        !picked.some(o => o !== t && o.day === t.day && o.law === t.law && o.from >= t.from && o.to <= t.to &&
          (o.to - o.from) < (t.to - t.from) && ((o.members || []).every(a => (t.members || []).includes(a)))));
      const finalPicked = prunedPicked.length ? prunedPicked : picked;
      if (finalPicked.length === 1) return Object.assign(ref, { status: 'linked', target: stripScore(finalPicked[0]) });
      if (finalPicked.length > 64) return Object.assign(ref, { status: 'unresolved', reason: 'range-too-wide' });
      return Object.assign(ref, { status: 'choices', choices: finalPicked.map(stripScore), reason: 'list-spans-sections' });
    }
    if (ref.to && cands.length && (cands.every(t => (t.priority || 0) <= 40) || cands.some(t => (t.to - t.from) > 20 && (t.priority || 0) >= 60 && t.day !== ctx.sourceDay))) {
      const overlappingStrong = intervalsForLaw(index, law).filter(t => t.from <= ref.to && t.to >= ref.article && (t.priority || 0) >= 80 && (t.to - t.from) <= 20);
      if (overlappingStrong.length) cands = [];
    }
    if (!cands.length && ref.to) {
      // بازه‌ای که از چند روز می‌گذرد: انتخاب‌ها را شفاف نشان بده، مقصد قطعی نساز.
      cands = intervalsForLaw(index, law).filter(t => t.from <= ref.to && t.to >= ref.article && (t.priority || 0) > 40);
      if (cands.length) {
        if (ref.to - ref.article <= 160) {
          const picked = [];
          for (let a = ref.article; a <= ref.to; a++) {
            const memberRef = Object.assign({}, ref, { article: a, list: [a], to: null });
            const scoredA = dedupeTargets(cands.filter(t => t.from <= a && t.to >= a)
              .map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, memberRef) })));
            const best = scoredA[0];
            if (best) {
              const dupR = picked.find(t => t.day === best.day && norm(t.heading || '').replace(/\[[^\]]*\]/g, '').trim() === norm(best.heading || '').replace(/\[[^\]]*\]/g, '').trim());
              if (dupR) { dupR.members = (dupR.members || []).concat(a); }
              else picked.push(Object.assign({}, best, { member: a, members: [a] }));
            }
            if (best && /بندهای? \d+/.test(norm(best.heading || ''))) for (const t of scoredA.filter(x => x.day === best.day && x.law === best.law && x.from === a && x.to === a && /بندهای? \d+/.test(norm(x.heading || '')))) if (!picked.some(y => y.day === t.day && norm(y.heading || '') === norm(t.heading || ''))) picked.push(Object.assign({}, t, { member: a, members: [a] }));
            if (law === 'acp' && a === 107) for (const t of scoredA.filter(x => /مادهٔ ۱۰۷ [الفبج]/.test(x.heading || ''))) if (!picked.some(y => y.day === t.day && norm(y.heading || '') === norm(t.heading || ''))) picked.push(t);
            if (law === 'sabt' && (a === 18 || a === 19)) for (const t of scoredA.filter(x => /مکرر/.test(x.heading || ''))) if (!picked.some(y => y.day === t.day && norm(y.heading || '') === norm(t.heading || ''))) picked.push(t);
            if (law === 'pen' && a === 157) for (const t of scoredA.filter(x => /ماده ۱۵۷/.test(x.heading || ''))) if (!picked.some(y => y.day === t.day && norm(y.heading || '') === norm(t.heading || ''))) picked.push(t);
          }
          for (const t of picked) { const wider = picked.find(o => o !== t && o.day === t.day && o.law === t.law && o.from <= t.from && o.to >= t.to && (o.to - o.from) > (t.to - t.from) && t.from === t.to); if (wider) wider.members = Array.from(new Set((wider.members || []).concat(t.members || [t.from]))).sort((x, y) => x - y); }
          let prunedRange = picked.filter(t => !picked.some(o => o !== t && o.day === t.day && o.law === t.law && o.from <= t.from && o.to >= t.to && (o.to - o.from) > (t.to - t.from) && t.from === t.to));
          const headingCovers = (t, a) => {
            if (t.from <= a && t.to >= a) return true;
            if ((t.members || []).includes(a)) return true;
            const hn = norm(t.heading || ''); let hm; const hre = /(?:مواد|ماده) (\d+)(?: تا (\d+))?/g;
            while ((hm = hre.exec(hn))) { const f = +hm[1], tt = hm[2] ? +hm[2] : f; if (a >= f && a <= tt) return true; }
            return false;
          };
          const coversAll = list => { for (let a = ref.article; a <= ref.to; a++) if (!list.some(t => headingCovers(t, a))) return false; return true; };
          const withoutGeneric = prunedRange.filter(t => !(/^(?:[0-9۰-۹]+[-.]\s*)?شرح (?:ماده‌به‌ماده|قیدمحور)/.test(t.heading || '') && prunedRange.some(o => o !== t && headingCovers(o, t.from))));
          if (withoutGeneric.length && withoutGeneric.length < prunedRange.length && coversAll(withoutGeneric)) prunedRange = withoutGeneric;
          if (prunedRange.length === 1) return Object.assign(ref, { status: 'linked', target: stripScore(prunedRange[0]) });
          if (prunedRange.length > 64) return Object.assign(ref, { status: 'unresolved', reason: 'range-too-wide' });
          if (prunedRange.length) return Object.assign(ref, { status: 'choices', choices: prunedRange.map(stripScore), reason: 'range-spans-days' });
        }
        if (ref.to - ref.article > 180) return Object.assign(ref, { status: 'unresolved', reason: 'range-too-wide' });
        const scored = dedupeTargets(cands.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 64).map(stripScore), reason: 'range-spans-days' });
      }
    }
    if (!law && cands.length) {
      const laws = new Set(cands.map(t => t.law));
      const sameDay = cands.filter(t => t.day === ctx.sourceDay);
      if (laws.size > 1 && !sameDay.length) {
        return Object.assign(ref, { status: 'unresolved', reason: 'ambiguous-law', candidateLaws: Array.from(laws) });
      }
      if (laws.size > 1 && new Set(sameDay.map(t => t.law)).size > 1) {
        const scored = dedupeTargets(sameDay.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, false, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 4).map(stripScore), reason: 'ambiguous-law' });
      }
    }
    if (!law && cands.length) {
      const laws = new Set(cands.map(t => t.law));
      if (laws.size > 1) {
        const scored = dedupeTargets(cands.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, false, ref) })));
        const byLaw = [];
        const scoredClean = scored.filter(t => !/جدول پوشش/.test(t.heading || '')); if (scoredClean.length) scored.splice(0, scored.length, ...scoredClean);
        for (const t of scored) if (!byLaw.some(x => x.law === t.law)) byLaw.push(t);
        return Object.assign(ref, { status: 'choices', choices: byLaw.slice(0, 6).map(stripScore), reason: 'ambiguous-law' });
      }
    }
    const out = finish(ref, cands, ctx, explicitLaw);
    if (out.status === 'linked' && !out.law) out.law = out.target.law;
    return out;
  }

  /* طبقهٔ مطمئن لینک مستقیم در روزهای غیرنمونه (طرح محافظه‌کارانه):
     فقط قانونی که صریح کنار ارجاع آمده (explicit-*)، یا بخش آموزشی همان روز
     با تطابق دقیق سرتیتر، یا ارجاع صریح رأی/نظریه/روز. بقیهٔ حدس‌های بافتی
     (day-default، context-*، سرتیتر قانون‌دار و مشابه) لینک مستقیم نمی‌شوند
     و به انتخاب شفاف تنزل می‌کنند؛ لینک اشتباه از بی‌لینکی بدتر است.
     روزهای نمونهٔ بازبینی‌شده از این تنزل مستثنا هستند. */
  function isTrustedDirectLink(ref) {
    if (!ref || ref.status !== 'linked') return false;
    if (ref.kind === 'precedent' || ref.kind === 'advisory' || ref.kind === 'day') return true;
    const src = ref.lawSource || '';
    return src === 'same-day-heading-exact' || /^explicit(-|$)/.test(src);
  }
  function applyConservativeDemotion(ref, ctx) {
    if (!ref || ref.status !== 'linked') return ref;
    const sourceDay = ctx && typeof ctx === 'object' ? ctx.sourceDay : ctx;
    if (PILOT_DAYS.includes(sourceDay)) return ref;
    if (isTrustedDirectLink(ref)) return ref;
    // نام قانون صریح کنار ارجاع، حتی اگر برچسب داخلی context-* باشد، مطمئن است.
    if (ctx && ctx.paragraph && ref.kind === 'article') {
      const pStart = ctx.paragraphStart != null ? ctx.paragraphStart + ref.start : ctx.paragraph.indexOf(ref.text);
      if (pStart >= 0) {
        const named = detectExplicitLaw(ctx.paragraph, pStart, pStart + ref.text.length);
        if (named && named === ref.law) { ref.trustedBy = 'explicit-law-name'; return ref; }
      }
    }
    ref.demotedFrom = ref.lawSource || ref.kind;
    // مقصد احتمالی در choices می‌ماند؛ target فقط برای اثبات/ممیزی حفظ می‌شود
    // و وضعیت choices یعنی هیچ‌جا لینک مستقیم قطعی ساخته نمی‌شود.
    ref.choices = ref.target ? [ref.target] : [];
    ref.status = 'choices';
    ref.reason = 'conservative-unverified-law';
    return ref;
  }

  function findReferences(text, ctx, index) {
    ctx = Object.assign({}, ctx || {});
    if (!ctx.paragraph) ctx.paragraph = text;
    const out = []; let m; REF_RE.lastIndex = 0;
    while ((m = REF_RE.exec(text))) {
      if (!m[0]) { REF_RE.lastIndex++; continue; }
      const ref = parseReferenceMatch(m, ctx);
      if (!ref) continue;
      // «مادهٔ ۳» داخل تاریخ/شمارهٔ پرونده با عدد چسبیده به / ارجاع نیست.
      const before = text[ref.start - 1] || '', after = text[ref.end] || '';
      if (before === '/' || after === '/') continue;
      if (ref.kind === 'article' && ref.article >= 1200 && ref.article <= 1410 && /^مواد/.test(ref.text) && /جدول/.test(text.slice(Math.max(0, ref.start - 30), ref.start)) && !/قانون مدنی/.test(text.slice(Math.max(0, ref.start - 80), ref.end + 80))) continue;
      const resolved = applyConservativeDemotion(resolveReference(ref, ctx, index), ctx);
      resolved.documentId = documentId(resolved);
      resolved.registryStatus = registryStatus(resolved);
      resolved.sourceDay = ctx.sourceDay || null;
      resolved.headingTrail = (ctx.headingTrail || []).slice();
      out.push(resolved);
    }
    return out;
  }

  /* شمارش روی Markdown: همان قواعد بخش‌های مجاز/ممنوع نمایش. */
  function analyzeMarkdown(md, sourceDay, index) {
    const lines = String(md || '').split(/\n/);
    let trail = []; let inFence = false; const refs = []; let inAuthor = false; let authorLevel = 0;
    let block = []; let blockStart = 0; let offset = 0;
    const flush = () => {
      if (!block.length) return;
      const text = block.join('\n');
      if (!isExcludedSection(trail)) {
        const found = findReferences(text, { sourceDay, paragraph: text, paragraphStart: 0, headingTrail: trail.slice() }, index);
        for (const r of found) { r.sourceStart = blockStart + r.start; r.sourceEnd = blockStart + r.end; }
        refs.push(...found.filter(r => !(r.article === 1392 && /^\|\s*ماده ۱۳۹۲\s*\|/.test(text.trim()))));
      }
      block = [];
    };
    for (const line of lines) {
      const lineStart = offset; offset += line.length + 1;
      if (/^```/.test(line)) { flush(); inFence = !inFence; continue; }
      if (inFence) continue;
      if (line.includes('<!-- /author-path -->')) { flush(); inAuthor = false; authorLevel = 0; continue; }
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm && /افزودهٔ آموزشی|مسیر یادگیری مؤلف‌محور|پروندهٔ مرکزی و نخ روایی/.test(hm[2])) { inAuthor = true; authorLevel = hm[1].length; }
      else if (inAuthor && hm && hm[1].length <= authorLevel) { inAuthor = false; authorLevel = 0; }
      if (inAuthor) continue;
      if (hm) {
        flush();
        const lvl = hm[1].length;
        trail = trail.slice(0, lvl - 1); trail[lvl - 1] = hm[2].trim();
        continue;
      }
      if (!line.trim()) { flush(); continue; }
      if (/\[(?:افزودهٔ آموزشی|پل آموزشی)[^\]]*\]|\[اصلاح حقوقی[^\]]*\]/.test(line)) { flush(); continue; }
      if (/^\|?[\s:|-]+\|?$/.test(line) && line.includes('-')) continue;
      if (line.trim().startsWith('|')) { flush(); blockStart = lineStart; block.push(line); flush(); continue; }
      if (!block.length) blockStart = lineStart;
      block.push(line);
    }
    flush();
    const by = { candidate: refs.length, linked: 0, choices: 0, unresolved: 0, reasons: {} };
    for (const r of refs) {
      by[r.status]++;
      if (r.reason) by.reasons[r.reason] = (by.reasons[r.reason] || 0) + 1;
    }
    return { refs, counts: by };
  }

  function stripMd(s) {
    return String(s || '')
      .replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1').replace(/^\s*[-*]\s+/gm, '').replace(/\|/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function extractSection(md, heading) {
    const lines = String(md || '').split(/\n/);
    const target = norm(heading || '');
    let start = -1, level = 9;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,4})\s+(.*)$/);
      if (m && norm(m[2]) === target) { start = i; level = m[1].length; break; }
    }
    if (start < 0) return String(md || '');
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,4})\s+/);
      if (m && m[1].length <= level) { end = i; break; }
    }
    return lines.slice(start, end).join('\n');
  }
  function excerptFor(md, target, ref) {
    const section = extractSection(md, target && target.heading);
    if (ref && ref.kind === 'article') {
      const row = section.split(/\n/).find(l => {
        const cells = l.split('|').map(c => stripMd(c));
        return cells.length > 2 && cells[1] && num(cells[1].match(/^[0-9۰-۹٠-٩]+/)?.[0]) === ref.article;
      });
      if (row) { const t = stripMd(row); return t.length > 760 ? t.slice(0, 760).replace(/\s+\S*$/, '') + '…' : t; }
    }
    const blocks = section.split(/\n\s*\n/).map(stripMd)
      .filter(b => b.length > 25 && norm(b) !== norm(target && target.heading) && !/^\d+[.)]\s/.test(b) && !/^[الفبجد][.)]\s/.test(b));
    const needles = [];
    if (ref) {
      if (ref.kind === 'article') {
        if (ref.tab != null) needles.push('تبصره ' + ref.tab + ' ماده ' + ref.article, 'تبصره ماده ' + ref.article);
        if (ref.band != null) needles.push('بند ' + ref.band + ' ماده ' + ref.article);
        needles.push('ماده ' + ref.article, 'مواد ' + ref.article);
      } else if (ref.kind === 'precedent') needles.push('رأی وحدت رویه شماره ' + ref.number, 'رأی وحدت رویه', 'شماره ' + ref.number, 'رأی ' + ref.number);
      else if (ref.kind === 'advisory') needles.push(String(ref.number));
    }
    if (target && target.anchor) needles.push(stripMd(target.anchor).slice(0, 24));
    let best = null, bestScore = -1;
    for (const b of blocks) {
      const nb = norm(b); let score = 0;
      needles.forEach((n, i) => { if (n && nb.includes(norm(n))) score += 10 - i; });
      if (target && target.law && nb.includes(norm(lawLabel(target.law)))) score += 2;
      if (score > bestScore) { bestScore = score; best = b; }
    }
    if (!best) best = blocks[0] || stripMd(section).slice(0, 700);
    return best.length > 760 ? best.slice(0, 760).replace(/\s+\S*$/, '') + '…' : best;
  }
  function confidenceTags(text) {
    const tags = String(text || '').match(/\[(حل‌نشده|تأییدنشده|اجتهادی|تأییدشده|نص)[^\]]*\]/g) || [];
    return Array.from(new Set(tags));
  }

  const pure = {
    PILOT_DAYS, LAWS, LAW_BY_ID, courseOfDay, toEn, num, norm, lawLabel,
    detectLawNear, detectLawIn, detectExplicitLaw, defaultLawForDay, lawPlausible, headingLawForArticle, isExcludedSection, findReferences, resolveReference,
    analyzeMarkdown, stripMd, extractSection, excerptFor, confidenceTags, documentId, registryStatus, lawSlug, lastLawBefore,
    isTrustedDirectLink, applyConservativeDemotion,
  };
  root.ReferencePure = pure;
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;

  /* ================= DOM ================= */
  if (typeof document === 'undefined') return;
  const stackKey = 'ek:ref-stack';
  const pendingKey = 'ek:ref-pending';
  function loadStack() {
    try { return JSON.parse(sessionStorage.getItem(stackKey) || '[]'); } catch (e) { return []; }
  }
  function saveStack(s) {
    try { sessionStorage.setItem(stackKey, JSON.stringify(s)); } catch (e) { /* حافظهٔ جلسه در دسترس نیست */ }
  }

  function decorate(body, day) {
    if (!root.App || !(day >= 1 && day <= 178)) return 0;
    const App = root.App;
    let trail = []; let count = 0; const payloads = [];
    const blocks = Array.from(body.querySelectorAll('h1,h2,h3,h4,p,li,td,th,blockquote'));
    for (const block of blocks) {
      const tag = block.tagName.toLowerCase();
      if (/^h[1-4]$/.test(tag)) {
        const lvl = +tag[1];
        trail = trail.slice(0, lvl - 1);
        trail[lvl - 1] = block.textContent.replace(/[☆★✎]/g, '').trim();
        continue;
      }
      if (isExcludedSection(trail)) continue;
      if (/\[(?:افزودهٔ آموزشی|پل آموزشی)[^\]]*\]/.test(block.textContent.slice(0,80))) continue;
      if (block.closest('table') && tag !== 'td' && tag !== 'th') continue;
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.parentNode.closest('a,code,pre,mark.hl,.tg,.hact,.ref-link,button')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const text = node.nodeValue;
        if (!/(ماده|مواد|رأی|نظریه|روز\s*[0-9۰-۹])/.test(text)) continue;
        const refs = findReferences(text, {
          sourceDay: day, paragraph: block.textContent,
          paragraphStart: Math.max(0, block.textContent.indexOf(text)),
          headingTrail: trail.slice(),
        }).filter(r => r.status === 'linked' || r.status === 'choices');
        if (!refs.length) continue;
        const frag = document.createDocumentFragment(); let last = 0;
        for (const ref of refs) {
          if (ref.start > last) frag.append(document.createTextNode(text.slice(last, ref.start)));
          const id = payloads.length;
          payloads.push({ ref, sourceParagraph: block.textContent });
          const probable = ref.reason === 'conservative-unverified-law';
          const span = App.h('span', {
            class: 'ref-link' + (probable ? ' ref-probable' : ''),
            role: 'button', tabindex: '0',
            dataset: { refId: String(id) },
            title: probable ? 'مقصد احتمالی است و قطعی نیست' : 'مشاهدهٔ ارجاع',
            'aria-label': (probable ? 'ارجاع با مقصد احتمالی: ' : 'ارجاع: ') + ref.text,
          }, ref.text);
          frag.append(span); count++;
          last = ref.end;
        }
        if (last < text.length) frag.append(document.createTextNode(text.slice(last)));
        node.replaceWith(frag);
      }
    }
    body._refPayloads = payloads;
    return count;
  }

  function findHeadingEl(body, heading) {
    const target = norm(heading || '');
    return Array.from(body.querySelectorAll('h1,h2,h3,h4'))
      .find(hd => norm(hd.textContent.replace(/[☆★✎]/g, '')) === target) || null;
  }
  function flash(el) {
    if (!el) return;
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2600);
  }
  function scrollToTarget(body, target, ref, revealAll, isHidden) {
    let el = findHeadingEl(body, target.heading);
    if (!el && target.anchor) {
      const needle = norm(stripMd(target.anchor)).slice(0, 24);
      el = Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
        .find(c => norm(c.textContent).includes(needle)) || null;
    }
    if (!el && ref && ref.kind === 'article') {
      const needle = norm('ماده ' + ref.article);
      el = Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
        .find(c => norm(c.textContent).includes(needle)) || null;
    }
    if (el && revealAll && isHidden && isHidden(el)) revealAll();
    if (el) { el.scrollIntoView({ block: 'start' }); flash(el); }
    return !!el;
  }

  function mountReturn(day, body, revealAll, isHidden) {
    const App = root.App; if (!App) return null;
    let stack = loadStack();
    // پشتهٔ کهنه یا بازگشت با Back به مبدأ، دکمهٔ شبح نمی‌سازد.
    while (stack.length) {
      const top = stack[stack.length - 1];
      const fresh = !top.ts || Date.now() - top.ts < 30 * 60 * 1000;
      if (fresh && (top.destDay == null || top.destDay === day)) break;
      if (top.day === day && top.destDay !== day) { stack.pop(); saveStack(stack); continue; }
      return null;
    }
    if (!stack.length) return null;
    const origin = stack[stack.length - 1];
    const btn = App.h('button', {
      class: 'ref-return', type: 'button',
      onclick: () => {
        const s = loadStack(); const entry = s.pop(); saveStack(s);
        if (!entry) { btn.remove(); return; }
        if (entry.day === day) {
          btn.remove();
          window.scrollTo(0, entry.y || 0);
          const el = entry.refId != null
            ? body.querySelector('.ref-link[data-ref-id="' + entry.refId + '"]') : null;
          flash(el || Array.from(body.querySelectorAll('p,li,td,th,blockquote'))
            .find(c => norm(c.textContent).includes(norm(entry.block || '').slice(0, 24))));
          if (s.length) {
            const again = mountReturn(day, body, revealAll, isHidden);
            if (again) document.body.append(again);
          }
        } else {
          try { sessionStorage.setItem(pendingKey, JSON.stringify(entry)); } catch (e) { /* ignore */ }
          try { location.replace('#/day/' + entry.day + '?refreturn=1'); } catch (e) { location.hash = '#/day/' + entry.day + '?refreturn=1'; }
        }
      },
    }, 'بازگشت به مطلب اصلی' + (origin.day !== day ? ' · روز ' + App.fa(origin.day) : ''));
    return btn;
  }

  function openSheet(payload, originEl, day, body, revealAll, isHidden) {
    const App = root.App; const { h, fa } = App;
    const ref = payload.ref;
    const origin = {
      day, destDay: null, ts: Date.now(), y: Math.round(window.scrollY),
      refId: originEl && originEl.dataset ? originEl.dataset.refId : null,
      refText: ref.text, block: (payload.sourceParagraph || '').slice(0, 160),
    };
    const tags = confidenceTags(payload.sourceParagraph);
    const content = h('div', { class: 'ref-sheet' });
    App.sheet(ref.text, content);

    function renderTarget(target) {
      content.innerHTML = '';
      const precedent = root.PrecedentText
        ? root.PrecedentText.lookup(ref) : null;
      const meta = [];
      if (ref.kind === 'article') meta.push((target.law ? lawLabel(target.law) : lawLabel(ref.law)) + ' · مادهٔ ' + fa(ref.article) + (ref.to ? ' تا ' + fa(ref.to) : ''));
      if (ref.kind === 'precedent') meta.push('رأی وحدت رویهٔ ' + fa(ref.number));
      /* کلید رخداد ممکن است تاریخ صدور یا شمارهٔ وارونه باشد؛ شمارهٔ واقعی رکورد نمایش داده می‌شود. */
      if (ref.kind === 'advisory') meta.push('نظریهٔ مشورتی ' +
        fa(precedent && precedent.state === 'found' ? precedent.record.number : ref.number));
      if (ref.kind === 'day') meta.push('روز ' + fa(ref.day));
      content.append(
        h('p', { class: 'ref-meta' }, meta.join(' · ')),
        h('p', { class: 'ref-dest' }, 'روز ' + fa(target.day) + ' · ' + (target.heading || target.title || '')),
      );
      const registry = root.__EK_REF_REGISTRY || {}; const reg = (registry.docs || {})[ref.documentId];
      if (reg && (reg.d.length > 1 || (reg.t && reg.t.length))) {
        const days = reg.d.filter(d => d !== day);
        let line = 'کجاها آمده: ';
        if (days.length) line += 'در متن روزهای ' + days.slice(0, 12).map(fa).join('، ') + (days.length > 12 ? ' و ' + fa(days.length - 12) + ' روز دیگر' : '');
        if (reg.t && reg.t.length) line += (days.length ? '؛ ' : '') + 'در تست‌های روزهای ' + reg.t.slice(0, 12).map(fa).join('، ') + (reg.t.length > 12 ? ' و بیشتر' : '');
        content.append(h('p', { class: 'ref-meta' }, line));
      }
      const statute = root.StatuteText
        ? root.StatuteText.lookup(Object.assign({}, ref, { target })) : null;
      const temporal = (registry.temporal || {})[String(ref.documentId || '').split(':')[0]];
      if (!(statute && statute.state === 'found') && !(precedent && precedent.state === 'found')) {
        content.append(h('p', { class: 'ref-meta' }, temporal
          ? 'نسخهٔ زمانی: تصویب ' + temporal.enacted + ' (از سرتیتر متن فعلی)؛ اصلاح/لازم‌الاجرا/تنقیح: نامعلوم [حل‌نشده]'
          : 'نسخهٔ زمانی این مستند در نمونه تنقیح نشده است [حل‌نشده]؛ متن تاریخی و جاری جدا نگه داشته می‌شوند.'));
      }
      if (statute && statute.state !== 'excluded') {
        if (statute.state === 'not-added') {
          content.append(h('p', { class: 'ref-warn' },
            (statute.probable ? 'مقصد احتمالی است و قطعی نیست؛ ' : '') + 'متن قانون هنوز افزوده نشده است.'));
        } else {
          const box = h('div', { class: 'ref-statute' });
          box.append(h('p', { class: 'ref-statute-head' }, 'متن قانون · ' + statute.meta.label));
          if (statute.probable) {
            box.append(h('p', { class: 'ref-warn' },
              'مقصد احتمالی است و قطعی نیست؛ متن ماده قطعی است، نسبت دادنش به این ارجاع احتمالی است.'));
          }
          box.append(h('p', { class: 'ref-meta' },
            statute.meta.versionLabel + ' · نسخهٔ داده ' + statute.meta.dataVersion + ' · منبع: ' + statute.meta.sources.map(x => x.name).join('؛ مقابله با ')));
          if (ref.tab != null || ref.band != null) {
            box.append(h('p', { class: 'ref-meta' }, 'ارجاع به ' +
              (ref.tab != null ? 'تبصرهٔ ' + fa(ref.tab) : 'بند ' + fa(ref.band)) +
              ' این ماده است؛ متن کامل ماده آمده است.'));
          }
          for (const a of statute.articles) {
            box.append(h('p', { class: 'ref-statute-art' }, 'مادهٔ ' + fa(a.article)));
            for (const seg of a.segments) {
              box.append(h('p', { class: seg.highlighted ? 'ref-statute-hit' : null }, seg.text));
            }
            if (a.adjustment) box.append(h('p', { class: 'ref-warn' }, a.adjustment));
          }
          if (statute.missing.length) {
            box.append(h('p', { class: 'ref-warn' },
              'متن مادهٔ ' + statute.missing.map(fa).join('، ') + ' هنوز افزوده نشده است.'));
          }
          content.append(box);
        }
      }
      if (precedent && precedent.state !== 'excluded') {
        if (precedent.state === 'not-added') {
          content.append(h('p', { class: 'ref-warn' },
            (ref.kind === 'precedent' ? 'متن رأی وحدت رویه' : 'متن نظریهٔ مشورتی') + ' هنوز افزوده نشده است.'));
        } else {
          const r = precedent.record;
          const box = h('div', { class: 'ref-statute' });
          box.append(h('p', { class: 'ref-statute-head' },
            (ref.kind === 'precedent' ? 'متن رأی وحدت رویهٔ ' : 'متن نظریهٔ مشورتی ') + fa(r.number) + ' · ' + r.subject));
          box.append(h('p', { class: 'ref-meta' },
            r.issuer + ' · تاریخ صدور: ' + r.date + ' · نسخهٔ داده ' + precedent.meta.dataVersion +
            ' · منبع: ' + r.sources.map(x => x.name).join('؛ مقابله با ')));
          const validityLabel = { current: 'جاری', repealed: 'منسوخ/بی‌اثر', unknown: 'نامعلوم [حل‌نشده]' }[r.validity.status];
          box.append(h('p', { class: r.validity.status === 'current' ? 'ref-meta' : 'ref-warn' },
            'وضعیت اعتبار: ' + validityLabel + ' — ' + r.validity.note));
          if (ref.kind === 'precedent') {
            if (r.sections.caseReport) {
              box.append(h('p', { class: 'ref-statute-art' }, 'گزارش پرونده'));
              for (const line of r.sections.caseReport.split(/\n/)) if (line.trim()) box.append(h('p', null, line.trim()));
            }
            if (r.sections.prosecutorOpinion) {
              box.append(h('p', { class: 'ref-statute-art' }, 'نظریهٔ دادستان کل کشور'));
              for (const line of r.sections.prosecutorOpinion.split(/\n/)) if (line.trim()) box.append(h('p', null, line.trim()));
            }
            box.append(h('p', { class: 'ref-statute-art' }, 'رأی هیأت عمومی'));
            for (const line of r.sections.ruling.split(/\n/)) if (line.trim()) box.append(h('p', null, line.trim()));
          } else {
            box.append(h('p', { class: 'ref-statute-art' }, 'پرسش'));
            for (const line of r.question.split(/\n/)) if (line.trim()) box.append(h('p', null, line.trim()));
            box.append(h('p', { class: 'ref-statute-art' }, 'پاسخ'));
            for (const line of r.answer.split(/\n/)) if (line.trim()) box.append(h('p', null, line.trim()));
          }
          if (r.auditNote) box.append(h('p', { class: 'ref-warn' }, r.auditNote));
          content.append(box);
        }
      }
      if (tags.length) {
        content.append(h('p', { class: 'ref-warn' },
          'در متن مبدأ این ارجاع برچسب ' + tags.join(' ') + ' آمده است؛ نسبت یا نتیجهٔ آن قطعی جلوه داده نمی‌شود.'));
      }
      const ex = h('div', { class: 'ref-excerpt' }, 'در حال آوردن گزیدهٔ مبحث…');
      content.append(ex);
      App.getMd(target.day).then(md => {
        const text = excerptFor(md, target, ref);
        ex.innerHTML = '';
        ex.append(h('p', null, text));
        const exTags = confidenceTags(text).filter(t => !tags.includes(t));
        if (exTags.length) ex.append(h('p', { class: 'ref-warn' }, 'برچسب اطمینان در گزیده: ' + exTags.join(' ')));
      }).catch(() => { ex.textContent = 'گزیدهٔ مبحث بارگذاری نشد.'; });
      content.append(h('div', { class: 'row' },
        ref.status === 'choices' ? h('button', { class: 'btn', type: 'button', onclick: () => renderChoices() }, 'بازگشت به فهرست مقصدها') : null,
        h('button', {
          class: 'btn pri', type: 'button',
          onclick: () => {
            const s = loadStack(); s.push(Object.assign({}, origin, { destDay: target.day, ts: Date.now() })); saveStack(s);
            // رفتن به روز دیگر ناوبری روبه‌جلوست؛ بستن برگه نباید history.back()
            // بزند، وگرنه برگشتِ در صف، تغییر hash مقصد را خنثی می‌کند.
            if (target.day !== day) App._overlayRouteClear = true;
            App.closeSheet();
            if (target.day === day) {
              scrollToTarget(body, target, ref, revealAll, isHidden);
              document.querySelectorAll('.ref-return').forEach(b => b.remove());
              const btn = mountReturn(day, body, revealAll, isHidden);
              if (btn) document.body.append(btn);
            } else {
              location.hash = '#/day/' + target.day + '?ref=1&refjump=' +
                encodeURIComponent(target.heading || '') + '&refanchor=' + encodeURIComponent(target.anchor || '');
            }
          },
        }, 'رفتن به مبحث کامل'),
        h('button', { class: 'btn', type: 'button', onclick: () => App.closeSheet() }, 'بستن'),
      ));
    }

    function renderChoices() {
      content.innerHTML = '';
      content.append(h('p', { class: 'ref-warn' },
        ref.reason === 'conservative-unverified-law'
          ? 'قانون این ارجاع در متن صریح نیامده است؛ مقصد احتمالی است و قطعی نیست:'
          : 'برای این ارجاع چند مقصد محتمل است؛ مقصد قطعی ساخته نشده است. یکی را انتخاب کنید:'));
      ref.choices.forEach(t => {
        content.append(h('button', {
          class: 'btn ref-choice', type: 'button', onclick: () => renderTarget(t),
        }, 'روز ' + fa(t.day) + ' · ' + (t.heading || '') + (t.law ? ' · ' + lawLabel(t.law) : '')));
      });
      content.append(h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => App.closeSheet() }, 'بستن')));
    }
    if (ref.status === 'choices') {
      renderChoices();
    } else {
      renderTarget(ref.target);
    }
  }

  /* اتصال به نمای روز: reader این را صدا می‌زند. */
  function prepare(day, q, body, revealAll, isHidden) {
    const App = root.App; if (!App) return null;
    const linked = decorate(body, day);
    body.addEventListener('click', ev => {
      const span = ev.target.closest && ev.target.closest('.ref-link');
      if (!span || !body.contains(span)) return;
      const payload = (body._refPayloads || [])[+span.dataset.refId];
      if (payload) { ev.preventDefault(); openSheet(payload, span, day, body, revealAll, isHidden); }
    });
    body.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const span = ev.target.closest && ev.target.closest('.ref-link');
      if (!span) return;
      const payload = (body._refPayloads || [])[+span.dataset.refId];
      if (payload) { ev.preventDefault(); openSheet(payload, span, day, body, revealAll, isHidden); }
    });
    document.querySelectorAll('.ref-return').forEach(b => b.remove());
    const returnBtn = mountReturn(day, body, revealAll, isHidden);
    if (returnBtn) document.body.append(returnBtn);

    const isRefNav = !!(q && (q.get('ref') || q.get('refreturn')));
    return {
      linked, isRefNav,
      restore() {
        if (q && q.get('refreturn')) {
          let entry = null;
          try { entry = JSON.parse(sessionStorage.getItem(pendingKey) || 'null'); sessionStorage.removeItem(pendingKey); } catch (e) { /* ignore */ }
          if (entry && entry.day === day) {
            window.scrollTo(0, entry.y || 0);
            const el = entry.refId != null
              ? body.querySelector('.ref-link[data-ref-id="' + entry.refId + '"]') : null;
            flash(el);
            return true;
          }
        }
        if (q && q.get('refjump')) {
          return scrollToTarget(body, { heading: q.get('refjump'), anchor: q.get('refanchor') || '' }, null, revealAll, isHidden);
        }
        return false;
      },
      cleanup() { document.querySelectorAll('.ref-return').forEach(b => b.remove()); },
    };
  }

  root.ReferenceLinks = { PILOT_DAYS, decorate, prepare, loadStack, saveStack };
})(typeof self !== 'undefined' ? self : globalThis);
