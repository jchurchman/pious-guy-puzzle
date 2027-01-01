import { describe, expect, it } from 'vitest';

import { DIRECTION, GAME_STATUS, TICKS_PER_MOVE, TIMER_MODE } from 'src/constants';
import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import { advanceGame, createGame, type Game, getSnapshot } from 'src/rules/game';
import { levelTextToLevel } from 'src/rules/level';
import type { Direction } from 'src/types/direction';
import type { TimerMode } from 'src/types/timerMode';

const LEVEL_TEXT_BY_PATH = import.meta.glob<string>(['/levels/*.txt', '!/levels/*.moves.txt'], {
  eager: true,
  import: 'default',
  query: '?raw',
});

const MOVES_TEXT_BY_PATH = import.meta.glob<string>('/levels/*.moves.txt', {
  eager: true,
  import: 'default',
  query: '?raw',
});

/** A Level file's number: the two digits its name starts with, before a hyphen. NaN otherwise. */
function pathToLevelNumber(path: string): number {
  return Number(/^\/levels\/(\d{2})-/.exec(path)?.[1]);
}

/** Every Level file, in order of number, with its stored completion input script. */
const SHIPPED_LEVELS = Object.entries(LEVEL_TEXT_BY_PATH)
  .map(([path, levelText]) => ({
    levelNumber: pathToLevelNumber(path),
    levelText,
    movesText: MOVES_TEXT_BY_PATH[path.replace(/\.txt$/, '.moves.txt')] ?? '',
  }))
  .sort((a, b) => a.levelNumber - b.levelNumber);

/** An input script is one letter per move or Use (see levels/README.md); whitespace is ignored. */
const DIRECTION_BY_MOVE_CHAR: Readonly<Record<string, Direction>> = {
  D: DIRECTION.DOWN,
  L: DIRECTION.LEFT,
  R: DIRECTION.RIGHT,
  U: DIRECTION.UP,
};

/** Presses the Use key on one Tick with no direction held. */
const USE_CHAR = 'E';

/** One Tick with nothing held, which releases the direction. */
const RELEASE_CHAR = '.';

/** The Ticks one script letter stands for: each Tick's held direction and Use press. */
function moveCharToTicks(char: string): { direction: Direction | null; isUsePressed: boolean }[] {
  if (char === USE_CHAR) {
    return [{ direction: null, isUsePressed: true }];
  }
  if (char === RELEASE_CHAR) {
    return [{ direction: null, isUsePressed: false }];
  }
  const direction = DIRECTION_BY_MOVE_CHAR[char];
  if (direction === undefined) {
    throw new Error(`unknown move "${char}" in an input script`);
  }
  return Array.from({ length: TICKS_PER_MOVE }, () => ({ direction, isUsePressed: false }));
}

/** Whether the Guy is being taken somewhere: by the Grappling Hook, Ice or a Conveyor. */
function isCarried(game: Game): boolean {
  const { conveyor, pull, slide, status } = getSnapshot(game);
  return status === GAME_STATUS.PLAYING && (pull ?? slide ?? conveyor) !== undefined;
}

/** Runs Ticks with no input until nothing is carrying the Guy. */
function gameToGameAfterCarry(game: Game): Game {
  let current = game;
  while (isCarried(current)) {
    current = advanceGame(current, null);
  }
  return current;
}

/**
 * Holds each move's direction for TICKS_PER_MOVE Ticks, then lets any pull, slide or Conveyor
 * ride it began run out. A letter can take the Guy more than one Tile: a step onto a Conveyor is quicker
 * than a walked one, so a letter held across it can step him on and then off sideways.
 */
function replayMoves(levelText: string, movesText: string, timerMode: TimerMode): Game {
  return [...movesText.replace(/\s/g, '')].reduce(
    (game, char) =>
      gameToGameAfterCarry(
        moveCharToTicks(char).reduce(
          (current, { direction, isUsePressed }) => advanceGame(current, direction, isUsePressed),
          game
        )
      ),
    createGame(levelText, timerMode)
  );
}

describe('the shipped Level Sequence', () => {
  it('numbers the Level files 1, 2, 3 and so on, with no repeats or gaps', () => {
    const numbers = SHIPPED_LEVELS.map((level) => level.levelNumber);

    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
  });

  it('plays the Level files in order of number', () => {
    expect(LEVEL_SEQUENCE_TEXTS).toEqual(SHIPPED_LEVELS.map((level) => level.levelText));
  });

  it('stores an input script beside every Level file, and none without one', () => {
    const scriptPaths = Object.keys(LEVEL_TEXT_BY_PATH).map((path) =>
      path.replace(/\.txt$/, '.moves.txt')
    );

    expect(Object.keys(MOVES_TEXT_BY_PATH).sort()).toEqual(scriptPaths.sort());
  });

  it('parses every Level', () => {
    for (const levelText of LEVEL_SEQUENCE_TEXTS) {
      expect(() => createGame(levelText)).not.toThrow();
    }
  });

  it('gives no two Levels the same Level Code, ignoring letter case', () => {
    const codes = LEVEL_SEQUENCE_TEXTS.map((text) => levelTextToLevel(text).code.toUpperCase());

    expect(new Set(codes).size).toBe(codes.length);
  });

  describe.each(SHIPPED_LEVELS)('Level $levelNumber', ({ levelText, movesText }) => {
    it.each(Object.values(TIMER_MODE))('is completed by its input script in %s mode', (mode) => {
      const game = replayMoves(levelText, movesText, mode);

      expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
    });
  });
});
