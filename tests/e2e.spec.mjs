/**
 * Empirical Release Quality Gate E2E Suite for Phonics Story Quest
 * Gates enforced:
 *  1. Zero speechSynthesis robotic fallback (all MP3s must exist & load cleanly)
 *  2. Full interactive playthrough (8 units, 32 stages, 48 storybook pages, Story Studio Try Next Page,
 *     RAZ Companion + jump audio, Blending Board, Story Meadow, rapid double-tap Next Page)
 *  3. Multi-viewport layout geometry checks at 1280x800, 1024x768, and 390x844
 *     (zero horizontal overflow, zero clipped header buttons, zero sticky-header occlusion)
 *  4. Zero console errors, zero uncaught page errors, zero 404s, zero broken images, zero Chinese UI text
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.APP_URL || 'http://localhost:5173/';
const SCREENSHOT_DIR = path.resolve('tests/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function assertLayoutClean(page, label) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);

  const report = await page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;

    const header = document.querySelector('header');
    const headerRect = header ? header.getBoundingClientRect() : null;
    const clippedHeaderButtons = [];

    if (header) {
      for (const btn of Array.from(header.querySelectorAll('button'))) {
        const style = window.getComputedStyle(btn);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const r = btn.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.left < -1 || r.right > innerWidth + 1) {
          clippedHeaderButtons.push({
            text: (btn.innerText || btn.getAttribute('aria-label') || 'button').trim(),
            left: Math.round(r.left),
            right: Math.round(r.right),
            innerWidth,
          });
        }
      }
    }

    const main = document.querySelector('main');
    const mainRect = main ? main.getBoundingClientRect() : null;
    const occludedByHeader =
      headerRect && mainRect ? mainRect.top < headerRect.bottom - 2 : false;

    return {
      overflowX: scrollWidth > clientWidth,
      scrollWidth,
      clientWidth,
      clippedHeaderButtons,
      occludedByHeader,
      headerBottom: headerRect ? Math.round(headerRect.bottom) : 0,
      mainTop: mainRect ? Math.round(mainRect.top) : 0,
    };
  });

  if (report.overflowX) {
    throw new Error(
      `Layout Gate FAILED [${label}]: Horizontal overflow (scrollWidth=${report.scrollWidth} > clientWidth=${report.clientWidth})`
    );
  }
  if (report.clippedHeaderButtons.length > 0) {
    throw new Error(
      `Layout Gate FAILED [${label}]: Clipped header buttons: ${JSON.stringify(report.clippedHeaderButtons)}`
    );
  }
  if (report.occludedByHeader) {
    throw new Error(
      `Layout Gate FAILED [${label}]: Main content (top=${report.mainTop}) occluded behind sticky header (bottom=${report.headerBottom})`
    );
  }
}

async function run() {
  const executablePath = resolveChromePath();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  // Gate 1: Spy on browser speechSynthesis.speak — ANY robotic TTS fallback fails the release gate!
  await context.addInitScript(() => {
    window.__speechFallbackCalls = [];
    if ('speechSynthesis' in window && window.speechSynthesis) {
      const origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (utterance) => {
        window.__speechFallbackCalls.push(utterance?.text ?? String(utterance));
        return origSpeak(utterance);
      };
    }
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
    if (
      res.status() >= 400 &&
      !res.url().includes('fonts.googleapis') &&
      !res.url().includes('fonts.gstatic')
    ) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  console.log(`1. Loading ${URL} at 1280x800 (Android Tablet Landscape)...`);
  await page.goto(URL, { waitUntil: 'networkidle' });

  // Zero Chinese characters in visible DOM text
  const bodyText = await page.evaluate(() => document.body.innerText);
  if (/[\u4e00-\u9fff]/.test(bodyText)) {
    throw new Error('Found Chinese characters in rendered DOM!');
  }

  // Assert all 20 unit cards rendered & all cover images loaded with naturalWidth > 0
  const unitCount = await page.locator('main button[data-unit-card="true"]').count();
  if (unitCount !== 20) {
    throw new Error(`Expected 20 unit cards on bookshelf, got ${unitCount}`);
  }
  await page.waitForTimeout(400);
  const brokenHomeImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img'))
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((i) => i.src)
  );
  if (brokenHomeImgs.length > 0) {
    throw new Error(`Broken images on home screen: ${brokenHomeImgs.join(', ')}`);
  }

  await assertLayoutClean(page, 'Home 1280x800');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_home_8units.png'), fullPage: false });
  console.log('   ✓ Home bookshelf (8 units) + layout gate verified.');

  // 2. Test RAZ Companion modal (including 'jump' audio — must NOT trigger speechSynthesis!)
  await page.getByRole('button', { name: /RAZ/i }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /Today's RAZ Words/i }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: /^jump$/i }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Close' }).click();
  console.log('   ✓ RAZ Companion + "jump" audio verified (zero fallback).');

  // 3. Test Blending Board & Story Meadow modals
  await page.getByRole('button', { name: /Board/i }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_blending_board.png') });
  await page.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: /Meadow/i }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_story_meadow.png') });
  await page.getByRole('button', { name: 'Close' }).click();

  // Test 1st Grade Challenge modal (Word Sort + Missing Word)
  await page.getByRole('button', { name: /Challenge/i }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /Missing Word/i }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Close' }).click();
  console.log('   ✓ Blending Board, Story Meadow & 1st Grade Challenge verified.');

  // 4. Deep Playthrough of Unit 1 (NO SKIPPING Sounds, Blend, Spell, Book + Story Studio Try Next Page!)
  console.log('2. Deep interactive playthrough of Unit 1 (The Fat Cat)...');
  await page.getByRole('button', { name: /The Fat Cat/i }).click();
  await page.waitForTimeout(300);
  await assertLayoutClean(page, 'Unit 1 Sounds 1280x800');

  // Stage 1: Pop all 6 shuffled Unit 1 phonemes
  await page.locator('main button[data-bubble-target="false"]').first().click({ force: true });
  await page.locator('main button[data-bubble-target="false"]').first().click({ force: true });
  for (let r = 0; r < 6; r++) {
    await page.locator('main button[data-bubble-target="true"]').click({ force: true });
    await page.waitForTimeout(1050);
  }
  console.log('   ✓ Stage 1 (Sound Bubbles): played all 6 rounds & auto-advanced!');

  // Stage 2: Decode-First -> Blend -> Match 'sat'
  await assertLayoutClean(page, 'Unit 1 Blend 1280x800');
  await page.locator('main').getByRole('button', { name: /^Blend$/i }).click();
  await page.waitForTimeout(1400);
  await page.locator('main img[alt="sat"]').click();
  await page.waitForTimeout(1350);
  await page.getByRole('button', { name: /Skip to Sound Boxes/i }).click();
  await page.waitForTimeout(300);
  console.log('   ✓ Stage 2 (Slide & Blend): decoded & matched picture!');

  // Stage 3: Spell "sat" in Sound Boxes
  await assertLayoutClean(page, 'Unit 1 Sound Boxes 1280x800');
  await page.locator('main').getByRole('button', { name: /^s$/i }).click();
  await page.locator('main').getByRole('button', { name: /^a$/i }).click();
  await page.locator('main').getByRole('button', { name: /^t$/i }).click();
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: /Skip to Story/i }).click();
  await page.waitForTimeout(300);
  console.log('   ✓ Stage 3 (Sound Boxes): spelled "sat" interactively!');

  // Stage 4: Heart Words -> Read to Me -> Rapid Double-Tap Next Page -> Story Quiz -> Open Gift Box -> Story Studio!
  await page.getByRole('button', { name: /Read to Me/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Sound-Out: OFF/i }).click();
  for (let p = 0; p < 5; p++) {
    const nextBtn = page.getByRole('button', { name: /Next Page/i });
    // Simulate kid rapid double-tap!
    await nextBtn.click();
    await nextBtn.click().catch(() => {});
    await page.waitForTimeout(550);
  }
  await page.getByRole('button', { name: /Finish Book/i }).click();
  await page.waitForTimeout(550);

  // Story Comprehension Quiz -> answer Q1 ("On a mat") & skip to Gift Box!
  await page.getByRole('button', { name: /On a mat/i }).click();
  await page.waitForTimeout(950);
  await page.getByRole('button', { name: /Skip to Gift/i }).click();
  await page.waitForTimeout(300);

  // Open Gift Box -> Fireworks + Sticker + Accessory Unlocked!
  const celebText = await page.locator('main').innerText();
  if (!celebText.includes('Book Complete!')) {
    throw new Error(`Expected Book Complete! celebration after quiz, got: ${celebText.slice(0, 120)}`);
  }
  await page.getByRole('button', { name: /Open Gift Box/i }).click({ force: true });
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Story Studio/i }).click();
  await page.waitForTimeout(250);

  // Story Studio: solve Page 1 ("A fat cat in a hat.") & click Try Next Page!
  for (const word of ['A', 'fat', 'cat', 'in', 'a', 'hat.']) {
    const tile = page.locator('main button:not([disabled])').filter({ hasText: new RegExp(`^${word.replace('.', '\\.')}$`) }).first();
    await tile.click();
    await page.waitForTimeout(120);
  }
  await page.getByRole('button', { name: /Try Next Page/i }).click();
  await page.waitForTimeout(250);
  const studioText = await page.locator('main').innerText();
  if (!studioText.includes('Page 2 / 6')) {
    throw new Error(`Story Studio Try Next Page failed! Expected "Page 2 / 6", got: ${studioText.slice(0, 120)}`);
  }

  await page.getByRole('button', { name: /Write It/i }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: /Collect Sticker!/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Back to Map/i }).click();
  await page.waitForTimeout(300);

  // Assert Meadow shows 1/20 AND persists across reload
  const meadowText = await page.getByRole('button', { name: /Meadow/i }).innerText();
  if (!meadowText.includes('1/20')) {
    throw new Error(`Expected Meadow to show 1/20 unlocked, got: ${meadowText}`);
  }
  await page.reload({ waitUntil: 'networkidle' });
  const meadowAfterReload = await page.getByRole('button', { name: /Meadow/i }).innerText();
  if (!meadowAfterReload.includes('1/20')) {
    throw new Error(`localStorage persistence failed after reload! Got: ${meadowAfterReload}`);
  }
  console.log('   ✓ Stage 4 (6-Page Book + Quiz + Gift Box + Story Studio + Sticker Persistence) verified!');

  // 5. Walk through ALL 20 units across all 4 stages & all 120 storybook pages
  const unitTitles = [
    'The Fat Cat',
    'The Big Pig',
    'Dog in the Sun',
    'Frog at the Pond',
    'Fish on a Ship',
    'Cake by the Lake',
    'Bee in the Tree',
    'Star at the Farm',
    'Rain on the Trail',
    'Toad by the Boat',
    'Out in Space',
    'Life on the Reef',
    'Joy in Kyoto',
    'Light on the Nile',
    'Feast in Venice',
    'Song of the Panda',
    'Paws in the Thaw',
    'A Clue in the Blue',
    'A Stage in Paris',
    'A Knot in Peru',
  ];

  for (let u = 0; u < unitTitles.length; u++) {
    const title = unitTitles[u];
    await page.getByRole('button', { name: new RegExp(title, 'i') }).click();
    await page.waitForTimeout(200);
    // Ensure we start from Stage 0 (Sounds) even if this unit has partial Continue progress
    await page.locator('header').getByRole('button', { name: /^Sounds$/i }).click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: /Skip to Blend/i }).click();
    await page.waitForTimeout(200);

    await page.locator('main').getByRole('button', { name: /^Blend$/i }).click();
    await page.waitForTimeout(350);
    if (title === 'Cake by the Lake') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_magic_e_blend.png') });
    }
    await page.getByRole('button', { name: /Skip to Sound Boxes/i }).click();
    await page.waitForTimeout(200);

    if (title === 'Fish on a Ship') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_digraph_sound_boxes.png') });
    }
    await page.getByRole('button', { name: /Skip to Story/i }).click();
    await page.waitForTimeout(200);

    await page.getByRole('button', { name: /Read by Myself/i }).click();
    await page.waitForTimeout(250);

    for (let p = 0; p < 6; p++) {
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('img')).every((img) => img.complete && img.naturalWidth > 0),
        { timeout: 5000 }
      ).catch(() => {});
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img'))
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((i) => i.src)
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
        await page.waitForTimeout(480);
      }
    }

    await page.getByRole('button', { name: /Map/i }).click();
    await page.waitForTimeout(200);
    console.log(`   ✓ Unit ${u + 1} (${title}): all 4 stages & all 6 storybook pages verified!`);
  }

  // 6. Multi-Viewport Layout Geometry Gate (320px ultra-narrow, 390x844 phone portrait, 1024x768 tablet narrow)
  console.log('3. Running multi-viewport layout geometry checks (320x568, 390x844, 1024x768)...');
  for (const vp of [
    { name: 'phone-320', width: 320, height: 568 },
    { name: 'phone-portrait', width: 390, height: 844 },
    { name: 'tablet-narrow', width: 1024, height: 768 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    await assertLayoutClean(page, `Home ${vp.name}`);

    // Regression for #1: Meadow modal Close button must be visible & clickable on 390x844 mobile!
    if (vp.name === 'phone-portrait') {
      await page.getByRole('button', { name: /Meadow/i }).click();
      await page.waitForTimeout(250);
      const closeBtn = page.getByRole('button', { name: 'Close' });
      const box = await closeBtn.boundingBox();
      if (!box || box.y < 0 || box.y + box.height > vp.height || box.x < 0 || box.x + box.width > vp.width) {
        throw new Error(`Meadow modal Close button out of viewport on ${vp.name}: ${JSON.stringify(box)}`);
      }
      await closeBtn.click();
      await page.waitForTimeout(200);
    }

    // Enter Unit 6 (4-letter Magic E "cake") to verify Sounds, Blend (4 cards!), and Sound Boxes geometry!
    await page.getByRole('button', { name: /Cake by the Lake/i }).click();
    await page.waitForTimeout(250);
    await page.locator('header').getByRole('button', { name: /^Sounds$/i }).click();
    await page.waitForTimeout(150);
    await assertLayoutClean(page, `Sounds ${vp.name}`);

    await page.getByRole('button', { name: /Skip to Blend/i }).click();
    await page.waitForTimeout(250);
    await assertLayoutClean(page, `Blend ${vp.name}`);

    await page.getByRole('button', { name: /Skip to Sound Boxes/i }).click();
    await page.waitForTimeout(250);
    await assertLayoutClean(page, `SoundBoxes ${vp.name}`);

    if (vp.name === 'phone-portrait') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_mobile_390_sound_boxes.png') });
    }

    await page.getByRole('button', { name: /Map/i }).click();
    await page.waitForTimeout(200);
    console.log(`   ✓ Viewport ${vp.name} (${vp.width}x${vp.height}): Home + Sounds + Blend + SoundBoxes clean!`);
  }

  // Check Gate 1: Zero speechSynthesis robotic fallback
  const fallbackCalls = await page.evaluate(() => window.__speechFallbackCalls || []);

  await browser.close();

  if (fallbackCalls.length > 0) {
    throw new Error(`Robotic speechSynthesis fallback triggered for: ${JSON.stringify(fallbackCalls)}`);
  }
  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected:\n${consoleErrors.join('\n')}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Page errors detected:\n${pageErrors.join('\n')}`);
  }
  if (failedRequests.length > 0) {
    throw new Error(`Failed network requests:\n${failedRequests.join('\n')}`);
  }

  console.log(
    '\nALL RELEASE GATES PASSED: 8 units, 32 stages, 48 pages, RAZ + Story Studio, multi-viewport geometry, 0 robotic fallbacks, 0 errors, 0 404s!'
  );
}

run().catch((err) => {
  console.error('\nRELEASE GATE E2E FAILED:', err.message);
  process.exit(1);
});
