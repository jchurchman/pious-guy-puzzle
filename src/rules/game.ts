import type { ValueOf } from 'src/types/utility';

import { DEATH_REASON, type DeathReason } from './death';
import { DIRECTION, type Direction, positionToNeighbour } from './direction';
import {
  createInventory,
  GEAR,
  getKeyCount,
  hasGear,
  type Inventory,
  inventoryToInventoryWithDynamiteChange,
  inventoryToInventoryWithGear,
  inventoryToInventoryWithKeyChange,
} from './keys';
import { type Hint, levelTextToLevel } from './level';
import type { Position } from './position';
import { doorTileToKeyColor, keyTileToKeyColor, TILE, type Tile } from './tiles';
import { TIMER_MODE, type TimerMode } from './timerMode';
import { getVision, type Visibility } from './vision';

export const TICKS_PER_SECOND = 20;

/** Holding a direction moves the Guy at most one Tile per this many Ticks. */
export const TICKS_PER_MOVE = 4;

export const GAME_STATUS = {
  NOT_STARTED: 'not-started',
  PLAYING: 'playing',
  COMPLETE: 'complete',
  DEAD: 'dead',
} as const;

export type GameStatus = ValueOf<typeof GAME_STATUS>;

export interface Game {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
  readonly status: GameStatus;
  readonly deathReason: DeathReason | undefined;
  readonly levelName: string | undefined;
  readonly inventory: Inventory;
  readonly hints: readonly Hint[];
  /** Each Dirt Block's position, in grid order at the start; a block sunk in Water drops out. */
  readonly dirtBlocks: readonly Position[];
  /** Ticks left before the Guy may move again; 0 means he may move this Tick. */
  readonly moveCooldown: number;
  /** Ticks that have passed since the Level was Started, counting the Tick that Started it. */
  readonly elapsedTicks: number;
  readonly timerMode: TimerMode;
  /** The Level's Time Limit in Ticks, which Countdown mode counts down from. */
  readonly timeLimitTicks: number;
}

/** A read-only view of a game, for the shell to draw and tests to assert on. */
export interface Snapshot {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
  readonly status: GameStatus;
  /** Why the Guy died, while status is DEAD; undefined otherwise. */
  readonly deathReason: DeathReason | undefined;
  /** The Level's optional name from its file; undefined when it has none. */
  readonly levelName: string | undefined;
  /** How many Collectibles are left in the Level for the Guy to collect. */
  readonly collectiblesNeeded: number;
  /** The Keys the Guy carries, counted by color. */
  readonly inventory: Inventory;
  /** The message of the Hint Tile the Guy stands on; undefined when he is on none. */
  readonly hint: string | undefined;
  /**
   * Each Dirt Block's position; a block sunk in Water drops out. The Tiles under a
   * block read as Stone Floor: any object there is hidden until the block is pushed off.
   */
  readonly dirtBlocks: readonly Position[];
  /** Which of the FOG_SIZE × FOG_SIZE positions centered on the Guy are Viewport, Fog or outside. */
  readonly vision: readonly (readonly Visibility[])[];
  /** Ticks that have passed since the Level was Started; 0 before then. */
  readonly elapsedTicks: number;
  /** Countdown mode only: Ticks left of the Time Limit; undefined in Casual mode. */
  readonly remainingTicks: number | undefined;
}

export function createGame(levelText: string, timerMode: TimerMode = TIMER_MODE.CASUAL): Game {
  const level = levelTextToLevel(levelText);
  return {
    tiles: level.tiles,
    guy: level.guyStart,
    status: GAME_STATUS.NOT_STARTED,
    deathReason: undefined,
    levelName: level.name,
    inventory: createInventory(),
    hints: level.hints,
    dirtBlocks: level.dirtBlocks,
    moveCooldown: 0,
    elapsedTicks: 0,
    timerMode,
    timeLimitTicks: level.timeLimitSeconds * TICKS_PER_SECOND,
  };
}

/** The Tile at a position, or undefined outside the Level's grid. */
function getTileAt(game: Game, position: Position): Tile | undefined {
  return game.tiles[position.y]?.[position.x];
}

/**
 * Whether the Guy may enter a Tile: not a wall or Fractured Wall, not a Door unless he carries a Key of its color,
 * and not the Gate while Collectibles remain.
 */
function isEnterable(game: Game, tile: Tile): boolean {
  if (tile === TILE.WALL || tile === TILE.FRACTURED_WALL) {
    return false;
  }
  const doorColor = doorTileToKeyColor(tile);
  if (doorColor !== undefined) {
    return getKeyCount(game.inventory, doorColor) > 0;
  }
  return tile !== TILE.GATE || countCollectibles(game.tiles) === 0;
}

