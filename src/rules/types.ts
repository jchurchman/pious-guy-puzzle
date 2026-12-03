import type { Position } from 'src/types/position';

/** A Hint Tile's position and the message it shows while the Guy stands on it. */
export interface Hint {
  readonly message: string;
  readonly position: Position;
}
