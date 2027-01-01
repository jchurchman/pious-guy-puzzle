export interface Position {
  readonly x: number;
  readonly y: number;
}

/** One move between neighbouring Tiles. */
export interface Move {
  readonly from: Position;
  readonly to: Position;
}