/** An object lying on Stone Floor: a Collectible, Key, Gear, Dynamite or Hint Tile. */
function isObjectOnStoneFloor(tile: Tile): boolean {
  return (
    tile === TILE.COLLECTIBLE ||
    tile === TILE.WATER_GEAR ||
    tile === TILE.DYNAMITE ||
    tile === TILE.HINT ||
    keyTileToKeyColor(tile) !== undefined
  );
}

/**
 * The Tile the Guy leaves behind on entering a Tile: Stone Floor, if he picked it up, opened it
 * or stepped on Dirt Floor.
 */
function tileToTileAfterEntering(tile: Tile): Tile {
  const becomesStoneFloor =
    tile === TILE.DIRT_FLOOR ||
    tile === TILE.COLLECTIBLE ||
    tile === TILE.GATE ||
    tile === TILE.WATER_GEAR ||
    tile === TILE.DYNAMITE ||
    keyTileToKeyColor(tile) !== undefined ||
    doorTileToKeyColor(tile) !== undefined;
  return becomesStoneFloor ? TILE.STONE_FLOOR : tile;
}

/**
 * The Inventory after the Guy enters a Tile: one Key more for a Key, one fewer for a Door, the
 * Gear for a Gear Tile, and one stick more for Dynamite.
 */
function inventoryToInventoryAfterEntering(inventory: Inventory, tile: Tile): Inventory {
  if (tile === TILE.WATER_GEAR) {
    return inventoryToInventoryWithGear(inventory, GEAR.WATER);
  }
  if (tile === TILE.DYNAMITE) {
    return inventoryToInventoryWithDynamiteChange(inventory, 1);
  }
  const keyColor = keyTileToKeyColor(tile);
  if (keyColor !== undefined) {
    return inventoryToInventoryWithKeyChange(inventory, keyColor, 1);
  }
  const doorColor = doorTileToKeyColor(tile);
  if (doorColor !== undefined) {
    return inventoryToInventoryWithKeyChange(inventory, doorColor, -1);
  }
  return inventory;
}

function replaceTileAt(tiles: Game['tiles'], position: Position, tile: Tile): Game['tiles'] {
  return tiles.map((row, y) =>
    y === position.y ? row.map((current, x) => (x === position.x ? tile : current)) : row,
  );
}

function countCollectibles(tiles: Game['tiles']): number {
  return tiles.flat().filter((tile) => tile === TILE.COLLECTIBLE).length;
}

/**
 * Moves the Guy one Tile, unless a wall, a locked Door, the closed Gate or the Level's edge is in
 * the way. Either way the move is spent: he waits out TICKS_PER_MOVE before he can try again.
 */
function moveGuy(game: Game, direction: Direction): Game {
  const target = positionToNeighbour(game.guy, direction);
  const targetTile = getTileAt(game, target);
  const spent = { ...game, moveCooldown: TICKS_PER_MOVE - 1 };
  if (targetTile === undefined || !isEnterable(game, targetTile)) {
    return spent;
  }
  const pushed = gameToGameAfterPush(spent, target, direction);
  if (pushed === undefined) {
    return spent;
  }
  const tiles = replaceTileAt(pushed.tiles, target, tileToTileAfterEntering(targetTile));
  const inventory = inventoryToInventoryAfterEntering(game.inventory, targetTile);
  return gameToGameAfterEntering({ ...pushed, guy: target, tiles, inventory }, targetTile);
}

function isSamePosition(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}

function hasDirtBlockAt(game: Game, position: Position): boolean {
  return game.dirtBlocks.some((block) => isSamePosition(block, position));
}

/**
 * Whether a Dirt Block may be pushed onto a position: Stone Floor, or Stone Floor holding an
 * object, with no other Dirt Block on it.
 */
function canDirtBlockEnter(game: Game, position: Position): boolean {
  const tile = getTileAt(game, position);
  return (
    tile !== undefined &&
    (tile === TILE.STONE_FLOOR || isObjectOnStoneFloor(tile)) &&
    !hasDirtBlockAt(game, position)
  );
}

/**
 * The game after the Guy pushes whatever Dirt Block is at a position one Tile on: unchanged if
 * there is none, undefined if the block is stopped. A block pushed into Water sinks, filling it
 * with Dirt Floor.
 */
function gameToGameAfterPush(
  game: Game,
  position: Position,
  direction: Direction,
): Game | undefined {
  if (!hasDirtBlockAt(game, position)) {
    return game;
  }
  const beyond = positionToNeighbour(position, direction);
  if (getTileAt(game, beyond) === TILE.WATER) {
    return {
      ...game,
      tiles: replaceTileAt(game.tiles, beyond, TILE.DIRT_FLOOR),
      dirtBlocks: game.dirtBlocks.filter((block) => !isSamePosition(block, position)),
    };
  }
  if (!canDirtBlockEnter(game, beyond)) {
    return undefined;
  }
  const dirtBlocks = game.dirtBlocks.map((block) =>
    isSamePosition(block, position) ? beyond : block,
  );
  return { ...game, dirtBlocks };
}

