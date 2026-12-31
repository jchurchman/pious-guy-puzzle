# General conventions

## Principles

- Prefer pure functions. A function is pure if any call to it could be replaced by its return
  value without changing what the program does.
- Do not mutate arguments or shared state; return new values. Advancing the game one Tick returns
  a new game state rather than changing the old one.
- Keep side effects (the real-time loop, keyboard and pointer input, drawing, storage, timers) in a
  thin outer layer: the shell. The rules and progression take their inputs as arguments and never
  touch the browser (ADR-0002).
- A function's name must describe everything it does. If describing it takes "and", split it.
- Extract magic strings and magic numbers into named constants (e.g. Ticks per second, Ticks per
  move, Viewport size). Constants direct logic; text players read goes in `src/strings/`, not in
  constants. Level names and Hint messages are the exception: they live in their Level file.
- Use the [glossary](../../GLOSSARY.md) terms in code: `collectiblesRemaining`, not
  `chipsLeft`. Rule-level code never uses skin names (ADR-0001).
- ESLint enforces `complexity` (max 10), `max-depth` (max 3), and `no-nested-ternary`. Fix a
  violation by extracting a named function or returning early, not by disabling the rule.
- Do not use index barrel files. Import the file that defines what you need.
- Imports are either same-folder (`./tiles`) or absolute from the repository root
  (`src/rules/game`), never `../` and never through an alias such as `@/`. ESLint rejects both.
- Exported code (constants, types, functions) lives in the nearest folder its users share; see
  [Where shared code lives](#where-shared-code-lives).

## Where shared code lives

Move exported code to the nearest folder its users share. Never merge files to do it.

| Case                                | Where it lives                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------- |
| Used by one file                    | In that file.                                                                             |
| Used by several files in one folder | That folder's shared home: `src/rules/constants.ts`, `src/shell/constants.ts`, and so on. |
| Used across folders                 | The nearest folder they share: `src/types/` for types, `src/constants.ts` for constants.  |

## Comments

- Code explains itself. A comment stays only when it carries something the code cannot.
- `/** … */` doc comments that add a contract (units, invariants, domain meaning) are fine; ones
  that restate the name are not.
- Tool directives (`eslint-disable…`, `@ts-expect-error`) are not comments.
- ESLint's `local/doc-comments-only` rule (`eslint.config.js`) fails any other comment in `src/`
  and `scripts/`. Never add to `eslint-suppressions.json` to get past it.

## Naming

- Types and interfaces: `PascalCase`
- Functions and variables: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`, including the keys of enum-like objects
- Function prefixes:
  - `get…` reads a value from an object or payload, e.g. `getKeyCount`
  - `aToB` transforms one shape into another, e.g. `levelTextToLevel`
  - `make…` is a factory that returns a function or configured instance
  - `create…` builds a new object, e.g. a new game or initial progress
- `get…` functions only read. They never write, draw, or touch storage.
