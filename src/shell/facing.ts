import { DIRECTION, TICKS_PER_MOVE, TICKS_PER_SLIDE } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Position } from 'src/types/position';

/** Ticks after a move, or a blocked try at one, ends before the Guy turns back to the Player. */
const REST_DELAY_TICKS = 4;

const RESTING_DIRECTION = DIRECTION.DOWN;

/** Which way the Guy is drawn. Only for show: the rules don't know about it. */
export interface Facing {
  readonly direction: Direction;
  /** Whole Ticks run since the Guy last moved or tried to: until a move's worth, he can't turn. */
  readonly ticksSinceTry: number;
  /** Whole Ticks run since he last turned or faced a move, after which he rests. */
  readonly ticksSinceTurn: number;
}

export function createFacing(): Facing {
  return {
    direction: RESTING_DIRECTION,
    ticksSinceTry: TICKS_PER_MOVE,
    ticksSinceTurn: TICKS_PER_MOVE,
  };
}

/**
 * Call once per Tick with the direction given to the rules, or null for none. The Guy turns when
 * the rules let him try a move, even a blocked one, so not while the last one is still running.
 */
export function advanceFacing(facing: Facing, direction: Direction | null): Facing {
  const ticksSinceTry = facing.ticksSinceTry + 1;
  const ticksSinceTurn = facing.ticksSinceTurn + 1;
  if (direction !== null && ticksSinceTry >= TICKS_PER_MOVE) {
    return { direction, ticksSinceTry: 0, ticksSinceTurn: 0 };
  }
  if (ticksSinceTurn >= TICKS_PER_MOVE + REST_DELAY_TICKS) {
    return { direction: RESTING_DIRECTION, ticksSinceTry, ticksSinceTurn };
  }
  return { ...facing, ticksSinceTry, ticksSinceTurn };
}

/**
 * Call instead of advanceFacing on a Tick when a Tool took the direction. He turns at once, and
 * since that costs no move, it leaves when he may next turn to walk as it was.
 */
export function advanceAimingFacing(facing: Facing, aim: Direction): Facing {
  return { direction: aim, ticksSinceTry: facing.ticksSinceTry + 1, ticksSinceTurn: 0 };
}

/** The direction of a one-Tile step. */
function stepToDirection(from: Position, to: Position): Direction {
  if (to.x !== from.x) {
    return to.x > from.x ? DIRECTION.RIGHT : DIRECTION.LEFT;
  }
  return to.y > from.y ? DIRECTION.DOWN : DIRECTION.UP;
}

/**
 * Call instead of advanceFacing on a Tick that began with the Guy sliding, with where he was and
 * is: he faces the way the slide takes him, whatever is held, and can turn as soon as he may walk.
 */
export function advanceSlidingFacing(facing: Facing, from: Position, to: Position): Facing {
  if (from.x === to.x && from.y === to.y) {
    return advanceFacing(facing, null);
  }
  return {
    direction: stepToDirection(from, to),
    ticksSinceTry: TICKS_PER_MOVE - TICKS_PER_SLIDE,
    ticksSinceTurn: TICKS_PER_MOVE - TICKS_PER_SLIDE,
  };
}
