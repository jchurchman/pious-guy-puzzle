import type { ValueOf } from 'src/types/utility';

import type { Position } from './position';

/* eslint-disable perfectionist/sort-objects */
export const DIRECTION = {
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
} as const;
/* eslint-enable perfectionist/sort-objects */

export type Direction = ValueOf<typeof DIRECTION>;

const STEP_BY_DIRECTION: Readonly<Record<Direction, Position>> = {
  [DIRECTION.DOWN]: { x: 0, y: 1 },
  [DIRECTION.LEFT]: { x: -1, y: 0 },
  [DIRECTION.RIGHT]: { x: 1, y: 0 },
  [DIRECTION.UP]: { x: 0, y: -1 },
};

/** The Position one Tile away in the given direction. */
export function positionToNeighbour(position: Position, direction: Direction): Position {
  const step = STEP_BY_DIRECTION[direction];
  return { x: position.x + step.x, y: position.y + step.y };
}
