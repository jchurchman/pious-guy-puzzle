export const DEATH_REASON = {
  BURNED: 'burned',
  DROWNED: 'drowned',
  FELL: 'fell',
  OUT_OF_TIME: 'out-of-time',
} as const;

/* eslint-disable perfectionist/sort-objects */
export const DIRECTION = {
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
} as const;
/* eslint-enable perfectionist/sort-objects */

/** Width and height, in Tiles, of the Viewport plus the Fog ringed around it. */
export const FOG_SIZE = 11;

export const GAME_STATUS = {
  COMPLETE: 'complete',
  DEAD: 'dead',
  NOT_STARTED: 'not-started',
  PLAYING: 'playing',
} as const;

/** Each Gear lets the Guy walk on one kind of ground for the rest of the Level. */
export const GEAR = {
  CONVEYOR: 'conveyor',
  ICE: 'ice',
  LAVA: 'lava',
  WATER: 'water',
} as const;

/* eslint-disable perfectionist/sort-objects */
export const KEY_COLOR = {
  RED: 'red',
  BLUE: 'blue',
  YELLOW: 'yellow',
  GREEN: 'green',
} as const;
/* eslint-enable perfectionist/sort-objects */

export const LEVEL_AFTER = {
  NEXT_LEVEL: 'next-level',
  SEQUENCE_COMPLETE: 'sequence-complete',
} as const;

/** Holding a direction moves the Guy at most one Tile per this many Ticks. */
export const TICKS_PER_MOVE = 4;

/** A Guy sliding on Ice or carried by a Conveyor moves one Tile per this many Ticks. */
export const TICKS_PER_SLIDE = 2;

export const TICKS_PER_SECOND = 20;

export const TILE = {
  COLLECTIBLE: 'collectible',
  CONVEYOR_DOWN: 'conveyor-down',
  CONVEYOR_GEAR: 'conveyor-gear',
  CONVEYOR_LEFT: 'conveyor-left',
  CONVEYOR_RIGHT: 'conveyor-right',
  CONVEYOR_UP: 'conveyor-up',
  DIRT_FLOOR: 'dirt-floor',
  DOOR_BLUE: 'door-blue',
  DOOR_GREEN: 'door-green',
  DOOR_RED: 'door-red',
  DOOR_YELLOW: 'door-yellow',
  EXIT: 'exit',
  FRACTURED_WALL: 'fractured-wall',
  GATE: 'gate',
  GRAPPLING_HOOK: 'grappling-hook',
  GRAVEL: 'gravel',
  HINT: 'hint',
  ICE: 'ice',
  ICE_CORNER_BOTTOM_LEFT: 'ice-corner-bottom-left',
  ICE_CORNER_BOTTOM_RIGHT: 'ice-corner-bottom-right',
  ICE_CORNER_TOP_LEFT: 'ice-corner-top-left',
  ICE_CORNER_TOP_RIGHT: 'ice-corner-top-right',
  ICE_GEAR: 'ice-gear',
  KEY_BLUE: 'key-blue',
  KEY_GREEN: 'key-green',
  KEY_RED: 'key-red',
  KEY_YELLOW: 'key-yellow',
  LAVA: 'lava',
  LAVA_GEAR: 'lava-gear',
  SLEDGEHAMMER: 'sledgehammer',
  STONE_FLOOR: 'stone-floor',
  VOID: 'void',
  WALL: 'wall',
  WATER: 'water',
  WATER_GEAR: 'water-gear',
} as const;

/** How time works in every Level: counting up with no limit, or down from the Time Limit. */
export const TIMER_MODE = {
  CASUAL: 'casual',
  COUNTDOWN: 'countdown',
} as const;

/** What the Guy uses on purpose, in the order the Use key selects them. */
/* eslint-disable perfectionist/sort-objects */
export const TOOL = {
  SLEDGEHAMMER: 'sledgehammer',
  GRAPPLING_HOOK: 'grappling-hook',
} as const;
/* eslint-enable perfectionist/sort-objects */

export const VISIBILITY = {
  FOG: 'fog',
  OUTSIDE: 'outside',
  VIEWPORT: 'viewport',
} as const;
