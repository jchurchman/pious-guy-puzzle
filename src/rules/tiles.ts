import type { ValueOf } from 'src/types/utility';

export const TILE = {
  WALL: 'wall',
  FLOOR: 'floor',
  EXIT: 'exit',
  COLLECTIBLE: 'collectible',
  GATE: 'gate',
} as const;

export type Tile = ValueOf<typeof TILE>;

export const GUY_START_CHAR = '@';

/** The Level-file legend: one character per Tile. The Guy starts on floor. */
const TILE_BY_CHAR: Readonly<Record<string, Tile>> = {
  '#': TILE.WALL,
  '.': TILE.FLOOR,
  [GUY_START_CHAR]: TILE.FLOOR,
  E: TILE.EXIT,
  '*': TILE.COLLECTIBLE,
  '=': TILE.GATE,
};

/** Returns undefined for a character the legend does not define. */
export function charToTile(char: string): Tile | undefined {
  return TILE_BY_CHAR[char];
}
