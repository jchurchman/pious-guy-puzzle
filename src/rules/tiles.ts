import type { ValueOf } from 'src/types/utility';

import { KEY_COLOR, type KeyColor } from './keys';

export const TILE = {
  WALL: 'wall',
  FRACTURED_WALL: 'fractured-wall',
  STONE_FLOOR: 'stone-floor',
  DIRT_FLOOR: 'dirt-floor',
  GRAVEL: 'gravel',
  EXIT: 'exit',
  COLLECTIBLE: 'collectible',
  GATE: 'gate',
  WATER: 'water',
  WATER_GEAR: 'water-gear',
  DYNAMITE: 'dynamite',
  HINT: 'hint',
  KEY_RED: 'key-red',
  KEY_BLUE: 'key-blue',
  KEY_YELLOW: 'key-yellow',
  KEY_GREEN: 'key-green',
  DOOR_RED: 'door-red',
  DOOR_BLUE: 'door-blue',
  DOOR_YELLOW: 'door-yellow',
  DOOR_GREEN: 'door-green',
} as const;

export type Tile = ValueOf<typeof TILE>;

export const GUY_START_CHAR = '@';

/** A Dirt Block sits on Stone Floor; the Level file can't place one on top of an object. */
export const DIRT_BLOCK_CHAR = '%';

/** A digit is a Hint Tile; the digit names the header's `hint <digit>:` message it shows. */
export const HINT_CHAR_PATTERN = /^[0-9]$/;

/** The Level-file legend: one character per Tile. The Guy and Dirt Blocks start on Stone Floor. */
const TILE_BY_CHAR: Readonly<Record<string, Tile>> = {
  '#': TILE.WALL,
  X: TILE.FRACTURED_WALL,
  '.': TILE.STONE_FLOOR,
  ':': TILE.DIRT_FLOOR,
  ',': TILE.GRAVEL,
  [GUY_START_CHAR]: TILE.STONE_FLOOR,
  [DIRT_BLOCK_CHAR]: TILE.STONE_FLOOR,
  E: TILE.EXIT,
  '*': TILE.COLLECTIBLE,
  '=': TILE.GATE,
  '~': TILE.WATER,
  '^': TILE.WATER_GEAR,
  '!': TILE.DYNAMITE,
  r: TILE.KEY_RED,
  b: TILE.KEY_BLUE,
  y: TILE.KEY_YELLOW,
  g: TILE.KEY_GREEN,
  R: TILE.DOOR_RED,
  B: TILE.DOOR_BLUE,
  Y: TILE.DOOR_YELLOW,
  G: TILE.DOOR_GREEN,
};

/** Returns undefined for a character the legend does not define. */
export function charToTile(char: string): Tile | undefined {
  return HINT_CHAR_PATTERN.test(char) ? TILE.HINT : TILE_BY_CHAR[char];
}

const KEY_COLOR_BY_KEY_TILE: Partial<Record<Tile, KeyColor>> = {
  [TILE.KEY_RED]: KEY_COLOR.RED,
  [TILE.KEY_BLUE]: KEY_COLOR.BLUE,
  [TILE.KEY_YELLOW]: KEY_COLOR.YELLOW,
  [TILE.KEY_GREEN]: KEY_COLOR.GREEN,
};

const KEY_COLOR_BY_DOOR_TILE: Partial<Record<Tile, KeyColor>> = {
  [TILE.DOOR_RED]: KEY_COLOR.RED,
  [TILE.DOOR_BLUE]: KEY_COLOR.BLUE,
  [TILE.DOOR_YELLOW]: KEY_COLOR.YELLOW,
  [TILE.DOOR_GREEN]: KEY_COLOR.GREEN,
};

/** The color of a Key Tile, or undefined for any other Tile. */
export function keyTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_KEY_TILE[tile];
}

/** The color of a Door Tile, or undefined for any other Tile. */
export function doorTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_DOOR_TILE[tile];
}
