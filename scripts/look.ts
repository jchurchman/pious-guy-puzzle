/**
 * Looks at the game in a headless browser: starts the Vite dev server, opens the page, presses
 * the given keys one at a time, and saves a screenshot before the first key and after each one.
 *
 *   npm run look -- ArrowRight ArrowRight KeyS
 *
 * Keys are Playwright key names (https://playwright.dev/docs/api/class-keyboard#keyboard-press).
 * Screenshots go to SHOTS_FOLDER (gitignored). Exits non-zero if the page throws or logs an error.
 */
import { mkdir, rm } from 'node:fs/promises';

import { chromium } from 'playwright';
import { createServer } from 'vite';

const SHOTS_FOLDER = 'shots';
/** Long enough for the game to load and draw its first frames. */
const LOAD_SETTLE_MS = 500;
/** Longer than one move's slide (TICKS_PER_MOVE / TICKS_PER_SECOND = 200 ms) plus a frame. */
const KEY_SETTLE_MS = 400;
const VIEWPORT = { width: 900, height: 600 };

function stepToShotPath(step: number, label: string): string {
  return `${SHOTS_FOLDER}/${String(step).padStart(2, '0')}-${label}.png`;
}

const keys = process.argv.slice(2);
const pageErrors: string[] = [];

await rm(SHOTS_FOLDER, { recursive: true, force: true });
await mkdir(SHOTS_FOLDER, { recursive: true });

const server = await createServer({ server: { port: 0, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls?.local[0];
const browser = await chromium.launch();

try {
  if (url === undefined) {
    throw new Error('The dev server did not report a local URL.');
  }
  const page = await browser.newPage({ viewport: VIEWPORT });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      pageErrors.push(message.text());
    }
  });

  await page.goto(url);
  await page.waitForTimeout(LOAD_SETTLE_MS);
  const shots = [stepToShotPath(0, 'start')];
  await page.screenshot({ path: shots[0] });

  for (const [index, key] of keys.entries()) {
    await page.keyboard.press(key);
    await page.waitForTimeout(KEY_SETTLE_MS);
    const shot = stepToShotPath(index + 1, key);
    await page.screenshot({ path: shot });
    shots.push(shot);
  }

  console.log(shots.join('\n'));
} finally {
  await browser.close();
  await server.close();
}

if (pageErrors.length > 0) {
  console.error(`Page errors:\n${pageErrors.join('\n')}`);
  process.exitCode = 1;
}
