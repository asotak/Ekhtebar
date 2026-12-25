'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
// نسخهٔ مورد انتظار از منبع واحد خوانده می‌شود؛ رشتهٔ نسخه در تست تکرار نمی‌شود.
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:4173';
const url = pth => BASE.startsWith('file:') ? BASE + '/index.html' + (pth === '/' ? '' : pth.replace(/^\//, '')) : BASE + pth;
const EXPECTED_VERSION = (fs.readFileSync(path.join(__dirname, '..', 'src', 'version.js'), 'utf8')
  .match(/app:\s*'([^']+)'/) || [])[1];

(async () => {
  const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], {
    cwd: process.cwd(), stdio: 'ignore'
  });
  let browser;
  let pageErrors = [];
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try { const r = BASE.startsWith('http') ? await fetch(url('/')) : { ok: true }; if (r.ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.ok(ready, 'Static web server did not start');

    browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') pageErrors.push(m.text()); });

    await page.goto(url('/'), { waitUntil: 'networkidle' });
    await page.locator('#menubtn').waitFor();
    await page.goto(url('/#/day/1'), { waitUntil: 'networkidle' });
    await page.locator('#view article.md').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(750);
    await page.evaluate(() => App.flush());
    const studyState = await page.evaluate(() => ({
      visits: App.S.study[1].sessions.length,
      position: App.S.study[1].lastPosition && App.S.study[1].lastPosition.y
    }));
    const studyVisits = studyState.visits;
    assert.ok(studyState.position > 0, 'Reading position was not persisted for the selected day');
    assert.equal(studyVisits, 1, 'Opening a day did not create a study history session');
    await page.locator('#menubtn').click();
    await page.getByRole('link', { name: /سابقه و ادامهٔ مطالعه/ }).click();
    await page.getByRole('heading', { name: 'سابقه و ادامهٔ مطالعه' }).waitFor();
    await page.getByText(/۱ نوبت/).waitFor();
    await page.getByRole('link', { name: 'ادامهٔ مطالعه از محل ذخیره‌شده' }).click();
    await page.locator('#view article.md').waitFor();
    await page.waitForTimeout(150);
    const resumedY = await page.evaluate(() => window.scrollY);
    assert.ok(resumedY > 0, 'Resume link did not restore the saved reading position');

    console.log('SMOKE STEP: reference pilot');
    const checkpoint = name => console.log('SMOKE STEP: ' + name);
    const clickCenter = async locator => {
      await locator.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(120);
      await locator.click();
    };
    const waitScroll = async (y, tol) => {
      await page.waitForFunction(([yy, tt]) => Math.abs(window.scrollY - yy) < tt, [y, tol], { timeout: 4000 }).catch(() => {});
      return page.evaluate(() => window.scrollY);
    };
    // ارجاع‌های قابل‌لمس نمونهٔ روز ۱: برگه، بستن بدون جابه‌جایی، رفتن و برگشت دقیق
    await page.goto(url('/#/day/1?top=1'), { waitUntil: 'networkidle' });
    await page.locator('#view article.md .ref-link').first().waitFor();
    const refAudit = await page.evaluate(() => {
      let trail = []; let inTests = 0; let total = 0;
      document.querySelectorAll('#view article.md h1,#view article.md h2,#view article.md h3,#view article.md h4,#view article.md p,#view article.md li,#view article.md td').forEach(el => {
        if (/^H[1-4]$/.test(el.tagName)) {
          const lvl = +el.tagName[1];
          trail = trail.slice(0, lvl - 1); trail[lvl - 1] = el.textContent;
          return;
        }
        const n = el.querySelectorAll('.ref-link').length;
        total += n;
        if (/تست‌های تألیفی|سؤال‌های واقعی|پاسخنامه/.test(trail.join(' / ')) &&
            !/پاسخ پرونده/.test(trail.join(' / '))) inTests += n;
      });
      return { total, inTests };
    });
    assert.ok(refAudit.total > 50, 'Pilot day 1 has too few reference links: ' + refAudit.total);
    assert.equal(refAudit.inTests, 0, 'Reference links leaked into tests/real questions/answer key');
    const tabRef = page.locator('#view .ref-link', { hasText: 'تبصرهٔ ۲ مادهٔ ۱۲۱۰' }).first();
    await tabRef.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(120);
    const originY = await page.evaluate(() => window.scrollY);
    checkpoint('ref sheet open/close');
    await tabRef.click();
    await page.locator('.ref-sheet').waitFor();
    assert.match(await page.locator('.ref-sheet').innerText(), /روز ۱/);
    assert.match(await page.locator('.ref-sheet').innerText(), /۱۲۰۷ تا ۱۲۱۷/);
    await page.locator('.ref-sheet').getByRole('button', { name: 'بستن' }).click();
    assert.ok(Math.abs(await waitScroll(originY, 3) - originY) < 3,
      'Closing reference sheet moved the page');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('ek:ref-stack')), null,
      'Closing reference preview must not touch the return stack');
    // کلیک روی گزینهٔ تست هیچ برگهٔ ارجاعی باز نمی‌کند
    const opt = page.locator('#view .opt, #view li').filter({ hasText: 'ماده' }).first();
    if (await opt.count()) {
      await opt.scrollIntoViewIfNeeded(); await opt.click(); await page.waitForTimeout(150);
      assert.equal(await page.locator('.ref-sheet').count(), 0,
        'Clicking a test option opened a reference sheet');
      await tabRef.evaluate(el => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(120);
    }
    // دسترس‌پذیری صفحه‌کلید: Enter و Space باید همان برگهٔ ارجاع را باز کنند.
    checkpoint('ref keyboard activation');
    const keyboardRefs = page.locator('#view article.md .ref-link');
    const keyboardCount = await keyboardRefs.count();
    assert.ok(keyboardCount >= 2, 'Not enough reference links for keyboard activation checks');
    for (const [index, key] of [[0, 'Enter'], [1, ' ']]) {
      const link = keyboardRefs.nth(index);
      await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await link.focus();
      await page.keyboard.press(key);
      await page.locator('.ref-sheet').waitFor();
      assert.ok(await page.locator('.ref-sheet').innerText().then(t => t.trim().length > 20),
        'Keyboard activation opened an empty reference sheet: ' + key);
      await page.locator('.ref-sheet').getByRole('button', { name: 'بستن' }).click();
    }

    // ارجاع چندمقصدی باید گزینه‌ها را نشان دهد و با انتخاب کاربر مقصد منتخب را باز کند.
    checkpoint('ref multi-target choice');
    const choiceId = await page.locator('#view article.md .ref-link').evaluateAll(els => {
      const article = document.querySelector('#view article.md');
      const payloads = article && article._refPayloads || [];
      const el = els.find(node => payloads[+node.dataset.refId]?.ref?.status === 'choices');
      return el ? el.dataset.refId : null;
    });
    assert.notEqual(choiceId, null, 'Pilot day 1 has no browser-visible multi-target reference');
    const choiceLink = page.locator('#view article.md .ref-link[data-ref-id="' + choiceId + '"]');
    await choiceLink.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await choiceLink.click();
    await page.locator('.ref-sheet').waitFor();
    const choiceButtons = page.locator('.ref-sheet .ref-choice');
    assert.ok(await choiceButtons.count() >= 2, 'Ambiguous reference did not present multiple choices');
    const selectedChoice = await choiceButtons.first().innerText();
    await choiceButtons.first().click();
    await page.locator('.ref-sheet .ref-dest').waitFor();
    assert.match(await page.locator('.ref-sheet .ref-dest').innerText(), /روز/,
      'Selecting a reference choice did not render its destination');
    assert.ok((await page.locator('.ref-sheet').innerText()).includes(selectedChoice.split(' · ')[0]),
      'Selected destination day is not reflected in the reference sheet');
    await page.locator('.ref-sheet').getByRole('button', { name: 'بستن' }).click();

    checkpoint('ref same-day go/return');
    await tabRef.click();
    await page.locator('.ref-sheet').getByRole('button', { name: 'رفتن به مبحث کامل' }).click();
    await page.locator('.ref-return').waitFor();
    await page.locator('.ref-return').click();
    assert.ok(Math.abs(await waitScroll(originY, 3) - originY) < 3,
      'Same-day reference return did not restore exact scroll');
    // رفتن به روز دیگر (صلاحیت)، زنجیرهٔ ارجاع و برگشت پله‌ای بدون جلسهٔ جعلی
    checkpoint('ref cross-day sheet');
    const shoraRef = page.locator('#view .ref-link', { hasText: 'بند ۱۱ مادهٔ ۱۲' }).first();
    await shoraRef.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(120);
    const originY2 = await page.evaluate(() => window.scrollY);
    await shoraRef.click();
    await page.locator('.ref-sheet').waitFor();
    const sheetText = await page.locator('.ref-sheet').innerText();
    console.log('SMOKE SHEET36: ' + sheetText.slice(0, 300).replace(/\n/g, ' | '));
    checkpoint('ref go day36');
    const go36 = page.locator('.ref-sheet').getByRole('button', { name: 'رفتن به مبحث کامل' });
    await go36.waitFor({ state: 'visible' });
    await go36.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await go36.click();
    await page.waitForFunction(() => location.hash.startsWith('#/day/36'));
    await page.locator('#view article.md h1').filter({ hasText: 'روز ۳۶' }).waitFor();
    await page.locator('#view article.md .ref-link').first().waitFor();
    await page.locator('.ref-return').waitFor();
    checkpoint('ref go day37');
    const day37Ref = page.locator('#view .ref-link', { hasText: 'روز ۳۷' }).first();
    await clickCenter(day37Ref);
    await page.locator('.ref-sheet').getByRole('button', { name: 'رفتن به مبحث کامل' }).click();
    await page.waitForFunction(() => location.hash.startsWith('#/day/37'));
    await page.locator('#view article.md h1').filter({ hasText: 'روز ۳۷' }).waitFor();
    await page.waitForFunction(() => {
      const heading = document.querySelector('#view article.md h1');
      return !!heading && /روز ۳۷/.test(heading.textContent) &&
        document.querySelectorAll('#view article.md .ref-link').length > 0;
    });
    await page.locator('.ref-return').waitFor();
    assert.ok(await page.locator('#view .ref-link').count() > 0,
      'Non-pilot day 37 must show conservative reference links');
    // انتخاب احتمالی روز غیرنمونه: هشدار شفاف و بستن بدون جابه‌جایی اسکرول
    checkpoint('ref probable choice day37');
    const probable = page.locator('#view article.md .ref-link.ref-probable').first();
    assert.ok(await probable.count() > 0, 'Day 37 has no probable reference');
    await probable.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(120);
    const probableY = await page.evaluate(() => window.scrollY);
    await probable.click();
    await page.locator('.ref-sheet').waitFor();
    assert.match(await page.locator('.ref-sheet').innerText(), /مقصد احتمالی است و قطعی نیست/);
    await page.locator('.ref-sheet').getByRole('button', { name: 'بستن' }).click();
    assert.ok(Math.abs(await waitScroll(probableY, 3) - probableY) < 3,
      'Closing probable reference sheet moved the page');
    // لینک مستقیم روز غیرنمونه: رفتن و برگشت دقیق با همان پشته
    checkpoint('ref direct go/return day37');
    const directId = await page.locator('#view article.md .ref-link').evaluateAll(els => {
      const article = document.querySelector('#view article.md');
      const payloads = article && article._refPayloads || [];
      const el = els.find(node => { const r = payloads[+node.dataset.refId]?.ref; return r?.status === 'linked' && r?.target?.day === 37; });
      return el ? el.dataset.refId : null;
    });
    assert.notEqual(directId, null, 'Day 37 has no direct conservative link');
    const directLink = page.locator('#view article.md .ref-link[data-ref-id="' + directId + '"]');
    await directLink.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(120);
    const directY = await page.evaluate(() => window.scrollY);
    await directLink.click();
    await page.locator('.ref-sheet').waitFor();
    assert.ok(!/مقصد احتمالی است و قطعی نیست/.test(await page.locator('.ref-sheet').innerText()),
      'Direct link sheet must not carry the probable warning');
    await page.locator('.ref-sheet').getByRole('button', { name: 'رفتن به مبحث کامل' }).click();
    await page.waitForTimeout(300);
    await page.locator('.ref-return').waitFor();
    await page.locator('.ref-return').click();
    assert.ok(Math.abs(await waitScroll(directY, 5) - directY) < 5,
      'Non-pilot direct reference return did not restore exact scroll');
    checkpoint('ref return day36');
    await page.locator('.ref-return').click();
    await page.waitForFunction(() => location.hash.startsWith('#/day/36'));
    await page.locator('.ref-return').waitFor();
    checkpoint('ref return day1');
    await page.locator('.ref-return').click();
    await page.waitForFunction(() => location.hash.startsWith('#/day/1'));
    assert.ok(Math.abs(await waitScroll(originY2, 5) - originY2) < 5,
      'Cross-day reference return did not restore exact scroll');
    checkpoint('ref no fake session');
    const fakeSessions = await page.evaluate(() => ({
      d1: App.S.study[1].sessions.length,
      d36: App.S.study[36] ? App.S.study[36].sessions.length : 0,
      d37: App.S.study[37] ? App.S.study[37].sessions.length : 0,
      read36: !!App.S.read[36],
    }));
    assert.equal(fakeSessions.d36, 0, 'Reference peek created a study session for day 36');
    assert.equal(fakeSessions.d37, 0, 'Reference peek created a study session for day 37');
    assert.equal(fakeSessions.read36, false, 'Reference peek marked day 36 as read');
    checkpoint('toc and highlight');
    // فهرست مطالب و هایلایت پس از تزئین ارجاع‌ها سالم‌اند
    await page.locator('.rbar .icon[aria-label="فهرست مطالب همین روز"]').click();
    await page.locator('.toc.on .toc-i').first().waitFor();
    await page.locator('.toc.on .toc-i', { hasText: 'جدول تمایز: شخص × نوع عمل' }).first().click();
    await page.waitForTimeout(400);
    const highlighted = await page.evaluate(() => {
      const p = Array.from(document.querySelectorAll('#view article.md p'))
        .find(el => el.textContent.includes('این سه شرط هم‌معنا نیستند'));
      if (!p) return false;
      const node = Array.from(p.childNodes).find(n => n.nodeType === 3 && n.nodeValue.includes('بلوغ'));
      if (!node) return false;
      const range = document.createRange();
      const i = node.nodeValue.indexOf('بلوغ');
      range.setStart(node, i); range.setEnd(node, i + 4);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      return true;
    });
    assert.ok(highlighted, 'Could not select text for highlight check');
    await page.locator('.selbar.on').getByRole('button', { name: 'هایلایت' }).click();
    await page.locator('#view mark.hl').first().waitFor();

    console.log('SMOKE STEP: topics');
    await page.goto(url('/#/topics'), { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'مطالعهٔ موضوعی' }).waitFor();
    const firstTopic = page.locator('#view a[href^="#/topic/"]').first();
    assert.ok(await firstTopic.count(), 'No standalone topics rendered');
    const topicHref = await firstTopic.getAttribute('href');
    await firstTopic.click();
    await page.locator('#view a[href^="#/topic-quiz/"]').waitFor();
    const quizHref = await page.locator('#view a[href^="#/topic-quiz/"]').getAttribute('href');
    await page.goto(url('/') + quizHref, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'شروع آزمون' }).waitFor();
    await page.getByRole('button', { name: 'شروع آزمون' }).click();
    await page.locator('#view .q .opt').first().waitFor();
    await page.locator('#view .q .opt').first().click();
    await page.locator('#view .q .fb').waitFor();
    const progressBeforeReload = await page.evaluate(() => {
      const t = Object.values(App.topicState.topics)[0];
      return t && t.attempts;
    });
    assert.equal(progressBeforeReload, 1, 'Topic quiz attempt was not recorded');
    await page.reload({ waitUntil: 'networkidle' });
    const progressAfterReload = await page.evaluate(() => {
      const t = Object.values(App.topicState.topics)[0];
      return t && t.attempts;
    });
    assert.equal(progressAfterReload, 1, 'Topic progress did not survive reload');

    console.log('SMOKE STEP: backup');
    await page.goto(url('/#/settings'), { waitUntil: 'networkidle' });
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'دریافت فایل پشتیبان' }).click();
    const download = await downloadPromise;
    const backupPath = path.join(process.cwd(), 'ekhtebar-web-smoke-backup.json');
    await download.saveAs(backupPath);
    const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    assert.equal(backup.app, 'ekhtebar');
    assert.equal(backup.v, 2, 'Legacy backup field is not 2');
    assert.equal(backup.backupFormat, 1, 'Backup format is not 1');
    assert.equal(backup.appVersion, EXPECTED_VERSION, 'Backup app version mismatch');
    await page.getByText('نسخه برنامه ' + EXPECTED_VERSION + ' | قالب پشتیبان ۱').waitFor();
    assert.ok(backup.topicState && Object.keys(backup.topicState.topics).length, 'Topic progress missing from backup');
    fs.unlinkSync(backupPath);

    await page.evaluate(async () => {
      App.topicState = { schemaVersion: 1, topics: {} };
      await App.saveTopicState();
    });
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle' }),
      page.locator('input[type="file"][accept=".json,application/json"]').setInputFiles({
        name: 'ekhtebar-backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(backup))
      })
    ]);
    const restoredAttempts = await page.evaluate(() => Object.values(App.topicState.topics)[0].attempts);
    assert.equal(restoredAttempts, 1, 'Backup restore did not restore topic progress');

    // Day 111 has been bundled since days 111-178 shipped, so importing its fixture is a
    // replacement: the app asks for confirmation and backs the old day up first (Playwright
    // auto-dismisses unhandled dialogs, which used to abort this import silently). Import the
    // same fixture as the genuinely new day 179 in the same batch, so the original new-day
    // coverage (Persian filename, parsing, CPP topic surface) is kept as well.
    await page.goto(url('/#/more'), { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'باز کردن منوی امکانات' }).click();
    await page.getByRole('link', { name: /تنظیمات و پشتیبان/ }).click();
    await page.getByText('افزودن یا به‌روزرسانی روز').waitFor();
    const beforeImport = await page.evaluate(() => ({
      bundled111: !!App.metaOf(111) && !App.metaOf(111).imported,
      has179: !!App.metaOf(179)
    }));
    assert.equal(beforeImport.bundled111, true, 'Day 111 is expected to be bundled before import');
    assert.equal(beforeImport.has179, false, 'Day 179 must not exist before import');
    const day111 = fs.readFileSync(path.join(__dirname, 'fixtures/day-111-fixture.md'), 'utf8');
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: 'روز ۱۱۱.md', mimeType: 'text/markdown', buffer: Buffer.from(day111, 'utf8') },
      { name: 'روز ۱۷۹.md', mimeType: 'text/markdown', buffer: Buffer.from(day111, 'utf8') }
    ]);
    await page.getByText('تأیید ورود فایل‌ها').waitFor();
    // 179 is outside every course range, so assign it to criminal procedure in the UI.
    const newDayRow = page.locator('.imp-r').nth(1);
    assert.match(await newDayRow.textContent(), /۱۷۹/, 'Second import row is not day 179');
    await newDayRow.locator('select').selectOption('cpp');
    let replacementDialog = '';
    page.once('dialog', dialog => { replacementDialog = dialog.message(); dialog.accept(); });
    await page.getByRole('button', { name: 'وارد کن' }).click();
    await page.getByText('گزارش ورود').waitFor();
    assert.match(replacementDialog, /گزارش جایگزینی روزهای موجود/, 'Replacing bundled day 111 did not ask for confirmation');
    const imported = await page.evaluate(async () => {
      const preimportKeys = (await App.idb.keys()).filter(k => String(k).startsWith('preimport:111:'));
      const preimport = preimportKeys.length ? await App.idb.get(preimportKeys[0]) : null;
      return {
        meta111: App.metaOf(111), course111: App.courseOf(111),
        parsed111: (await App.getParsed(111)).counts,
        meta179: App.metaOf(179), course179: App.courseOf(179),
        parsed179: (await App.getParsed(179)).counts,
        preimportCount: preimportKeys.length,
        preimportTests: preimport && preimport.counts.tests,
        preimportMdLength: preimport && preimport.md.length
      };
    });
    assert.equal(imported.meta111.imported, true, 'Persian filename day 111 did not replace the bundled day');
    assert.equal(imported.meta111.size, day111.length, 'Replaced day 111 is not the imported fixture');
    assert.equal(imported.course111, 'cpp', 'Imported day 111 was not assigned to criminal procedure');
    assert.equal(imported.parsed111.tests, 24, 'Imported day 111 parser output is incomplete');
    assert.equal(imported.preimportCount, 1, 'Bundled day 111 was not backed up before replacement');
    assert.equal(imported.preimportTests, 24, 'Pre-import backup does not hold the bundled day 111');
    assert.notEqual(imported.preimportMdLength, day111.length, 'Pre-import backup is the fixture, not the bundled day');
    assert.equal(imported.meta179.imported, true, 'Persian filename day 179 was not imported as a new day');
    assert.equal(imported.course179, 'cpp', 'Imported day 179 was not assigned to criminal procedure');
    assert.equal(imported.parsed179.tests, 24, 'Imported day 179 parser output is incomplete');
    await page.getByRole('button', { name: 'بستن' }).last().click();

    await page.goto(url('/#/topics/cpp'), { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'مطالعهٔ موضوعی' }).waitFor();
    assert.equal(await page.locator('#view a[href="#/topic/day.111"]').count(), 1, 'Replaced day 111 is missing or duplicated in CPP topic list');
    const dayTopic = page.locator('#view a[href="#/topic/day.179"]');
    assert.equal(await dayTopic.count(), 1, 'Imported day 179 did not appear in CPP topic list');
    await dayTopic.click();
    await page.getByRole('heading', { name: /آیین دادرسی کیفری/ }).waitFor();

    assert.deepEqual(pageErrors, [], 'Browser console/page errors: ' + pageErrors.join(' | '));
    console.log('WEB SMOKE PASS: topic list, topic quiz, answer recording, reload persistence, backup export and restore.');
  } catch (error) {
    try { if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## WEB SMOKE FAILURE\n```\n' + String(error && error.stack || error).slice(0, 2000) + '\nPAGEERRORS=' + pageErrors.join(' || ').slice(0, 1000) + '\n```\n'); } catch {}
    console.log('::error title=WEBSMOKE::' + String(error && error.stack || error).replace(/\n/g, ' | ').slice(0, 900) + ' PAGEERRORS=' + pageErrors.join(' || ').slice(0, 600));
    if (browser) {
      try {
        const pages = browser.contexts().flatMap(c => c.pages());
        if (pages[0]) {
          fs.mkdirSync('artifacts', { recursive: true });
          await pages[0].screenshot({ path: 'artifacts/web-smoke-failure.png', fullPage: true });
        }
      } catch {}
    }
    throw error;
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
