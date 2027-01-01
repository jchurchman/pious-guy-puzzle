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
import breakingThroughMoves from 'levels/08-breaking-through.moves.txt?raw';
import breakingThroughText from 'levels/08-breaking-through.txt?raw';
import slipperySlopeMoves from 'levels/09-slippery-slope.moves.txt?raw';
import slipperySlopeText from 'levels/09-slippery-slope.txt?raw';
import roundTheBendMoves from 'levels/10-round-the-bend.moves.txt?raw';
import roundTheBendText from 'levels/10-round-the-bend.txt?raw';
import ratRaceMoves from 'levels/11-the-rat-race.moves.txt?raw';
import ratRaceText from 'levels/11-the-rat-race.txt?raw';
import theEdgeMoves from 'levels/12-the-edge.moves.txt?raw';
import theEdgeText from 'levels/12-the-edge.txt?raw';
import trialByFireMoves from 'levels/13-trial-by-fire.moves.txt?raw';
import trialByFireText from 'levels/13-trial-by-fire.txt?raw';
import { DIRECTION, GAME_STATUS, TICKS_PER_MOVE, TIMER_MODE } from 'src/constants';
import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import { advanceGame, createGame, type Game, getSnapshot } from 'src/rules/game';
import { levelTextToLevel } from 'src/rules/level';
import type { Direction } from 'src/types/direction';
import type { TimerMode } from 'src/types/timerMode';

/** Every shipped Level, in Level Sequence order, with its stored completion input script. */
const SHIPPED_LEVELS = [
  { levelText: firstStepsText, movesText: firstStepsMoves },
  { levelText: gatheringText, movesText: gatheringMoves },
  { levelText: openDoorsText, movesText: openDoorsMoves },
  { levelText: deepWaterText, movesText: deepWaterMoves },
  { levelText: wholeRoadText, movesText: wholeRoadMoves },
  { levelText: movingEarthText, movesText: movingEarthMoves },
  { levelText: solidGroundText, movesText: solidGroundMoves },
  { levelText: breakingThroughText, movesText: breakingThroughMoves },
  { levelText: slipperySlopeText, movesText: slipperySlopeMoves },
  { levelText: roundTheBendText, movesText: roundTheBendMoves },
  { levelText: ratRaceText, movesText: ratRaceMoves },
  { levelText: theEdgeText, movesText: theEdgeMoves },
  { levelText: trialByFireText, movesText: trialByFireMoves },
];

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

/** Whether the ground is taking the Guy somewhere: a slide on Ice, or a Conveyor. */
function isCarried(game: Game): boolean {
  const { conveyor, slide, status } = getSnapshot(game);
  return status === GAME_STATUS.PLAYING && (slide ?? conveyor) !== undefined;
}

/** Runs Ticks with no input until the ground is no longer carrying the Guy. */
function gameToGameAfterCarry(game: Game): Game {
  let current = game;
  while (isCarried(current)) {
    current = advanceGame(current, null);
  }
  return current;
}

/**
 * Holds each move's direction for TICKS_PER_MOVE Ticks, then lets any slide or Conveyor ride it
 * began run out. A letter can take the Guy more than one Tile: a step onto a Conveyor is quicker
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
    }
  );
});
