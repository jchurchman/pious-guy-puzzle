import { DIRECTION, TICKS_PER_MOVE } from 'src/constants';
import type { Direction } from 'src/types/direction';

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
