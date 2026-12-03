import type { Position } from './position';
import { charToTile, DIRT_BLOCK_CHAR, GUY_START_CHAR, HINT_CHAR_PATTERN, type Tile } from './tiles';

/** A Hint Tile's position and the message it shows while the Guy stands on it. */
export interface Hint {
  readonly position: Position;
  readonly message: string;
}

export interface Level {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guyStart: Position;
  /** The four-letter Level Code, as written in the file. */
  readonly code: string;
  /** The optional name from the header; undefined when the file sets none. */
  readonly name: string | undefined;
  /** Whole seconds allowed in Countdown mode: the header's, or DEFAULT_TIME_LIMIT_SECONDS. */
  readonly timeLimitSeconds: number;
  readonly hints: readonly Hint[];
  /** Where each Dirt Block starts, row by row. */
  readonly dirtBlocks: readonly Position[];
}

/** One line of a Level file, with its 1-based line number for error messages. */
interface FileLine {
  readonly text: string;
  readonly lineNumber: number;
}

function createLineError(line: FileLine, problem: string): Error {
  return new Error(`Line ${line.lineNumber}: ${problem}`);
}

/** For a problem with no single line, such as something missing from the header or grid. */
function createLinesError(lines: readonly FileLine[], problem: string): Error {
  const first = lines[0]?.lineNumber ?? 1;
  const last = lines.at(-1)?.lineNumber ?? first;
  const where = first === last ? `Line ${first}` : `Lines ${first}-${last}`;
  return new Error(`${where}: ${problem}`);
}

/** A Level file is a header of `key: value` lines, one blank line, then the grid. */
interface LevelFileSections {
  readonly headerLines: readonly FileLine[];
  readonly gridRows: readonly FileLine[];
}

function levelTextToSections(levelText: string): LevelFileSections {
  const lines = levelText
    .trimEnd()
    .split('\n')
    .map((text, index) => ({ text, lineNumber: index + 1 }));
  const blankIndex = lines.findIndex((line) => line.text === '');
  if (blankIndex === -1) {
    throw createLinesError(lines, 'no blank line separates the header from the grid');
  }
  return { headerLines: lines.slice(0, blankIndex), gridRows: lines.slice(blankIndex + 1) };
}

const HEADER_KEY = {
  CODE: 'code',
  NAME: 'name',
  TIME_LIMIT: 'time limit',
} as const;

export const DEFAULT_TIME_LIMIT_SECONDS = 999;

const TIME_LIMIT_PATTERN = /^[0-9]+$/;

const HEADER_KEYS: readonly string[] = Object.values(HEADER_KEY);

const LEVEL_CODE_PATTERN = /^[A-Za-z]{4}$/;

/** `hint 1:` defines the message every Hint Tile `1` in the grid shows. */
const HINT_KEY_PATTERN = /^hint ([0-9])$/;

/** A header line split at its first colon, with the key and value trimmed. */
interface HeaderEntry {
  readonly key: string;
  readonly value: string;
  readonly line: FileLine;
}

function headerLineToEntry(line: FileLine): HeaderEntry {
  const colonIndex = line.text.indexOf(':');
  const keyEnd = colonIndex === -1 ? line.text.length : colonIndex;
  const key = line.text.slice(0, keyEnd).trim();
  if (!HEADER_KEYS.includes(key) && !HINT_KEY_PATTERN.test(key)) {
    throw createLineError(line, `unknown header key "${key}"`);
  }
  return { key, value: line.text.slice(keyEnd + 1).trim(), line };
}

function getLevelCode(headerLines: readonly FileLine[], entries: readonly HeaderEntry[]): string {
  const codeEntry = entries.find((entry) => entry.key === HEADER_KEY.CODE);
  if (codeEntry === undefined) {
    throw createLinesError(headerLines, `the header has no Level Code "${HEADER_KEY.CODE}:"`);
  }
  if (!LEVEL_CODE_PATTERN.test(codeEntry.value)) {
    throw createLineError(
      codeEntry.line,
      `the Level Code "${codeEntry.value}" is not four letters`,
    );
  }
  return codeEntry.value;
}

/** A blank name counts as no name. */
function getLevelName(entries: readonly HeaderEntry[]): string | undefined {
  const name = entries.find((entry) => entry.key === HEADER_KEY.NAME)?.value;
  return name === '' ? undefined : name;
}

