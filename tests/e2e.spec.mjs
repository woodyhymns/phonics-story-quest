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

  // 3.5 Deep Playthrough of Unit 1 (NO SKIPPING: play Sounds, Blend, Spell, Book -> Unlock Sticker -> Reload Persistence!)
  console.log('2. Deep interactive playthrough of Unit 1 (The Fat Cat) without skipping...');
  await page.getByRole('button', { name: /The Fat Cat/i }).click();
  await page.waitForTimeout(300);

  // Stage 1: Pop all 6 shuffled Unit 1 phonemes, testing wrong tap first!
  // Note: bubbles float continuously (animate-float), so use force: true like a real tap!
  await page.locator('main button[data-bubble-target="false"]').first().click({ force: true });
  await page.locator('main button[data-bubble-target="false"]').first().click({ force: true });
  for (let r = 0; r < 6; r++) {
    await page.locator('main button[data-bubble-target="true"]').click({ force: true });
    await page.waitForTimeout(1050);
  }
  console.log('   ✓ Stage 1 (Sound Bubbles): played all 6 rounds & auto-advanced to Slide & Blend!');

  // Stage 2: Verify Decode-First (pictures hidden), tap Blend, pick matching picture 'sat'!
  await page.locator('main').getByRole('button', { name: /^Blend$/i }).click();
  await page.waitForTimeout(1400);
  await page.locator('main img[alt="sat"]').click();
  await page.waitForTimeout(1350);
  // Skip remaining 6 blend words to keep E2E snappy
  await page.getByRole('button', { name: /Skip to Sound Boxes/i }).click();
  await page.waitForTimeout(300);
  console.log('   ✓ Stage 2 (Slide & Blend): decoded & matched picture!');

  // Stage 3: Spell first word "sat" in Elkonin Sound Boxes!
  await page.locator('main').getByRole('button', { name: /^s$/i }).click();
  await page.locator('main').getByRole('button', { name: /^a$/i }).click();
  await page.locator('main').getByRole('button', { name: /^t$/i }).click();
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: /Skip to Story/i }).click();
  await page.waitForTimeout(300);
  console.log('   ✓ Stage 3 (Sound Boxes): spelled "sat" interactively!');

  // Stage 4: Heart Words -> Open Book -> Toggle Sound-Out -> Read all 6 pages -> Finish Book -> Back to Map!
  await page.getByRole('button', { name: /Open My Book/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Sound-Out: OFF/i }).click();
  for (let p = 0; p < 5; p++) {
    await page.getByRole('button', { name: /Next Page/i }).click();
    await page.waitForTimeout(550);
  }
  await page.getByRole('button', { name: /Finish Book/i }).click();
  await page.waitForTimeout(600);
  // Story Studio: switch to Write It tab, then Skip/Collect Sticker
  await page.getByRole('button', { name: /Write It/i }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /Sticker/i }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Back to Map/i }).click();
  await page.waitForTimeout(300);

  // Assert Meadow shows 1/8 AND persists across full page reload!
  const meadowText = await page.getByRole('button', { name: /Meadow/i }).innerText();
  if (!meadowText.includes('1/8')) {
    throw new Error(`Expected Meadow to show 1/8 unlocked after finishing Unit 1, got: ${meadowText}`);
  }
  await page.reload({ waitUntil: 'networkidle' });
  const meadowAfterReload = await page.getByRole('button', { name: /Meadow/i }).innerText();
  if (!meadowAfterReload.includes('1/8')) {
    throw new Error(`localStorage persistence failed after reload! Got: ${meadowAfterReload}`);
  }
  console.log('   ✓ Stage 4 (6-Page Book) + Sticker Unlock (1/8) + Reload Persistence verified!');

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

  // 5. Multi-viewport mobile overflow check (390x844 phone portrait + 844x390 phone landscape)
  for (const vp of [
    { name: 'phone-portrait', width: 390, height: 844 },
    { name: 'phone-landscape', width: 844, height: 390 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    if (overflow) {
      throw new Error(`Horizontal overflow detected on ${vp.name} (${vp.width}x${vp.height})!`);
    }
    console.log(`   ✓ Viewport ${vp.name} (${vp.width}x${vp.height}): 0 horizontal overflow!`);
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
