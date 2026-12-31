import { DIRECTION, TICKS_PER_MOVE, TICKS_PER_SLIDE } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Position } from 'src/types/position';

/** Ticks after a move, or a blocked try at one, ends before the Guy turns back to the Player. */
const REST_DELAY_TICKS = 4;

const RESTING_DIRECTION = DIRECTION.DOWN;

/** Which way the Guy is drawn. Only for show: the rules don't know about it. */
export interface Facing {
  readonly direction: Direction;
  /** After aiming a Tool, which costs no move, the next try turns him at once. */
  readonly isFreeToTurn?: boolean;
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
  const canTurn = facing.isFreeToTurn === true || ticksSinceTry >= TICKS_PER_MOVE;
  if (direction !== null && canTurn) {
    return { direction, ticksSinceTry: 0 };
  }
  if (ticksSinceTry >= TICKS_PER_MOVE + REST_DELAY_TICKS) {
    return { direction: RESTING_DIRECTION, ticksSinceTry };
  }
  return { ...facing, ticksSinceTry };
}

/** Call instead of advanceFacing on a Tick when a Tool took the direction: he turns at once. */
export function advanceAimingFacing(aim: Direction): Facing {
  return { direction: aim, isFreeToTurn: true, ticksSinceTry: 0 };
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
  };
}
