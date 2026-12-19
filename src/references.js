/* references.js — ارجاع‌های قابل‌لمس در متن آموزشی.
   بخش خالص (تشخیص/حل ارجاع) در Node هم تست می‌شود؛ بخش DOM فقط در مرورگر اجرا می‌شود.
   نمونهٔ فعلی فقط در روزهای PILOT_DAYS لینک نشان می‌دهد، ولی نمایه هر ۱۷۸ روز را پوشش می‌دهد. */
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
    { id: 'eslahi-tejarat', slug: 'commercial-code-amendment-bill-1347', label: 'لایحهٔ اصلاحی قانون تجارت ۱۳۴۷', aliases: ['لایحهٔ اصلاحی قانون تجارت', 'لایحه اصلاحی قانون تجارت', 'لایحهٔ اصلاحی ۱۳۴۷', 'لایحه اصلاحی ۱۳۴۷', 'لایحهٔ ۱۳۴۷', 'لایحه ۱۳۴۷', 'لایحه‌ی ۱۳۴۷', 'لایحهٔ قانونی ۱۳۴۷', 'لایحه‌ی قانونی اصلاح قسمتی از قانون تجارت', 'لایحه قانونی اصلاح قسمتی از قانون تجارت', 'اصلاح قسمتی از قانون تجارت'] },
    { id: 'tejarat-electronic', slug: 'e-commerce-law', label: 'قانون تجارت الکترونیکی', aliases: ['قانون تجارت الکترونیکی', 'تجارت الکترونیکی'] },
    { id: 'maliat', slug: 'direct-taxes-law', label: 'قانون مالیات‌های مستقیم', aliases: ['قانون مالیات‌های مستقیم', 'مالیات‌های مستقیم'] },
    { id: 'poolshooyi', slug: 'anti-money-laundering-law', label: 'قانون مبارزه با پولشویی', aliases: ['قانون مبارزه با پولشویی', 'مبارزه با پولشویی', 'قانون پولشویی', 'قانون ۱۳۸۶', 'قانون مبارزه با پول‌شویی'] },
    { id: 'davari', slug: 'international-commercial-arbitration-law', label: 'قانون داوری تجاری بین‌المللی', aliases: ['قانون داوری تجاری بین‌المللی', 'داوری تجاری بین‌المللی', 'قانون داوری'] },
    { id: 'masraf', slug: 'consumer-protection-law', label: 'قانون حمایت از حقوق مصرف‌کنندگان', aliases: ['قانون حمایت از حقوق مصرف‌کنندگان', 'حمایت از مصرف‌کنندگان'] },
    { id: 'bazar', slug: 'securities-market-law', label: 'قانون بازار اوراق بهادار', aliases: ['قانون بازار اوراق بهادار', 'بازار اوراق بهادار', 'قانون بازار'] },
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
        if (ai >= 0 && ai <= 14 && /^[\s،:()\-–—]*(?:در|طبق)?[\s،:()\-–—]*$/.test(after.slice(0, ai))) consider(law.id, ai, a.length);
        const bi = before.lastIndexOf(a);
        if (bi >= 0) {
          const gap = before.slice(bi + a.length);
          const clauseBeforeAlias = before.slice(Math.max(before.lastIndexOf('؛', bi), before.lastIndexOf('.', bi), before.lastIndexOf('|', bi)) + 1, bi);
          if (!/(?:ماده|مواد)\s*[0-9]/.test(clauseBeforeAlias) && gap.length <= 24 && /^[\s،,:؛\-–—()]*(?:[0-9]{4}\s*)?(?:در|طبق|به موجب)?[\s،,:؛\-–—()]*$/.test(gap)) consider(law.id, gap.length + 2, a.length);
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
  const LAW_MAX_ARTICLE = { family: 58, shora: 41, hesbi: 378, sabt: 164, dafatir: 80, afraz: 20, 'taeen-taklif': 20, 'elzam-sabt': 15, hadnegar: 20, 'bar-keyfiyat': 10, 'bar-vokala': 58, 'bar-esteghlal': 26, 'bar-ayinname': 164, 'bar-sandoogh': 30, bazar: 60, tasfiye: 58, 'sodoor-chek': 30, davari: 36, 'tejarat-electronic': 81, masraf: 22, atfal: 51, ghachagh: 72, mokhadder: 46, ekhlal: 10, 'malekiyat-sanati': 150, 'civil-liability': 16, 'rent-1376': 13, 'rent-1356': 32, tashil: 10, isar: 70, kahesh: 15, tashdid: 10, 'enteghal-mal-gheyr': 10, 'elzam-ayinname-3': 32, 'elzam-ayinname-10': 45, 'elzam-ayinname-tab3': 55, 'elzam-ayinname-tab10': 20, 'elzam-ayinname-tab8': 20, mahkumiyat: 30, ejra: 250, cpp: 700, acp: 600, civil: 1335, comm: 600, 'eslahi-tejarat': 300, 'sabt-ayinname': 220, 'ejra-ayinname': 220, 'sabt-ahval-ayinname': 40, 'takhallofat-edari': 27, dalalan: 20, 'afraz-ayinname': 20, 'dafatir-ayinname': 80, maliyat: 300, 'zabitan-ayinname': 40, 'barname-sheshom': 120, 'barname-haftom': 120, 'miyanjigari-ayinname': 40, 'samandehi-maskan': 20, 'modiriyat-khadamat': 130, 'sabt-ahval': 60, 'tanzim-mali': 120, 'elhagh-samandehi': 30, 'osul-mohakemat': 300, 'elzam-ayinname-tarfe': 40, 'zamin-shahri': 20, 'zendan': 30, 'bimeh-ejbari': 40, 'niroohaye-mosallah': 150, 'samane-ayinname': 60, 'sabt-sherkat': 20, 'dafatir-ayinname': 100, 'afraz-ayinname': 30, pishforosh: 30, rayane: 756, tazirat: 756, pen: 728, riba: 10, 'former-family': 30, 'ejra-vahad-tolidi': 30, 'sabt-ahval-ayinname': 40, owghaf: 30, family: 58 };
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

  const EXCLUDED = /تست‌های تألیفی|تمرین تستی|تست‌ها|سؤال‌های واقعی|سوال‌های واقعی|سؤالات واقعی|سوالات واقعی|سؤال واقعی|پاسخنامه|کلید تست|فلش‌کارت|تمرین شفاهی|خودآزمایی|آزمون \d+ سؤالی|آزمون جامع|ایستگاه شفاهی/;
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
          if (rangeTo > val && rangeTo - val <= 60) { for (let x = val + 1; x <= rangeTo; x++) { list.push(x); listMokarrar.push(false); } }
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
    if (explicitLaw) s += 15;
    if (/مرور/.test(t.heading || '') && ctx.sourceDay !== t.day) s -= 45;
    if ((t.priority || 50) <= 40 && ctx.sourceDay !== t.day) s -= 25;
    if (/جدول ماده‌ها و نکات کلیدی/.test(t.heading || '') && ctx.sourceDay !== t.day) s -= 35;
    if ((t.priority || 50) <= 40) s -= 18;
    if (/^(?:[0-9۰-۹]+[-.]\s*)?(?:رأی|نظریه)/.test(t.heading || '') && ref && ref.kind === 'article') s -= 45;
    if (/جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|نقشه راه|آرایی که به روزهای بعد/.test(t.heading || '')) s -= 45;
    if (/جدول پوشش|پوشش روز|پوشش برنامه|فهرست منابع|منابع روز|جدول مرور|مرور سریع/.test(t.heading || '')) s -= 55;
    if (ref && (ref.kind === 'advisory' || ref.kind === 'precedent') && /نظری[هات]|رویه|رأی وحدت|وحدت رویه/.test(t.heading || '')) s += 45;
    if (ref && (ref.kind === 'advisory' || ref.kind === 'precedent') && t.day === ctx.sourceDay) s += 35;
    if (ref && ref.kind === 'article' && /مکرر/.test(ref.text || '')) s += /مکرر/.test(t.heading || '') ? 70 : -35;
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
    if (ref && ref.kind === 'article' && !/مکرر/.test(ref.text || '') && /مکرر/.test(t.heading || '')) s -= 55;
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
      const k = t.day + '|' + norm(t.heading || '');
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
      if (ref.kind === 'precedent' || ref.kind === 'advisory') return true;
      if (/جدول ماده‌ها/.test(t.heading || '') && (t.priority || 0) >= 85) return true;
      return !/نکات مقایسه‌ای|رویه و منبع|رویه، منبع/.test(t.heading || '') && !(/جدول ماده‌ها/.test(t.heading || '') && t.day !== ctx.sourceDay);
    });
    if (nonGeneric.length) scored = nonGeneric;
    else if (scored.length && ref.kind === 'article') return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
    // ارجاع کلی به مادهٔ چندبندی: زیربخش‌های بندمحور همه باید بیایند، نه فقط نخستین.
    if (ref.kind === 'article' && ref.band == null && !ref.bandLabel && ref.tab == null && ref.list && ref.list.length === 1 && !ref.to) {
      const sub = scored.filter(t => new RegExp('^(?:ماده ' + ref.article + ' [الف-ی](?: |—|-)|ماده ' + ref.article + '[، ]+بند|بندهای? \d+ تا \d+|بند \d+ ماده ' + ref.article + ')').test(norm(t.heading || '').replace(/^(?:\d+(?:-\d+)?[-.]\s*){0,2}/, '')));
      const parent = scored.filter(t => !sub.includes(t) && (t.to - t.from) >= 0 && /ماده/.test(t.heading || '') && !/بند/.test(norm(t.heading || '')));
      if (sub.length >= 2 && !parent.some(t => t.from === ref.article && t.to === ref.article)) {
        return Object.assign(ref, { status: 'choices', choices: sub.map(stripScore), reason: 'multiple-targets' });
      }
    }
    // سرتیتر مادر کنار سرتیتر دقیقِ همان روز انتخاب بی‌جهت نمی‌سازد.
    if (ref.kind === 'article' && ref.list && ref.list.length === 1 && !ref.to) {
      const narrow = scored.filter(t => t.from === ref.article && t.to === ref.article && t.priority >= 85);
      if (narrow.length) scored = scored.filter(t => t === narrow[0] || !(narrow.some(n => n.day === t.day && n.from >= t.from && n.to <= t.to) && !(t.from === ref.article && t.to === ref.article && t.priority >= 85)));
    }
    if (scored.some(t => (t.priority || 0) >= 80)) scored = scored.filter(t => (t.priority || 0) > 40);
    if (ref.kind === 'article') {
      const exactStrong = scored.filter(t => (t.priority || 0) >= 85 && (t.to - t.from) <= (ref.to ? ref.to - ref.article + 4 : 12));
      if (exactStrong.length) scored = scored.filter(t => !((t.to - t.from) >= 20 && t.from <= ref.article && !exactStrong.includes(t)));
    }
    if ((ref.kind === 'precedent' || ref.kind === 'advisory') && scored.some(t => (t.priority || 0) >= 90)) {
      scored = scored.filter(t => (t.priority || 0) >= 90 || t.day === ctx.sourceDay);
    } else if ((ref.kind === 'precedent' || ref.kind === 'advisory') && scored.some(t => (t.priority || 0) >= 80)) {
      scored = scored.filter(t => (t.priority || 0) > 45);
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
    if (ref.kind === 'precedent') return 'unification-precedent:' + ref.number;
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
      const d = index.days[ref.day] || index.days[String(ref.day)];
      if (!d) return Object.assign(ref, { status: 'unresolved', reason: 'no-target' });
      return Object.assign(ref, { status: 'linked', target: { day: ref.day, heading: d.heading, title: d.title, law: null, anchor: d.heading } });
    }
    if (ref.kind === 'precedent' || ref.kind === 'advisory') {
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
    const formerNear = /(?:قانون|مادهٔ?)\s*(?:قدیم|سابق|پیشین)|آ\.د\.م\.\s*قدیم|آ\.د\.ک\.?\s*سابق/.test(nearText)
      || (ctx.headingTrail || []).some(h => new RegExp('ماده\\s*' + ref.article + '\\s+قانون سابق').test(norm(h)));
    if (!law && formerNear) {
      ref.law = ['pen', 'cpp'].includes(courseOfDay(ctx.sourceDay)) ? 'former-cpp' : null;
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
    const lineStart = paragraph.lastIndexOf('\n', Math.max(0, pStart - 1)) + 1;
    const lineEndIdx = paragraph.indexOf('\n', pEnd); const refLine = paragraph.slice(lineStart, lineEndIdx >= 0 ? lineEndIdx : paragraph.length);
    const prevLine = paragraph.slice(paragraph.lastIndexOf('\n', Math.max(0, lineStart - 2)) + 1, Math.max(0, lineStart - 1));
    const repealedContext = /منسوخ|نسخ/.test(refLine.slice(Math.max(0, pStart - lineStart - 60), pEnd - lineStart + 60))
      || (/منسوخ اعلام|فهرست پیوست/.test(prevLine + ' ' + paragraph.slice(Math.max(0, lineStart - 220), lineStart)) && /^\s*-\s*از\s+(?:قانون|لایحه)/.test(refLine));
    if (repealedContext && ref.list && (ref.list.length >= 2 || ref.band != null) && courseOfDay(ctx.sourceDay) === 'comm') {
      ref.law = law || 'comm'; ref.explicitLaw = true; ref.lawSource = 'repealed-list';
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
      const weakLaw = !law || ['day-default', 'section-heading', 'section-heading-law', 'same-day-teaching-section'].includes(lawSource);
      const paraHead = (ctx.headingTrail || []).join(' ');
      if (weakLaw && ref.article === 10 && /سرقفلی/.test(paragraph) && /قانون ۱۳۷۶|تبصره‌های ماده ۶/.test(paragraph)) { law = 'rent-1376'; explicitLaw = true; lawSource = 'context-rent-1376-10'; }
      else if (weakLaw && ref.article === 104 && /تبصره/.test(ref.text) && /حبس|قابل‌گذشت|قابل گذشت/.test(paragraph)) { law = 'pen'; explicitLaw = true; lawSource = 'context-pen-104-note'; }
      else if (weakLaw && ref.article === 14 && /توقف پرداخت|سوء اثر|سوءاثر/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-stop-payment'; }
      else if (weakLaw && ref.article <= 30 && /چک/.test(paragraph) && /قرار موقوفی|اجراییه|تعقیب کیفری/.test(paragraph)) { law = 'sodoor-chek'; explicitLaw = true; lawSource = 'context-cheque-procedure'; }
      else if (weakLaw && ref.article === 522 && /خسارت|اعسار|توانایی پرداخت/.test(paragraph)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-522'; }
      else if (weakLaw && ref.article === 143 && /تقصیر|مدیر|ورشکستگی/.test(paragraph + ' ' + paraHead) && courseOfDay(ctx.sourceDay) === 'comm') { law = 'eslahi-tejarat'; explicitLaw = true; lawSource = 'context-eslahi-143'; }
      else if (weakLaw && ref.article === 58 && /اداره تصفیه|قانون ۱۳۱۸/.test(paragraph)) { law = 'tasfiye'; explicitLaw = true; lawSource = 'context-tasfiye-58'; }
      else if (weakLaw && ref.article === 29 && /نحله|اجرت‌المثل|اجرت المثل/.test(paragraph)) { law = 'family'; explicitLaw = true; lawSource = 'context-family-29'; }
      else if (weakLaw && ref.article === 4 && /قانون افراز/.test(paragraph.slice(0, pStart))) { law = 'afraz'; explicitLaw = true; lawSource = 'context-afraz-antecedent'; }
      else if (weakLaw && ref.article >= 217 && ref.article <= 228 && /ادعای جعل|انکار و تردید/.test(paragraph)) { law = 'acp'; explicitLaw = true; lawSource = 'context-acp-forgery'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article === 54 && /کارآموزی|دورهٔ کامل|جدول مقایسه/.test(paragraph + ' ' + paraHead)) { law = 'bar-ayinname'; explicitLaw = true; lawSource = 'context-ayinname-54-table'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && /نه\s*$/.test(paragraph.slice(Math.max(0, pStart - 6), pStart)) && /لایحه/.test(paragraph.slice(Math.max(0, pStart - 80), pStart))) { law = 'bar-esteghlal'; explicitLaw = true; lawSource = 'context-negated-layehe'; }
      else if (weakLaw && courseOfDay(ctx.sourceDay) === 'bar' && ref.article <= 30 && /صندوق/.test(paragraph) && !/صندوق رأی|صندوق رای|هیأت عمومی|هیئت عمومی|انتخابات/.test(paragraph)) { law = 'bar-sandoogh'; explicitLaw = true; lawSource = 'context-sandoogh'; }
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
      else if (weakLaw && ref.article === 36 && /اداره تصفیه|تصفیه امور ورشکستگی/.test(paragraph + ' ' + paraHead)) { law = 'tasfiye'; explicitLaw = true; lawSource = 'context-tasfiye-36'; }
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
      if (/^\s*قانون(?![\u0600-\u06FF])/.test(afterRef) && /الزام|سامانهٔ ساماندهی|اسناد غیررسمی/.test(paragraph) && ref.article <= 15 && lawSource !== 'explicit-near') { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent-law'; }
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
      if (lawSource !== 'explicit-near' && ref.article <= 15 && /قانون الزام|الزام به ثبت|سامانهٔ ساماندهی/.test(paragraph) && /قانون/.test(around) && !(ctx.sourceDay === 161 && /اظهارنامه/.test(paragraph))) { law = 'elzam-sabt'; explicitLaw = true; lawSource = 'context-elzam-parent'; }
      if (lawSource !== 'explicit-near' && ctx.sourceDay === 66 && /قانون ۱۳۸۴|بازار اوراق/.test(around)) { law = 'bazar'; explicitLaw = true; lawSource = 'context-securities-1384'; }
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
    if (law && !lawPlausible(law, ref.article)) { law = null; explicitLaw = false; lawSource = null; }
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
        law = headingIntervals[0].law; explicitLaw = true; lawSource = 'same-day-teaching-section';
      }
      const exactHeading = same.filter(t => norm(t.heading || '') === norm(nearest || ''));
      const pool = exactHeading.length ? exactHeading : same;
      const laws0 = new Set(pool.map(t => t.law));
      if (!law && pool.length && laws0.size === 1 && (ctx.headingTrail || []).length) { law = pool[0].law; explicitLaw = true; lawSource = 'same-day-teaching-section'; }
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
      else if (/^\s*قانون حمایت خانواده/.test(after2)) { law = 'family'; explicitLaw = true; lawSource = 'explicit-near'; }
      else if (/مواد مخدر/.test(around2) && ref.article <= 46 && ctx.sourceDay >= 108) { law = 'mokhadder'; explicitLaw = true; lawSource = 'explicit-narcotics'; }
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
    if (law === 'comm' && ctx.sourceDay >= 65 && ctx.sourceDay <= 81 && /مدیران|سرمایه|شرکت سهامی|مسئولیت مدیران/.test((ctx.headingTrail || []).join(' ') + ' ' + paragraph.slice(Math.max(0, pStart - 80), pEnd + 80)) && ref.article <= 300) {
      law = 'eslahi-tejarat'; lawSource = 'context-eslahi-section';
    }
    if (ctx.sourceDay === 66 && ref.list && ref.list.length > 1 && /قانون ۱۳۱۱|ردیف قانون تجارت|منسوخ/.test(paragraph) && law === 'eslahi-tejarat') {
      ref.law = 'comm'; ref.explicitLaw = true; ref.lawSource = 'repealed-comm-1311-list';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
    }
    if (ref.article >= 756 && (ref.to || ref.article) >= 756 && /الحاقی|تعزیرات|ملغی|منسوخ/.test(paragraph) && ['cpp', 'pen'].includes(courseOfDay(ctx.sourceDay))) {
      ref.law = 'tazirat'; ref.explicitLaw = true; ref.lawSource = 'repealed-range-756';
      return Object.assign(ref, { status: 'unresolved', reason: 'repealed-list' });
    }
    ref.law = law; ref.explicitLaw = explicitLaw; ref.lawSource = lawSource;
    {
      const repealedSets = {
        civil: [706, 1306, 1307, 1308, 1310, 1311], acp: [326, 411, 412],
        masraf: [14, 15, 17], cpp: [569],
        comm: [21, 40, 43, 46, 47, 48, 49, 52, 53, 54, 55, 56, 76, 77, 78, 79, 80, 81, 82, 83, 88],
        'eslahi-tejarat': [51, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71],
      };
      const artsR = ref.to ? Array.from({ length: ref.to - ref.article + 1 }, (_, i) => ref.article + i) : (ref.list || [ref.article]);
      const setR = repealedSets[law];
      const nearAfter = paragraph.slice(pEnd, pEnd + 55);
      const nearBefore = paragraph.slice(Math.max(0, pStart - 55), pStart);
      const afterSeg = nearAfter.split(/(?:ماده|مواد)\s*[0-9۰-۹]|؛|\./)[0];
      const repealedWord = (afterSeg.length <= 38 && /^\s*(?:(?:قانون|لایحه|آیین‌نامه)[^؛.]{0,24}?)?(?:منسوخ|حذف شده|حذف‌شده|ملغی|برداشته شده)(?:\s+(?:است|شده|اعلام|اند|‌اند)|[.|\n]|$)/.test(afterSeg))
        || /(?:منسوخ|حذف شده|حذف‌شده|ملغی)\s*(?:است|:|،)?\s*$/.test(nearBefore);
      const negated = /(?:نیست|نیستند|باقی است|باقی‌اند|در فهرست نسخ نیست)/.test(nearAfter + nearBefore);
      if (law === 'former-tashkil') return Object.assign(ref, { status: 'unresolved', reason: 'former-law' });
      if (!negated && repealedWord && law !== 'kahesh') {
        return Object.assign(ref, { status: 'unresolved', reason: artsR.length > 1 ? 'repealed-list' : 'repealed-article' });
      }
      if (setR && artsR.length && artsR.every(a => setR.includes(a)) && /(?:منسوخ|نسخ|حذف|ملغی|سابق|قدیم|فهرست)/.test(paragraph + ' ' + (ctx.headingTrail || []).join(' ')) && !negated) {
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
          const k = t.day + '|' + norm(t.heading || '');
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
        const memberRef = Object.assign({}, ref, { article: a, list: [a], text: 'ماده ' + a + ((ref.listMokarrar || [])[i] ? ' مکرر' : '') });
        let memberCands = intervalsForLaw(index, law).filter(t => t.from <= a && t.to >= a);
        let memberLaw = law;
        if (law === 'pen' && a >= 498) memberLaw = 'tazirat';
        if (ctx.sourceDay === 108 && a <= 72 && /قاچاق/.test(paragraph)) memberLaw = 'ghachagh';
        if (law === 'comm' && a === 143 && /تقصیر|مدیر|ورشکستگی/.test(paragraph)) memberLaw = 'eslahi-tejarat';
        if (law === 'sodoor-chek' && a >= 300) memberLaw = 'comm';
        if (law === 'pen' && a === 21) memberLaw = 'pen';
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
          const dup = picked.find(t => t.day === best.day && norm(t.heading || '') === norm(best.heading || ''));
          if (dup) { dup.members = (dup.members || [dup.member]).concat(a); }
          else picked.push(Object.assign({}, best, { member: a, members: [a] }));
        }
      });
      ref.memberLaws = memberLaws;
      if (missing.length && !picked.length) return Object.assign(ref, { status: 'unresolved', reason: 'no-target', missingArticles: missing });
      if (missing.length) return Object.assign(ref, { status: 'choices', choices: picked.slice(0, 60).map(stripScore), reason: 'list-member-no-target', missingArticles: missing });
      if (picked.length === 1) return Object.assign(ref, { status: 'linked', target: stripScore(picked[0]) });
      if (picked.length > 60) return Object.assign(ref, { status: 'unresolved', reason: 'range-too-wide' });
      return Object.assign(ref, { status: 'choices', choices: picked.slice(0, 60).map(stripScore), reason: 'list-spans-sections' });
    }
    if (ref.to && cands.length && cands.every(t => (t.priority || 0) <= 40)) {
      const overlappingStrong = intervalsForLaw(index, law).filter(t => t.from <= ref.to && t.to >= ref.article && (t.priority || 0) >= 80);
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
            if (best && !picked.some(t => t.day === best.day && norm(t.heading || '') === norm(best.heading || ''))) picked.push(best);
          }
          if (picked.length === 1) return Object.assign(ref, { status: 'linked', target: stripScore(picked[0]) });
          if (picked.length > 60) return Object.assign(ref, { status: 'unresolved', reason: 'range-too-wide' });
          if (picked.length) return Object.assign(ref, { status: 'choices', choices: picked.slice(0, 60).map(stripScore), reason: 'range-spans-days' });
        }
        const scored = dedupeTargets(cands.map(t => Object.assign({}, t, { _score: scoreTarget(t, ctx, explicitLaw, ref) })));
        return Object.assign(ref, { status: 'choices', choices: scored.slice(0, 60).map(stripScore), reason: 'range-spans-days' });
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
        for (const t of scored) if (!byLaw.some(x => x.law === t.law)) byLaw.push(t);
        return Object.assign(ref, { status: 'choices', choices: byLaw.slice(0, 6).map(stripScore), reason: 'ambiguous-law' });
      }
    }
    const out = finish(ref, cands, ctx, explicitLaw);
    if (out.status === 'linked' && !out.law) out.law = out.target.law;
    return out;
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
      const resolved = resolveReference(ref, ctx, index);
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
    let trail = []; let inFence = false; const refs = [];
    let block = []; let blockStart = 0; let offset = 0;
    const flush = () => {
      if (!block.length) return;
      const text = block.join('\n');
      if (!isExcludedSection(trail)) {
        const found = findReferences(text, { sourceDay, paragraph: text, paragraphStart: 0, headingTrail: trail.slice() }, index);
        for (const r of found) { r.sourceStart = blockStart + r.start; r.sourceEnd = blockStart + r.end; }
        refs.push(...found);
      }
      block = [];
    };
    for (const line of lines) {
      const lineStart = offset; offset += line.length + 1;
      if (/^```/.test(line)) { flush(); inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        flush();
        const lvl = hm[1].length;
        trail = trail.slice(0, lvl - 1); trail[lvl - 1] = hm[2].trim();
        continue;
      }
      if (!line.trim()) { flush(); continue; }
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
    if (target && target.anchor) needles.push(stripMd(target.anchor).slice(0, 60));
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
    if (!PILOT_DAYS.includes(day) || !root.App) return 0;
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
          const span = App.h('span', {
            class: 'ref-link', role: 'button', tabindex: '0',
            dataset: { refId: String(id) },
            title: 'مشاهدهٔ ارجاع',
            'aria-label': 'ارجاع: ' + ref.text,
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
      const needle = norm(stripMd(target.anchor)).slice(0, 60);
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
    const stack = loadStack();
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
            .find(c => norm(c.textContent).includes(norm(entry.block || '').slice(0, 60))));
          if (s.length) {
            const again = mountReturn(day, body, revealAll, isHidden);
            if (again) document.body.append(again);
          }
        } else {
          try { sessionStorage.setItem(pendingKey, JSON.stringify(entry)); } catch (e) { /* ignore */ }
          location.hash = '#/day/' + entry.day + '?refreturn=1';
        }
      },
    }, 'بازگشت به مطلب اصلی' + (origin.day !== day ? ' · روز ' + App.fa(origin.day) : ''));
    return btn;
  }

  function openSheet(payload, originEl, day, body, revealAll, isHidden) {
    const App = root.App; const { h, fa } = App;
    const ref = payload.ref;
    const origin = {
      day, y: Math.round(window.scrollY),
      refId: originEl && originEl.dataset ? originEl.dataset.refId : null,
      refText: ref.text, block: (payload.sourceParagraph || '').slice(0, 160),
    };
    const tags = confidenceTags(payload.sourceParagraph);
    const content = h('div', { class: 'ref-sheet' });
    App.sheet(ref.text, content);

    function renderTarget(target) {
      content.innerHTML = '';
      const meta = [];
      if (ref.kind === 'article') meta.push((target.law ? lawLabel(target.law) : lawLabel(ref.law)) + ' · مادهٔ ' + fa(ref.article) + (ref.to ? ' تا ' + fa(ref.to) : ''));
      if (ref.kind === 'precedent') meta.push('رأی وحدت رویهٔ ' + fa(ref.number));
      if (ref.kind === 'advisory') meta.push('نظریهٔ مشورتی ' + fa(ref.number));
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
      const temporal = (registry.temporal || {})[String(ref.documentId || '').split(':')[0]];
      content.append(h('p', { class: 'ref-meta' }, temporal
        ? 'نسخهٔ زمانی: تصویب ' + temporal.enacted + ' (از سرتیتر متن فعلی)؛ اصلاح/لازم‌الاجرا/تنقیح: نامعلوم [حل‌نشده]'
        : 'نسخهٔ زمانی این مستند در نمونه تنقیح نشده است [حل‌نشده]؛ متن تاریخی و جاری جدا نگه داشته می‌شوند.'));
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
        h('button', {
          class: 'btn pri', type: 'button',
          onclick: () => {
            const s = loadStack(); s.push(origin); saveStack(s);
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

    if (ref.status === 'choices') {
      content.append(h('p', { class: 'ref-warn' },
        'برای این ارجاع چند مقصد محتمل است؛ مقصد قطعی ساخته نشده است. یکی را انتخاب کنید:'));
      ref.choices.forEach(t => {
        content.append(h('button', {
          class: 'btn ref-choice', type: 'button', onclick: () => renderTarget(t),
        }, 'روز ' + fa(t.day) + ' · ' + (t.heading || '') + (t.law ? ' · ' + lawLabel(t.law) : '')));
      });
      content.append(h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => App.closeSheet() }, 'بستن')));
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
