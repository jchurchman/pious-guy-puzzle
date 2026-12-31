/**
 * Looks at the game in a headless browser: starts the Vite dev server, opens the page, presses
 * the given keys one at a time, and saves a screenshot before the first key and after each one.
 *
 *   npm run look -- Enter ArrowRight KeyS
 *   npm run look -- --level 8 ArrowRight
 *   npm run look -- --size 390x844 Enter ArrowRight
 *   npm run look -- --reached ALMS Enter
 *
 * `--level N` opens the page at `?level=N`, so the game starts at Level N of the Level Sequence.
 * `--reached CODE` opens the page with that Level Code saved as the last Level reached.
 * The page opens on the title screen unless `--level` is given; Enter presses its Start.
 * `--size WIDTHxHEIGHT` sets the window's size in CSS pixels, e.g. a phone's to see that layout.
 * Keys are Playwright key names (https://playwright.dev/docs/api/class-keyboard#keyboard-press).
 * Screenshots go to SHOTS_FOLDER (gitignored). Exits non-zero if the page throws or logs an error.
 */
import { mkdir, rm } from 'node:fs/promises';

import { chromium } from 'playwright';
import { createServer } from 'vite';

const SHOTS_FOLDER = 'shots';
/** Long enough for the game to load and draw its first frames. */
const LOAD_SETTLE_MS = 500;
/** Longer than one move (TICKS_PER_MOVE / TICKS_PER_SECOND = 200 ms) plus a frame. */
const KEY_SETTLE_MS = 400;
const DEFAULT_VIEWPORT = { height: 600, width: 900 };
/** Must match LAST_LEVEL_REACHED_KEY in src/progression/progression.ts. */
const LAST_LEVEL_REACHED_KEY = 'lastLevelReached';

function stepToShotPath(step: number, label: string): string {
  return `${SHOTS_FOLDER}/${String(step).padStart(2, '0')}-${label}.png`;
}

const LEVEL_OPTION = '--level';
const REACHED_OPTION = '--reached';
const SIZE_OPTION = '--size';

interface LookArgs {
  readonly keys: string[];
  readonly level: string | undefined;
  readonly reached: string | undefined;
  readonly viewport: { readonly height: number; readonly width: number };
}

function parseLevel(value: string | undefined): string {
  if (value === undefined || !/^[1-9]\d*$/.test(value)) {
    throw new Error(`${LEVEL_OPTION} needs a Level number, e.g. ${LEVEL_OPTION} 8`);
  }
  return value;
}

function parseReached(value: string | undefined): string {
  if (value === undefined || !/^[A-Z]{4}$/.test(value)) {
    throw new Error(`${REACHED_OPTION} needs a Level Code, e.g. ${REACHED_OPTION} ALMS`);
  }
  return value;
}

function parseViewport(value: string | undefined): LookArgs['viewport'] {
  const match = /^([1-9]\d*)x([1-9]\d*)$/.exec(value ?? '');
  if (match === null) {
    throw new Error(`${SIZE_OPTION} needs a window size, e.g. ${SIZE_OPTION} 390x844`);
  }
  return { height: Number(match[2]), width: Number(match[1]) };
}

/** Splits the command-line arguments into the leading options, in any order, and the keys. */
function argsToLookArgs(args: string[]): LookArgs {
  const [option, value, ...rest] = args;
  if (option === LEVEL_OPTION) {
    return { ...argsToLookArgs(rest), level: parseLevel(value) };
  }
  if (option === REACHED_OPTION) {
    return { ...argsToLookArgs(rest), reached: parseReached(value) };
  }
  if (option === SIZE_OPTION) {
    return { ...argsToLookArgs(rest), viewport: parseViewport(value) };
  }
  return { keys: args, level: undefined, reached: undefined, viewport: DEFAULT_VIEWPORT };
}

const { keys, level, reached, viewport } = argsToLookArgs(process.argv.slice(2));
const pageErrors: string[] = [];

await rm(SHOTS_FOLDER, { force: true, recursive: true });
await mkdir(SHOTS_FOLDER, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0, strictPort: false } });
await server.listen();
const url = server.resolvedUrls?.local[0];
const browser = await chromium.launch();

try {
  if (url === undefined) {
    throw new Error('The dev server did not report a local URL.');
  }
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      pageErrors.push(message.text());
    }
  });

  if (reached !== undefined) {
    await page.addInitScript(
      ({ key, levelCode }) => {
        localStorage.setItem(key, levelCode);
      },
      { key: LAST_LEVEL_REACHED_KEY, levelCode: reached }
    );
  }

  await page.goto(level === undefined ? url : `${url}?level=${level}`);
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
