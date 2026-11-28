import type { ValueOf } from 'src/types/utility';

export const TILE = {
  WALL: 'wall',
  FLOOR: 'floor',
  EXIT: 'exit',
} as const;

export type Tile = ValueOf<typeof TILE>;

export const GUY_START_CHAR = '@';

/** The Level-file legend: one character per Tile. The Guy starts on floor. */
const TILE_BY_CHAR: Readonly<Record<string, Tile>> = {
  '#': TILE.WALL,
  '.': TILE.FLOOR,
  [GUY_START_CHAR]: TILE.FLOOR,
  E: TILE.EXIT,
};

export function charToTile(char: string): Tile {
  const tile = TILE_BY_CHAR[char];
  if (tile === undefined) {
    throw new Error(`Unknown Tile character "${char}"`);
  }
  return tile;
}
