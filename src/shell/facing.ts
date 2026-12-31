import { DIRECTION, GAME_STATUS, TICKS_PER_MOVE, TICKS_PER_SLIDE } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Snapshot } from 'src/types/game';
import type { Position } from 'src/types/position';

/** Ticks after a move, or a blocked try at one, ends before the Guy turns back to the Player. */
const REST_DELAY_TICKS = 4;

const RESTING_DIRECTION = DIRECTION.DOWN;

/** Which way the Guy is drawn. Only for show: the rules don't know about it. */
export interface Facing {
  readonly direction: Direction;
  /** Whole Ticks run since the Guy last moved or tried to. */
  readonly ticksSinceTry: number;
}

export function createFacing(): Facing {
  return { direction: RESTING_DIRECTION, ticksSinceTry: TICKS_PER_MOVE };
}

/**
 * Call once per Tick with the direction given to the rules, or null for none. The Guy turns when
 * the rules let him try a move, even a blocked one, so not while the last one is still running.
 */
export function advanceFacing(facing: Facing, direction: Direction | null): Facing {
  const ticksSinceTry = facing.ticksSinceTry + 1;
  if (direction !== null && ticksSinceTry >= TICKS_PER_MOVE) {
    return { direction, ticksSinceTry: 0 };
  }
  if (ticksSinceTry >= TICKS_PER_MOVE + REST_DELAY_TICKS) {
    return { direction: RESTING_DIRECTION, ticksSinceTry };
  }
  return { ...facing, ticksSinceTry };
}

/** The direction of a one-Tile step. */
function stepToDirection(from: Position, to: Position): Direction {
  if (to.x !== from.x) {
    return to.x > from.x ? DIRECTION.RIGHT : DIRECTION.LEFT;
  }
  return to.y > from.y ? DIRECTION.DOWN : DIRECTION.UP;
}

/**
 * Call once per Tick with the Snapshots before and after it and the direction given to the rules.
 * A Guy who stepped faces the way he went, and can turn as soon as that step lets him move again.
 * While Ice or a Conveyor carries him, what is held doesn't turn him.
 */
export function advanceFacingAfterTick(
  facing: Facing,
  before: Snapshot,
  after: Snapshot,
  direction: Direction | null
): Facing {
  const isCarried = before.slide !== undefined || before.conveyor !== undefined;
  if (before.guy.x === after.guy.x && before.guy.y === after.guy.y) {
    const isIgnored = isCarried || before.status === GAME_STATUS.COMPLETE;
    return advanceFacing(facing, isIgnored ? null : direction);
  }
  const step = stepToDirection(before.guy, after.guy);
  const isCarriedStep = before.slide !== undefined || before.conveyor === step;
  return {
    direction: step,
    ticksSinceTry: isCarriedStep ? TICKS_PER_MOVE - TICKS_PER_SLIDE : 0,
  };
}