/** A Time Limit must be a whole number of seconds above zero. */
function getTimeLimitSeconds(entries: readonly HeaderEntry[]): number {
  const entry = entries.find((each) => each.key === HEADER_KEY.TIME_LIMIT);
  if (entry === undefined) {
    return DEFAULT_TIME_LIMIT_SECONDS;
  }
  const seconds = Number(entry.value);
  if (!TIME_LIMIT_PATTERN.test(entry.value) || seconds === 0) {
    throw createLineError(
      entry.line,
      `the Time Limit "${entry.value}" is not a whole number of seconds above zero`,
    );
  }
  return seconds;
}

/** Each Hint Tile character with its message. A blank message counts as none. */
function getHintMessages(entries: readonly HeaderEntry[]): ReadonlyMap<string, string> {
  return new Map(
    entries.flatMap((entry) => {
      const hintChar = HINT_KEY_PATTERN.exec(entry.key)?.[1];
      return hintChar === undefined || entry.value === '' ? [] : [[hintChar, entry.value] as const];
    }),
  );
}

/** What the header gives a Level. */
interface LevelHeader {
  readonly code: string;
  readonly name: string | undefined;
  readonly timeLimitSeconds: number;
  readonly hintMessages: ReadonlyMap<string, string>;
}

function headerLinesToLevelHeader(headerLines: readonly FileLine[]): LevelHeader {
  const entries = headerLines.map(headerLineToEntry);
  return {
    code: getLevelCode(headerLines, entries),
    name: getLevelName(entries),
    timeLimitSeconds: getTimeLimitSeconds(entries),
    hintMessages: getHintMessages(entries),
  };
}

/** Every Hint Tile in the grid with its message; throws for one whose message is missing. */
function gridRowsToHints(
  rows: readonly FileLine[],
  hintMessages: ReadonlyMap<string, string>,
): Hint[] {
  return rows.flatMap((line, y) =>
    [...line.text].flatMap((char, x) => {
      if (!HINT_CHAR_PATTERN.test(char)) {
        return [];
      }
      const message = hintMessages.get(char);
      if (message === undefined) {
        throw createLineError(line, `the Hint Tile "${char}" has no message "hint ${char}:"`);
      }
      return [{ position: { x, y }, message }];
    }),
  );
}

/** A Guy start character found in the grid, with the line it is on. */
interface GuyStartFound {
  readonly position: Position;
  readonly line: FileLine;
}

function getGuyStartsFound(rows: readonly FileLine[]): GuyStartFound[] {
  return rows.flatMap((line, y) =>
    [...line.text].flatMap((char, x) =>
      char === GUY_START_CHAR ? [{ position: { x, y }, line }] : [],
    ),
  );
}

function gridRowsToGuyStart(rows: readonly FileLine[]): Position {
  const [first, second] = getGuyStartsFound(rows);
  if (first === undefined) {
    throw createLinesError(rows, `the grid has no Guy start "${GUY_START_CHAR}"`);
  }
  if (second !== undefined) {
    throw createLineError(
      second.line,
      `a second Guy start "${GUY_START_CHAR}" (the first is on line ${first.line.lineNumber})`,
    );
  }
  return first.position;
}

function gridRowsToDirtBlocks(rows: readonly FileLine[]): Position[] {
  return rows.flatMap((line, y) =>
    [...line.text].flatMap((char, x) => (char === DIRT_BLOCK_CHAR ? [{ x, y }] : [])),
  );
}

function rowToTiles(row: FileLine): Tile[] {
  return [...row.text].map((char) => {
    const tile = charToTile(char);
    if (tile === undefined) {
      throw createLineError(row, `unknown Tile character "${char}"`);
    }
    return tile;
  });
}

function checkGridIsRectangular(rows: readonly FileLine[]): void {
  const [firstRow] = rows;
  const unevenRow = rows.find((row) => row.text.length !== firstRow?.text.length);
  if (firstRow !== undefined && unevenRow !== undefined) {
    throw createLineError(
      unevenRow,
      `the grid row is ${unevenRow.text.length} Tiles wide, but line ${firstRow.lineNumber} is ${firstRow.text.length}`,
    );
  }
}

export function levelTextToLevel(levelText: string): Level {
  const { headerLines, gridRows } = levelTextToSections(levelText);
  const { code, name, timeLimitSeconds, hintMessages } = headerLinesToLevelHeader(headerLines);
  checkGridIsRectangular(gridRows);
  return {
    tiles: gridRows.map(rowToTiles),
    guyStart: gridRowsToGuyStart(gridRows),
    code,
    name,
    timeLimitSeconds,
    hints: gridRowsToHints(gridRows, hintMessages),
    dirtBlocks: gridRowsToDirtBlocks(gridRows),
  };
}
