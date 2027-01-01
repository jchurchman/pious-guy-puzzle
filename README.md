# Pious Guy Puzzle

A real-time, tile-based puzzle game for the browser. Its rules pay homage to the classic
Chip's Challenge genre. Its skin is original: a guy who has had a rough life, out looking for
answers, in a universal theme that points to no specific religion.

**[Play it in your browser →](https://jchurchman.github.io/pious-guy-puzzle/)**

Built from scratch in plain TypeScript and HTML canvas, with no game engine and no UI framework.

> **Status:** playable prototype, with a first pass of art. Planned features are in the
> [issues](https://github.com/jchurchman/pious-guy-puzzle/issues).

## How to play

Guide the Guy through each Chapter: gather every Insight to open the Threshold, then reach
Understanding. Along the way you'll meet Guards who each take one kind of payment (Ruby, Diamond,
Gold or Dollar), Water, Lava, the Void, Ice, the Rat Race, Sledgehammers, Grappling Hooks
and more; Signposts explain new ideas as they arrive. You see a 7×7 square around the Guy; the ring beyond it is the dimly seen
Unknown.

The game opens on a title screen with the premise and controls; **Start** takes you to the Chapter
you had reached.

| Key                   | Action                              |
| --------------------- | ----------------------------------- |
| Arrow keys or W A S D | Move                                |
| E                     | Ready a Tool (e.g. a Sledgehammer)  |
| R                     | Restart the Chapter                 |
| P or Space            | Pause and open settings             |
| Enter                 | Continue after completing a Chapter |

Pressing E readies a Tool: your next direction aims it, instead of moving the Guy. Press E again
for the next kind of Tool you carry, or to put it away.

With a mouse or a finger, tap or click the game area to move the Guy toward that point, and hold to
keep him moving.

On a phone held upright, the game area fills the screen's width, or shrinks where the screen is
short, with the panel and buttons beneath.

The side panel also has Pause, Use and Restart buttons, which do what P, E and R do.

Completing a Chapter shows the next Chapter's four-letter **Passphrase**; enter it from the pause
screen to jump back there later. Choose **Casual** (time counts up) or **Countdown** (beat the
Chapter's time limit) as your Timer Mode. Best Times are kept in your browser. If your browser won't
let the game save, your progress lasts until you close the page.

## How it's built

- **A deterministic simulation.** The rules run on a fixed clock of 20 Ticks per second as a pure
  function of the Level and the inputs per Tick, with no browser dependencies. The same Level and
  the same inputs always produce the same outcome, which makes every rule unit-testable and every
  Level replayable from a stored input script. ([ADR-0002](docs/adr/0002-deterministic-fixed-tick-simulation.md))
- **A thin shell.** Real-time loop, keyboard and pointer input, canvas rendering and DOM screens sit on top of
  the rules and hold no game logic, so the same rules can later ship inside desktop or mobile
  wrappers.
- **Rules apart from the skin.** Code and Level files use plain functional names (Guy, Key, Door,
  Gate). The theme lives in what the Player sees and reads, so it can change without touching the
  rules; in Level files, only names and Hints carry it. ([ADR-0001](docs/adr/0001-genre-rules-original-skin.md))
- **Plain-text Levels.** Each Level is a small text grid with a header for its code, name, Time
  Limit and hints ([format](levels/README.md)). Each ships with an input script that a test plays
  to prove the Level can be completed.
- **A shared vocabulary.** A [glossary](GLOSSARY.md) pins down every game term, and
  [architecture decision records](docs/adr/) explain why the game works the way it does.

**Stack:** TypeScript, Vite, Vitest, Playwright (headless screenshots for visual checks), ESLint,
Prettier, GitHub Actions and GitHub Pages.

## Built with AI agents

This project is also an experiment in working with coding agents. Most code is written by Claude
Code, working from GitHub issues against a written set of rules: [AGENTS.md](AGENTS.md) and the
[conventions](docs/conventions/) (test-first slices, small PRs, ask before deciding anything a
Player would notice). Agents can also run unattended through the issue queue, stopping to ask on
the issue when they are blocked. Agent commits carry their own author, so `git blame` always
shows who wrote what.

## Running locally

Developed on Node.js 26.

```bash
npm i
npm run dev     # dev server; add ?level=N to jump to Level N
npm test        # run every test once
npm run build   # production build into dist/
```

More in [docs/development.md](docs/development.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## License

© 2026 Joe Churchman, under the [PolyForm Noncommercial License 1.0.0](LICENSE). You can play, read,
change and share the game for any noncommercial purpose.

Want to use it commercially? [Message me on LinkedIn](https://linkedin.com/in/joe-churchman) about a
license.
