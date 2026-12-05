'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], {
    cwd: process.cwd(), stdio: 'ignore'
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try { const r = await fetch('http://127.0.0.1:4173/'); if (r.ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.ok(ready, 'Static web server did not start');

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') pageErrors.push(m.text()); });

    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    await page.locator('#menubtn').waitFor();
    await page.goto('http://127.0.0.1:4173/#/day/1', { waitUntil: 'networkidle' });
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
    await page.goto('http://127.0.0.1:4173/#/topics', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'مطالعهٔ موضوعی' }).waitFor();
    const firstTopic = page.locator('#view a[href^="#/topic/"]').first();
    assert.ok(await firstTopic.count(), 'No standalone topics rendered');
    const topicHref = await firstTopic.getAttribute('href');
    await firstTopic.click();
    await page.locator('#view a[href^="#/topic-quiz/"]').waitFor();
    const quizHref = await page.locator('#view a[href^="#/topic-quiz/"]').getAttribute('href');
    await page.goto('http://127.0.0.1:4173/' + quizHref, { waitUntil: 'networkidle' });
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

    await page.goto('http://127.0.0.1:4173/#/settings', { waitUntil: 'networkidle' });
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'دریافت فایل پشتیبان' }).click();
    const download = await downloadPromise;
    const backupPath = path.join(process.cwd(), 'ekhtebar-web-smoke-backup.json');
    await download.saveAs(backupPath);
    const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    assert.equal(backup.app, 'ekhtebar');
    assert.equal(backup.v, 2, 'Backup schema version is not 2');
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

    // Import a future day using a Persian filename and verify the CPP course/topic surfaces.
    await page.goto('http://127.0.0.1:4173/#/more', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'باز کردن منوی امکانات' }).click();
    await page.getByRole('link', { name: /تنظیمات و پشتیبان/ }).click();
    await page.getByText('افزودن یا به‌روزرسانی روز').waitFor();
    const day111 = fs.readFileSync(path.join(__dirname, 'fixtures/day-111-fixture.md'), 'utf8');
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'روز ۱۱۱.md', mimeType: 'text/markdown', buffer: Buffer.from(day111, 'utf8')
    });
    await page.getByText('تأیید ورود فایل‌ها').waitFor();
    await page.getByRole('button', { name: 'وارد کن' }).click();
    await page.getByText('گزارش ورود').waitFor();
    const imported = await page.evaluate(async () => ({
      exists: !!App.metaOf(111),
      course: App.courseOf(111),
      parsed: (await App.getParsed(111)).counts
    }));
    assert.equal(imported.exists, true, 'Persian filename day 111 was not imported');
    assert.equal(imported.course, 'cpp', 'Imported day 111 was not assigned to criminal procedure');
    assert.equal(imported.parsed.tests, 24, 'Imported day 111 parser output is incomplete');
    await page.getByRole('button', { name: 'بستن' }).last().click();

    await page.goto('http://127.0.0.1:4173/#/topics/cpp', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'مطالعهٔ موضوعی' }).waitFor();
    const dayTopic = page.locator('#view a[href="#/topic/day.111"]');
    assert.equal(await dayTopic.count(), 1, 'Imported day 111 did not appear in CPP topic list');
    await dayTopic.click();
    await page.getByRole('heading', { name: /آیین دادرسی کیفری/ }).waitFor();

    assert.deepEqual(pageErrors, [], 'Browser console/page errors: ' + pageErrors.join(' | '));
    console.log('WEB SMOKE PASS: topic list, topic quiz, answer recording, reload persistence, backup export and restore.');
  } catch (error) {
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
