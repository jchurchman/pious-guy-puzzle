import type { ValueOf } from 'src/types/utility';

import { KEY_COLOR, type KeyColor } from './keys';

export const TILE = {
  COLLECTIBLE: 'collectible',
  DIRT_FLOOR: 'dirt-floor',
  DOOR_BLUE: 'door-blue',
  DOOR_GREEN: 'door-green',
  DOOR_RED: 'door-red',
  DOOR_YELLOW: 'door-yellow',
  DYNAMITE: 'dynamite',
  EXIT: 'exit',
  FRACTURED_WALL: 'fractured-wall',
  GATE: 'gate',
  GRAVEL: 'gravel',
  HINT: 'hint',
  KEY_BLUE: 'key-blue',
  KEY_GREEN: 'key-green',
  KEY_RED: 'key-red',
  KEY_YELLOW: 'key-yellow',
  STONE_FLOOR: 'stone-floor',
  WALL: 'wall',
  WATER: 'water',
  WATER_GEAR: 'water-gear',
} as const;

export type Tile = ValueOf<typeof TILE>;

export const GUY_START_CHAR = '@';

/** A Dirt Block sits on Stone Floor; the Level file can't place one on top of an object. */
export const DIRT_BLOCK_CHAR = '%';

/** A digit is a Hint Tile; the digit names the header's `hint <digit>:` message it shows. */
export const HINT_CHAR_PATTERN = /^[0-9]$/;

/** The Level-file legend: one character per Tile. The Guy and Dirt Blocks start on Stone Floor. */
const TILE_BY_CHAR: Readonly<Record<string, Tile>> = {
  ',': TILE.GRAVEL,
  ':': TILE.DIRT_FLOOR,
  '!': TILE.DYNAMITE,
  '.': TILE.STONE_FLOOR,
  '*': TILE.COLLECTIBLE,
  '#': TILE.WALL,
  '^': TILE.WATER_GEAR,
  '=': TILE.GATE,
  '~': TILE.WATER,
  b: TILE.KEY_BLUE,
  B: TILE.DOOR_BLUE,
  [DIRT_BLOCK_CHAR]: TILE.STONE_FLOOR,
  E: TILE.EXIT,
  g: TILE.KEY_GREEN,
  G: TILE.DOOR_GREEN,
  [GUY_START_CHAR]: TILE.STONE_FLOOR,
  r: TILE.KEY_RED,
  R: TILE.DOOR_RED,
  X: TILE.FRACTURED_WALL,
  y: TILE.KEY_YELLOW,
  Y: TILE.DOOR_YELLOW,
};

/** Returns undefined for a character the legend does not define. */
export function charToTile(char: string): Tile | undefined {
  return HINT_CHAR_PATTERN.test(char) ? TILE.HINT : TILE_BY_CHAR[char];
}

const KEY_COLOR_BY_KEY_TILE: Partial<Record<Tile, KeyColor>> = {
  [TILE.KEY_BLUE]: KEY_COLOR.BLUE,
  [TILE.KEY_GREEN]: KEY_COLOR.GREEN,
  [TILE.KEY_RED]: KEY_COLOR.RED,
  [TILE.KEY_YELLOW]: KEY_COLOR.YELLOW,
};

const KEY_COLOR_BY_DOOR_TILE: Partial<Record<Tile, KeyColor>> = {
  [TILE.DOOR_BLUE]: KEY_COLOR.BLUE,
  [TILE.DOOR_GREEN]: KEY_COLOR.GREEN,
  [TILE.DOOR_RED]: KEY_COLOR.RED,
  [TILE.DOOR_YELLOW]: KEY_COLOR.YELLOW,
};

/** The color of a Key Tile, or undefined for any other Tile. */
export function keyTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_KEY_TILE[tile];
}

/** The color of a Door Tile, or undefined for any other Tile. */
export function doorTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_DOOR_TILE[tile];
}
