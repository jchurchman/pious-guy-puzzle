# Project structure

## Stack

- TypeScript, Vite (dev server and build), Vitest (tests).
- Canvas for the game; plain DOM for the side panel, settings, Level Code entry, and the
  Level-complete screen. No game engine, no UI framework.
- Later desktop and mobile builds are planned as wrappers (e.g. Tauri, Capacitor) around the
  same web build.

## Layout

Update this file whenever the layout changes. Folders marked (planned) don't exist yet.

```text
src/
  rules/         the Game: pure, deterministic simulation and Level-file parsing (ADR-0002)
  progression/   (planned) Level Sequence, Level Codes, settings, Best Times; storage port + adapters
  shell/         real-time loop, input, canvas renderer, DOM screens (thin, untested)
  strings/       (planned) text players read (except Hint messages, which live in Level files)
  types/         types shared by more than one module
levels/          plain-text Level files (format and legend in levels/README.md) and, later, their
                 stored completion input scripts
index.html       the page the dev server and build start from
docs/
  adr/           architecture decisions
  conventions/   coding conventions
  agents/        configuration for the agent skills
```
