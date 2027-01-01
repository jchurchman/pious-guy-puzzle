import { DIRECTION, GEAR, KEY_COLOR, TILE, TOOL } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Gear, KeyColor, Tool } from 'src/types/keys';
import type { Tile } from 'src/types/tiles';

import { DIRT_BLOCK_CHAR, GUY_START_CHAR, HINT_CHAR_PATTERN } from './constants';

/** The Level-file legend: one character per Tile. The Guy and Dirt Blocks start on Stone Floor. */
const TILE_BY_CHAR: Readonly<Record<string, Tile>> = {
  _: TILE.VOID,
  '-': TILE.ICE,
  ',': TILE.GRAVEL,
  ':': TILE.DIRT_FLOOR,
  '!': TILE.SLEDGEHAMMER,
  '.': TILE.STONE_FLOOR,
  '[': TILE.ICE_CORNER_TOP_LEFT,
  ']': TILE.ICE_CORNER_TOP_RIGHT,
  '{': TILE.ICE_CORNER_BOTTOM_LEFT,
  '}': TILE.ICE_CORNER_BOTTOM_RIGHT,
  '*': TILE.COLLECTIBLE,
  '&': TILE.LAVA,
  '#': TILE.WALL,
  '^': TILE.WATER_GEAR,
  '<': TILE.CONVEYOR_LEFT,
  '=': TILE.GATE,
  '>': TILE.CONVEYOR_RIGHT,
  '~': TILE.WATER,
  $: TILE.ICE_GEAR,
  A: TILE.CONVEYOR_UP,
  b: TILE.KEY_BLUE,
  B: TILE.DOOR_BLUE,
  [DIRT_BLOCK_CHAR]: TILE.STONE_FLOOR,
  E: TILE.EXIT,
  g: TILE.KEY_GREEN,
  G: TILE.DOOR_GREEN,
  [GUY_START_CHAR]: TILE.STONE_FLOOR,
  h: TILE.LAVA_GEAR,
  J: TILE.GRAPPLING_HOOK,
  r: TILE.KEY_RED,
  R: TILE.DOOR_RED,
  v: TILE.CONVEYOR_DOWN,
  w: TILE.CONVEYOR_GEAR,
  X: TILE.FRACTURED_WALL,
  y: TILE.KEY_YELLOW,
  Y: TILE.DOOR_YELLOW,
};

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

export function keyTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_KEY_TILE[tile];
}

export function doorTileToKeyColor(tile: Tile): KeyColor | undefined {
  return KEY_COLOR_BY_DOOR_TILE[tile];
}

const GEAR_BY_TILE: Partial<Record<Tile, Gear>> = {
  [TILE.CONVEYOR_GEAR]: GEAR.CONVEYOR,
  [TILE.ICE_GEAR]: GEAR.ICE,
  [TILE.LAVA_GEAR]: GEAR.LAVA,
  [TILE.WATER_GEAR]: GEAR.WATER,
};

/** The Gear a Tile holds, if it holds one. */
export function tileToGear(tile: Tile): Gear | undefined {
  return GEAR_BY_TILE[tile];
}

const TOOL_BY_TILE: Partial<Record<Tile, Tool>> = {
  [TILE.GRAPPLING_HOOK]: TOOL.GRAPPLING_HOOK,
  [TILE.SLEDGEHAMMER]: TOOL.SLEDGEHAMMER,
};

/** The Tool a Tile holds, if it holds one. */
export function tileToTool(tile: Tile): Tool | undefined {
  return TOOL_BY_TILE[tile];
}

/** An Ice Corner's two open sides, named by the way they face; its other two are braced. */
const OPEN_SIDES_BY_ICE_CORNER: Partial<Record<Tile, readonly [Direction, Direction]>> = {
  [TILE.ICE_CORNER_BOTTOM_LEFT]: [DIRECTION.UP, DIRECTION.RIGHT],
  [TILE.ICE_CORNER_BOTTOM_RIGHT]: [DIRECTION.UP, DIRECTION.LEFT],
  [TILE.ICE_CORNER_TOP_LEFT]: [DIRECTION.DOWN, DIRECTION.RIGHT],
  [TILE.ICE_CORNER_TOP_RIGHT]: [DIRECTION.DOWN, DIRECTION.LEFT],
};

/** The open sides of an Ice Corner, or undefined for any other Tile. */
export function iceCornerToOpenSides(tile: Tile): readonly [Direction, Direction] | undefined {
  return OPEN_SIDES_BY_ICE_CORNER[tile];
}

const DIRECTION_BY_CONVEYOR_TILE: Partial<Record<Tile, Direction>> = {
  [TILE.CONVEYOR_DOWN]: DIRECTION.DOWN,
  [TILE.CONVEYOR_LEFT]: DIRECTION.LEFT,
  [TILE.CONVEYOR_RIGHT]: DIRECTION.RIGHT,
  [TILE.CONVEYOR_UP]: DIRECTION.UP,
};

/** The way a Tile carries whoever is on it, if it is a Conveyor. */
export function conveyorTileToDirection(tile: Tile): Direction | undefined {
  return DIRECTION_BY_CONVEYOR_TILE[tile];
}
