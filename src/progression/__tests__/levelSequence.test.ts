import { describe, expect, it } from 'vitest';

import firstStepsMoves from 'levels/01-first-steps.moves.txt?raw';
import firstStepsText from 'levels/01-first-steps.txt?raw';
import gatheringMoves from 'levels/02-gathering.moves.txt?raw';
import gatheringText from 'levels/02-gathering.txt?raw';
import openDoorsMoves from 'levels/03-open-doors.moves.txt?raw';
import openDoorsText from 'levels/03-open-doors.txt?raw';
import deepWaterMoves from 'levels/04-deep-water.moves.txt?raw';
import deepWaterText from 'levels/04-deep-water.txt?raw';
import wholeRoadMoves from 'levels/05-the-whole-road.moves.txt?raw';
import wholeRoadText from 'levels/05-the-whole-road.txt?raw';
import movingEarthMoves from 'levels/06-moving-earth.moves.txt?raw';
import movingEarthText from 'levels/06-moving-earth.txt?raw';
import solidGroundMoves from 'levels/07-solid-ground.moves.txt?raw';
import solidGroundText from 'levels/07-solid-ground.txt?raw';
import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import { DIRECTION, type Direction } from 'src/rules/direction';
import {
  advanceGame,
  createGame,
  type Game,
  GAME_STATUS,
  getSnapshot,
  TICKS_PER_MOVE,
} from 'src/rules/game';
import { levelTextToLevel } from 'src/rules/level';
import { TIMER_MODE, type TimerMode } from 'src/rules/timerMode';

/** Every shipped Level, in Level Sequence order, with its stored completion input script. */
const SHIPPED_LEVELS = [
  { levelText: firstStepsText, movesText: firstStepsMoves },
  { levelText: gatheringText, movesText: gatheringMoves },
  { levelText: openDoorsText, movesText: openDoorsMoves },
  { levelText: deepWaterText, movesText: deepWaterMoves },
  { levelText: wholeRoadText, movesText: wholeRoadMoves },
  { levelText: movingEarthText, movesText: movingEarthMoves },
  { levelText: solidGroundText, movesText: solidGroundMoves },
];

/** An input script is one letter per move (see levels/README.md); whitespace is ignored. */
const DIRECTION_BY_MOVE_CHAR: Readonly<Record<string, Direction>> = {
  U: DIRECTION.UP,
  D: DIRECTION.DOWN,
  L: DIRECTION.LEFT,
  R: DIRECTION.RIGHT,
};

function movesTextToDirections(movesText: string): Direction[] {
  return [...movesText.replace(/\s/g, '')].map((char) => {
    const direction = DIRECTION_BY_MOVE_CHAR[char];
    if (direction === undefined) {
      throw new Error(`unknown move "${char}" in an input script`);
    }
    return direction;
  });
}

/** Holds each move's direction for TICKS_PER_MOVE Ticks, so each letter is one Tile's step. */
function replayMoves(levelText: string, movesText: string, timerMode: TimerMode): Game {
  let game = createGame(levelText, timerMode);
  for (const direction of movesTextToDirections(movesText)) {
    for (let tick = 0; tick < TICKS_PER_MOVE; tick += 1) {
      game = advanceGame(game, direction);
    }
  }
  return game;
}

describe('the shipped Level Sequence', () => {
  it('ships every Level with a stored input script', () => {
    expect(LEVEL_SEQUENCE_TEXTS).toEqual(SHIPPED_LEVELS.map((level) => level.levelText));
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

  describe.each(SHIPPED_LEVELS.map((level, index) => ({ levelNumber: index + 1, ...level })))(
    'Level $levelNumber',
    ({ levelText, movesText }) => {
      it.each(Object.values(TIMER_MODE))('is completed by its input script in %s mode', (mode) => {
        const game = replayMoves(levelText, movesText, mode);

        expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
      });
    },
  );
});
