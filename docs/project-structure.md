# Project structure

## Stack

- TypeScript, Vite (dev server and build), Vitest (tests), Playwright + Chromium (looking at the
  game headlessly; not tests).
- Canvas for the game; plain DOM for the title screen, side panel, settings, Level Code entry,
  and the Level-complete screen. No game engine, no UI framework.
- Later desktop and mobile builds are planned as wrappers (e.g. Tauri, Capacitor) around the
  same web build.

## Layout

Update this file whenever the layout changes.

```text
src/
  rules/         the Game: pure, deterministic simulation and Level-file parsing (ADR-0002)
  progression/   Level Sequence, Level Codes, the Timer Mode setting, Best Times;
                 storage port + in-memory adapter (the local-storage adapter is in shell/)
  shell/         real-time loop, input, canvas renderer, DOM screens (thin, untested)
  strings/       text players read (except Level names and Hints, which live in Level files)
  types/         types used across folders, one file per module they came from
  constants.ts   constants used across folders
                 (each folder's own shared constants and types: <folder>/constants.ts,
                 <folder>/types.ts; see docs/conventions/general.md)
levels/          plain-text Level files (format and legend in levels/README.md) and their stored
                 completion input scripts (`*.moves.txt`)
scripts/         developer tools run with Node, e.g. look.ts (screenshots the game)
  sprites/       draws the sprite sheet, src/shell/sprites.png
shots/           screenshots from `npm run look` (gitignored)
index.html       the page the dev server and build start from
.github/
  workflows/     CI: check-pull-request.yml lints, tests and builds each pull request;
                 deploy-pages.yml does the same on main, then publishes to GitHub Pages
docs/
  adr/           architecture decisions
  conventions/   coding conventions
  agents/        configuration for the agent skills
```
