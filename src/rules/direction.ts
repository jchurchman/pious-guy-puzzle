import { DIRECTION } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Position } from 'src/types/position';

const STEP_BY_DIRECTION: Readonly<Record<Direction, Position>> = {
  [DIRECTION.DOWN]: { x: 0, y: 1 },
  [DIRECTION.LEFT]: { x: -1, y: 0 },
  [DIRECTION.RIGHT]: { x: 1, y: 0 },
  [DIRECTION.UP]: { x: 0, y: -1 },
};

const OPPOSITE_DIRECTION: Readonly<Record<Direction, Direction>> = {
  [DIRECTION.DOWN]: DIRECTION.UP,
  [DIRECTION.LEFT]: DIRECTION.RIGHT,
  [DIRECTION.RIGHT]: DIRECTION.LEFT,
  [DIRECTION.UP]: DIRECTION.DOWN,
};

export function directionToOpposite(direction: Direction): Direction {
  return OPPOSITE_DIRECTION[direction];
}

export function positionToNeighbour(position: Position, direction: Direction): Position {
  const step = STEP_BY_DIRECTION[direction];
  return { x: position.x + step.x, y: position.y + step.y };
}
