import type { Direction } from './direction';
import type { Position } from './position';

/** The Grappling Hook drawing the Guy one way, up to the Tile the pull ends on. */
export interface Pull {
  readonly direction: Direction;
  readonly to: Position;
}