/** Entering the Exit completes the Level; entering Water without Water Gear drowns the Guy. */
function gameToGameAfterEntering(game: Game, tile: Tile): Game {
  if (tile === TILE.EXIT) {
    return { ...game, status: GAME_STATUS.COMPLETE };
  }
  if (tile === TILE.WATER && !hasGear(game.inventory, GEAR.WATER)) {
    return { ...game, status: GAME_STATUS.DEAD, deathReason: DEATH_REASON.DROWNED };
  }
  return game;
}

/**
 * Steps the game one Tick, given the direction held during that Tick (or null for none) and
 * whether the Use key was pressed. A Tool is used where the Guy stands before he moves, and costs
 * no move.
 */
export function advanceGame(
  game: Game,
  direction: Direction | null,
  isUsePressed: boolean = false,
): Game {
  if (game.status === GAME_STATUS.COMPLETE || game.status === GAME_STATUS.DEAD) {
    return game;
  }
  if (game.status === GAME_STATUS.NOT_STARTED && direction === null) {
    return game;
  }
  const playing = { ...game, status: GAME_STATUS.PLAYING, elapsedTicks: game.elapsedTicks + 1 };
  const used = isUsePressed ? gameToGameAfterUsingDynamite(playing) : playing;
  const moved =
    direction === null || used.moveCooldown > 0
      ? { ...used, moveCooldown: Math.max(0, used.moveCooldown - 1) }
      : moveGuy(used, direction);
  return gameToGameAfterTimeCheck(moved);
}

/** The positions up, down, left and right of a position. */
function getCardinalNeighbours(position: Position): Position[] {
  return Object.values(DIRECTION).map((direction) => positionToNeighbour(position, direction));
}

/**
 * Sets off a stick of Dynamite, if the Guy carries one and a Fractured Wall is up, down, left or
 * right of him: every such Fractured Wall turns to Gravel. Otherwise nothing happens.
 */
function gameToGameAfterUsingDynamite(game: Game): Game {
  const fracturedWalls = getCardinalNeighbours(game.guy).filter(
    (position) => getTileAt(game, position) === TILE.FRACTURED_WALL,
  );
  if (game.inventory.dynamite === 0 || fracturedWalls.length === 0) {
    return game;
  }
  return {
    ...game,
    tiles: fracturedWalls.reduce(
      (tiles, position) => replaceTileAt(tiles, position, TILE.GRAVEL),
      game.tiles,
    ),
    inventory: inventoryToInventoryWithDynamiteChange(game.inventory, -1),
  };
}

/**
 * In Countdown mode, the Guy dies out of time on the Tick the Time Limit runs out, unless that
 * Tick already completed the Level or killed him.
 */
function gameToGameAfterTimeCheck(game: Game): Game {
  const isOutOfTime =
    game.timerMode === TIMER_MODE.COUNTDOWN && game.elapsedTicks >= game.timeLimitTicks;
  if (!isOutOfTime || game.status !== GAME_STATUS.PLAYING) {
    return game;
  }
  return { ...game, status: GAME_STATUS.DEAD, deathReason: DEATH_REASON.OUT_OF_TIME };
}

/** Hint Tiles never change, so the Hint under the Guy is found by his position alone. */
function getHintAt(game: Game, position: Position): string | undefined {
  return game.hints.find((hint) => isSamePosition(hint.position, position))?.message;
}

/** The Tiles as the Player sees them: Stone Floor under every Dirt Block, hiding any object. */
function getTilesSeen(game: Game): Game['tiles'] {
  return game.dirtBlocks.reduce(
    (tiles, block) => replaceTileAt(tiles, block, TILE.STONE_FLOOR),
    game.tiles,
  );
}

export function getSnapshot(game: Game): Snapshot {
  return {
    tiles: getTilesSeen(game),
    guy: game.guy,
    status: game.status,
    deathReason: game.deathReason,
    levelName: game.levelName,
    collectiblesNeeded: countCollectibles(game.tiles),
    inventory: game.inventory,
    hint: getHintAt(game, game.guy),
    dirtBlocks: game.dirtBlocks,
    vision: getVision(game.tiles, game.guy),
    elapsedTicks: game.elapsedTicks,
    remainingTicks:
      game.timerMode === TIMER_MODE.COUNTDOWN ? game.timeLimitTicks - game.elapsedTicks : undefined,
  };
}
