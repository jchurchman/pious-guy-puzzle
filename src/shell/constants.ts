import { DIRECTION, GEAR, KEY_COLOR, TILE, TOOL } from 'src/constants';
import type { Direction } from 'src/types/direction';
import type { Gear, KeyColor, Tool } from 'src/types/keys';
import type { Tile } from 'src/types/tiles';

/** Width and height of every sprite, and of a Tile on the canvas. */
export const TILE_SIZE_PX = 32;

/** Where a sprite sits in sprites.png, counted in sprites from the top left. */
export interface Sprite {
  readonly column: number;
  readonly row: number;
}

/** Shown on the Tile and in the panel. */
export const KEY_SPRITE: Readonly<Record<KeyColor, Sprite>> = {
  [KEY_COLOR.BLUE]: { column: 1, row: 2 },
  [KEY_COLOR.GREEN]: { column: 3, row: 2 },
  [KEY_COLOR.RED]: { column: 0, row: 2 },
  [KEY_COLOR.YELLOW]: { column: 2, row: 2 },
};

/** Shown on the Tile and in the panel. */
export const GEAR_SPRITE: Readonly<Record<Gear, Sprite>> = {
  [GEAR.CONVEYOR]: { column: 0, row: 6 },
  [GEAR.ICE]: { column: 1, row: 6 },
  [GEAR.LAVA]: { column: 5, row: 9 },
  [GEAR.WATER]: { column: 4, row: 2 },
};

/** Shown on the Tile and in the panel. */
export const TOOL_SPRITE: Readonly<Record<Tool, Sprite>> = {
  [TOOL.GRAPPLING_HOOK]: { column: 2, row: 6 },
  [TOOL.SLEDGEHAMMER]: { column: 5, row: 2 },
};

/** Objects and Doors have see-through backgrounds, to be drawn over Stone Floor. */
export const TILE_SPRITE: Readonly<Record<Tile, Sprite>> = {
  [TILE.COLLECTIBLE]: { column: 4, row: 1 },
  [TILE.CONVEYOR_DOWN]: { column: 1, row: 5 },
  [TILE.CONVEYOR_GEAR]: GEAR_SPRITE.conveyor,
  [TILE.CONVEYOR_LEFT]: { column: 2, row: 5 },
  [TILE.CONVEYOR_RIGHT]: { column: 3, row: 5 },
  [TILE.CONVEYOR_UP]: { column: 0, row: 5 },
  [TILE.DIRT_FLOOR]: { column: 2, row: 0 },
  [TILE.DOOR_BLUE]: { column: 1, row: 3 },
  [TILE.DOOR_GREEN]: { column: 3, row: 3 },
  [TILE.DOOR_RED]: { column: 0, row: 3 },
  [TILE.DOOR_YELLOW]: { column: 2, row: 3 },
  [TILE.EXIT]: { column: 2, row: 1 },
  [TILE.FRACTURED_WALL]: { column: 5, row: 0 },
  [TILE.GATE]: { column: 3, row: 1 },
  [TILE.GRAPPLING_HOOK]: TOOL_SPRITE['grappling-hook'],
  [TILE.GRAVEL]: { column: 4, row: 0 },
  [TILE.HINT]: { column: 5, row: 1 },
  [TILE.ICE]: { column: 4, row: 5 },
  [TILE.ICE_CORNER_BOTTOM_LEFT]: { column: 3, row: 9 },
  [TILE.ICE_CORNER_BOTTOM_RIGHT]: { column: 4, row: 9 },
  [TILE.ICE_CORNER_TOP_LEFT]: { column: 1, row: 9 },
  [TILE.ICE_CORNER_TOP_RIGHT]: { column: 2, row: 9 },
  [TILE.ICE_GEAR]: GEAR_SPRITE.ice,
  [TILE.KEY_BLUE]: KEY_SPRITE.blue,
  [TILE.KEY_GREEN]: KEY_SPRITE.green,
  [TILE.KEY_RED]: KEY_SPRITE.red,
  [TILE.KEY_YELLOW]: KEY_SPRITE.yellow,
  [TILE.LAVA]: { column: 1, row: 1 },
  [TILE.LAVA_GEAR]: GEAR_SPRITE.lava,
  [TILE.SLEDGEHAMMER]: TOOL_SPRITE.sledgehammer,
  [TILE.STONE_FLOOR]: { column: 0, row: 0 },
  [TILE.VOID]: { column: 5, row: 5 },
  [TILE.WALL]: { column: 1, row: 0 },
  [TILE.WATER]: { column: 0, row: 1 },
  [TILE.WATER_GEAR]: GEAR_SPRITE.water,
};

export const DIRT_BLOCK_SPRITE: Sprite = { column: 3, row: 0 };

/** The Guy by the direction he faces; down is toward the Player. */
export const GUY_SPRITE: Readonly<Record<Direction, Sprite>> = {
  [DIRECTION.DOWN]: { column: 4, row: 3 },
  [DIRECTION.LEFT]: { column: 0, row: 4 },
  [DIRECTION.RIGHT]: { column: 1, row: 4 },
  [DIRECTION.UP]: { column: 5, row: 3 },
};

/** The Guy crossing Water in his Water Gear. */
export const GUY_ON_WATER_SPRITE: Readonly<Record<Direction, Sprite>> = {
  [DIRECTION.DOWN]: { column: 2, row: 4 },
  [DIRECTION.LEFT]: { column: 4, row: 4 },
  [DIRECTION.RIGHT]: { column: 5, row: 4 },
  [DIRECTION.UP]: { column: 3, row: 4 },
};

/** The Guy crossing Lava in his Lava Gear. */
export const GUY_ON_LAVA_SPRITE: Readonly<Record<Direction, Sprite>> = {
  [DIRECTION.DOWN]: { column: 0, row: 10 },
  [DIRECTION.LEFT]: { column: 2, row: 10 },
  [DIRECTION.RIGHT]: { column: 3, row: 10 },
  [DIRECTION.UP]: { column: 1, row: 10 },
};
