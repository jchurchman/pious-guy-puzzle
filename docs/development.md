# Development

Run from the repository root:

```bash
npm i           # install dependencies
npm run dev     # dev server; add ?level=N to jump to Level N, development only
npm test        # run every test once
npm run build   # production build into dist/; needs approval
npm run look -- <keys>   # screenshot the game in a headless browser (below)
```

Installing also sets up a pre-commit hook (Husky + lint-staged) that runs ESLint and Prettier on
staged files.

## Looking at the game

`npm run look` starts the dev server, opens the game in headless Chromium, and saves screenshots
to `shots/` (gitignored, cleared on each run): one after the page loads, then one after each key
you pass. Keys are [Playwright key names](https://playwright.dev/docs/api/class-keyboard#keyboard-press),
pressed and released one at a time with time for a move to finish between them:

```bash
npm run look                                   # shots/00-start.png only: the title screen
npm run look -- Enter                          # plus the game, after Start
npm run look -- --reached ALMS Enter           # as a Player who has reached that Level Code
npm run look -- Enter ArrowRight KeyS          # plus 01-Enter.png, 02-ArrowRight.png, 03-KeyS.png
npm run look -- --level 8 ArrowRight           # starts at Level 8, then presses ArrowRight
npm run look -- --size 390x844 Enter ArrowRight       # in a phone-sized portrait window
```

`--level N`, given before the keys, opens the page at `?level=N`, the development-only parameter
that starts the game at Level N of the Level Sequence. Out-of-range numbers are ignored by the
game, which then starts where it normally would.

The page opens on the title screen, where Enter presses Start; `--level` skips it. `--reached CODE`,
also before the keys, saves that Level Code as the last Level reached before the page loads.

`--size WIDTHxHEIGHT`, also before the keys, sets the window's size (900x600 by default), e.g. to
see the phone layout.

It prints the screenshot paths, and exits non-zero if the page throws or logs an error. Open the
PNGs to check the result. This is for looking, not asserting; the shell has no unit tests
([testing.md](conventions/testing.md)). The script is `scripts/look.ts`, run by Node's built-in
TypeScript support.

**Why Playwright with Chromium:** one dev dependency drives a real browser from Node with keyboard
input and screenshots, and its headless shell runs in the sandbox without a display. One-time
setup on a new machine or sandbox, after `npm i`:

```bash
npx playwright install --with-deps chromium   # browser into ~/.cache/ms-playwright, plus system libraries
```

That download comes from `cdn.playwright.dev`, which the sandbox network policy already allowed;
system libraries come through apt (`deb.debian.org`). Nothing new had to be allowed.

## Redrawing the sprite sheet

```bash
node scripts/sprites/draw.mjs   # rewrites src/shell/sprites.png
```

The script keeps the sheet's first six sprites, which are hand-drawn, and draws all the others.

## Checks on pull requests

Every pull request into `main` runs `.github/workflows/check-pull-request.yml`: it lints, runs the
tests and builds. It checks the branch merged with `main` as `main` was at the last push to the
branch, so it catches two branches that only break together if the later one has the latest `main`.

## Deploying

Every push to `main` runs `.github/workflows/deploy-pages.yml`: it lints, runs the tests, builds, and
publishes `dist/` to GitHub Pages at <https://jchurchman.github.io/pious-guy-puzzle/>. The build
uses relative asset paths (`base: './'` in `vite.config.ts`) so it works under that sub-path.

## Verification

See [AGENTS.md](../AGENTS.md#verification).
