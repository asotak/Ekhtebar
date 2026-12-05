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
    await page.locator('#nav a[data-n="more"]').waitFor();
    await page.goto('http://127.0.0.1:4173/#/topics', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'مطالعهٔ موضوعی' }).waitFor();
    const firstTopic = page.locator('#view a[href^="#/topic/"]').first();
    assert.ok(await firstTopic.count(), 'No standalone topics rendered');
    const topicHref = await firstTopic.getAttribute('href');
    const topicDiagnostic = await page.evaluate(async href => {
      const id = decodeURIComponent(href.split('/').pop());
      const day = Number(id.split('.').pop());
      const md = await App.getMd(day);
      const parsed = await App.getParsed(day);
      const headings = Parser.getHeadings(md.split('\\n'));
      const source = TopicLayer.resolveSource(md, day, { heading: headings[0].text });
      const questions = TopicLayer.collectQuestions({ sources: [source] }, { [day]: parsed });
      return { id, day, firstHeading: headings[0].text, parsedTests: parsed.tests.length, keyedTests: parsed.counts.keyed, firstQuestionLine: parsed.tests[0] && parsed.tests[0].line, sourceStart: source.lineStart, sourceEnd: source.lineEnd, collectedQuestions: questions.length, issues: parsed.issues };
    }, topicHref);
    console.log('FIRST TOPIC DIAGNOSTIC: ' + JSON.stringify(topicDiagnostic));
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
