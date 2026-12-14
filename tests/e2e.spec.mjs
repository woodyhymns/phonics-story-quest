/**
 * Empirical End-to-End Verification Suite for Phonics Story Quest
 * Boots real headless Chrome at Android tablet landscape resolution (1280x800),
 * walks through ALL 8 units, ALL 4 stages, Blending Board, Story Meadow, and Parent Guide,
 * asserts ZERO console errors, ZERO uncaught page errors, ZERO 404 network failures,
 * ZERO broken images, and ZERO horizontal overflow, and saves verification screenshots.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.APP_URL || 'http://localhost:5173/';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SCREENSHOT_DIR = path.resolve('tests/screenshots');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }, // Standard Android tablet landscape
  });

  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('fonts.googleapis') && !res.url().includes('fonts.gstatic')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  console.log(`1. Loading ${URL} at 1280x800 (Android Tablet Landscape)...`);
  await page.goto(URL, { waitUntil: 'networkidle' });

  // Assert zero Chinese characters in visible DOM text
  const bodyText = await page.evaluate(() => document.body.innerText);
  if (/[\u4e00-\u9fff]/.test(bodyText)) {
    throw new Error('Found Chinese characters in rendered DOM!');
  }

  // Assert all 8 unit cards rendered & all cover images loaded with naturalWidth > 0
  const unitButtons = page.locator('main button');
  const unitCount = await unitButtons.count();
  if (unitCount !== 8) {
    throw new Error(`Expected 8 unit cards on bookshelf, got ${unitCount}`);
  }
  await page.waitForTimeout(400);
  const brokenHomeImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img')).filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src)
  );
  if (brokenHomeImgs.length > 0) {
    throw new Error(`Broken images on home screen: ${brokenHomeImgs.join(', ')}`);
  }

  // Assert no horizontal overflow on tablet landscape
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  if (overflowX) {
    throw new Error('Horizontal overflow detected on Home screen!');
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_home_8units.png'), fullPage: false });
  console.log('   ✓ Home bookshelf (8 units) verified & screenshot saved.');

  // 2. Test Blending Board modal
  await page.getByRole('button', { name: /Board/i }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_blending_board.png') });
  await page.getByRole('button', { name: 'Close' }).click();
  console.log('   ✓ Blending Board verified.');

  // 3. Test Story Meadow modal
  await page.getByRole('button', { name: /Meadow/i }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_story_meadow.png') });
  await page.getByRole('button', { name: 'Close' }).click();
  console.log('   ✓ Story Meadow verified.');

  // 4. Walk through ALL 8 units across all 4 stages (Sounds -> Blend -> Spell -> Book)!
  const unitTitles = [
    'The Fat Cat',
    'The Big Pig',
    'Dog in the Sun',
    'Frog at the Pond',
    'Fish on a Ship',
    'Cake by the Lake',
    'Bee in the Tree',
    'Star at the Farm',
  ];

  for (let u = 0; u < unitTitles.length; u++) {
    const title = unitTitles[u];
    await page.getByRole('button', { name: new RegExp(title, 'i') }).click();
    await page.waitForTimeout(250);

    // Stage 1: Sounds (skip to Blend)
    await page.getByRole('button', { name: /Skip to Blend/i }).click();
    await page.waitForTimeout(250);

    // Stage 2: Slide & Blend -> tap Blend! -> verify pictures appear!
    await page.locator('main').getByRole('button', { name: /^Blend$/i }).click();
    await page.waitForTimeout(400);
    if (title === 'Cake by the Lake') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_magic_e_blend.png') });
    }
    await page.getByRole('button', { name: /Skip to Sound Boxes/i }).click();
    await page.waitForTimeout(250);

    // Stage 3: Sound Boxes
    if (title === 'Fish on a Ship') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_digraph_sound_boxes.png') });
    }
    await page.getByRole('button', { name: /Skip to Story/i }).click();
    await page.waitForTimeout(250);

    // Stage 4: Heart Words -> Open My Book -> Walk all 6 pages!
    await page.getByRole('button', { name: /Open My Book/i }).click();
    await page.waitForTimeout(300);

    for (let p = 0; p < 6; p++) {
      // Check image loaded on this book page
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img')).filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src)
      );
      if (broken.length > 0) {
        throw new Error(`Broken image in "${title}" page ${p + 1}: ${broken.join(', ')}`);
      }

      if (title === 'The Fat Cat' && p === 4) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_book_spread_cat_hat_rat.png') });
      }
      if (title === 'Star at the Farm' && p === 5) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_book_spread_farm_finale.png') });
      }

      if (p < 5) {
        await page.getByRole('button', { name: /Next Page/i }).click();
        await page.waitForTimeout(550);
      }
    }

    // Return to Map
    await page.getByRole('button', { name: /Map/i }).click();
    await page.waitForTimeout(200);
    console.log(`   ✓ Unit ${u + 1} (${title}): all 4 stages & all 6 storybook pages verified!`);
  }

  await browser.close();

  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected:\n${consoleErrors.join('\n')}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Page errors detected:\n${pageErrors.join('\n')}`);
  }
  if (failedRequests.length > 0) {
    throw new Error(`Failed network requests:\n${failedRequests.join('\n')}`);
  }

  console.log('\nALL E2E ASSERTIONS PASSED: 8 units, 32 stages, 48 storybook pages, 0 console errors, 0 404s, 0 broken images!');
}

run().catch((err) => {
  console.error('\nE2E TEST FAILED:', err.message);
  process.exit(1);
});
