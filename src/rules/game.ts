import type { ValueOf } from 'src/types/utility';

import { type Direction, positionToNeighbour } from './direction';
import {
  createInventory,
  getKeyCount,
  type Inventory,
  inventoryToInventoryWithKeyChange,
} from './keys';
import { levelTextToLevel } from './level';
import type { Position } from './position';
import { doorTileToKeyColor, keyTileToKeyColor, TILE, type Tile } from './tiles';
import { getVision, type Visibility } from './vision';

export const TICKS_PER_SECOND = 20;

/** Holding a direction moves the Guy at most one Tile per this many Ticks. */
export const TICKS_PER_MOVE = 4;

export const GAME_STATUS = {
  NOT_STARTED: 'not-started',
  PLAYING: 'playing',
  COMPLETE: 'complete',
} as const;

export type GameStatus = ValueOf<typeof GAME_STATUS>;

export interface Game {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
  readonly status: GameStatus;
  readonly levelName: string | undefined;
  readonly inventory: Inventory;
  /** Ticks left before the Guy may move again; 0 means he may move this Tick. */
  readonly moveCooldown: number;
}

/** A read-only view of a game, for the shell to draw and tests to assert on. */
export interface Snapshot {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
  readonly status: GameStatus;
  /** The Level's optional name from its file; undefined when it has none. */
  readonly levelName: string | undefined;
  /** How many Collectibles are left in the Level for the Guy to collect. */
  readonly collectiblesNeeded: number;
  /** The Keys the Guy carries, counted by color. */
  readonly inventory: Inventory;
  /** Which of the FOG_SIZE × FOG_SIZE positions centered on the Guy are Viewport, Fog or outside. */
  readonly vision: readonly (readonly Visibility[])[];
}

export function createGame(levelText: string): Game {
  const level = levelTextToLevel(levelText);
  return {
    tiles: level.tiles,
    guy: level.guyStart,
    status: GAME_STATUS.NOT_STARTED,
    levelName: level.name,
    inventory: createInventory(),
    moveCooldown: 0,
  };
}

/** The Tile at a position, or undefined outside the Level's grid. */
function getTileAt(game: Game, position: Position): Tile | undefined {
  return game.tiles[position.y]?.[position.x];
}

/**
 * Whether the Guy may enter a Tile: not a wall, not a Door unless he carries a Key of its color,
 * and not the Gate while Collectibles remain.
 */
function isEnterable(game: Game, tile: Tile): boolean {
  if (tile === TILE.WALL) {
    return false;
  }
  const doorColor = doorTileToKeyColor(tile);
  if (doorColor !== undefined) {
    return getKeyCount(game.inventory, doorColor) > 0;
  }
  return tile !== TILE.GATE || countCollectibles(game.tiles) === 0;
}

/** The Tile the Guy leaves behind on entering a Tile: floor, if he picked it up or opened it. */
function tileToTileAfterEntering(tile: Tile): Tile {
  const isPickedUpOrOpened =
    tile === TILE.COLLECTIBLE ||
    tile === TILE.GATE ||
    keyTileToKeyColor(tile) !== undefined ||
    doorTileToKeyColor(tile) !== undefined;
  return isPickedUpOrOpened ? TILE.FLOOR : tile;
}

/** The Inventory after the Guy enters a Tile: one Key more for a Key, one fewer for a Door. */
function inventoryToInventoryAfterEntering(inventory: Inventory, tile: Tile): Inventory {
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
  const status = targetTile === TILE.EXIT ? GAME_STATUS.COMPLETE : game.status;
  const tiles = replaceTileAt(game.tiles, target, tileToTileAfterEntering(targetTile));
  const inventory = inventoryToInventoryAfterEntering(game.inventory, targetTile);
  return { ...spent, guy: target, status, tiles, inventory };
}

/** Steps the game one Tick, given the direction held during that Tick, or null for none. */
export function advanceGame(game: Game, direction: Direction | null): Game {
  if (game.status === GAME_STATUS.COMPLETE) {
    return game;
  }
  if (game.status === GAME_STATUS.NOT_STARTED && direction === null) {
    return game;
  }
  const playing = { ...game, status: GAME_STATUS.PLAYING };
  if (direction === null || game.moveCooldown > 0) {
    return { ...playing, moveCooldown: Math.max(0, game.moveCooldown - 1) };
  }
  return moveGuy(playing, direction);
}

export function getSnapshot(game: Game): Snapshot {
  return {
    tiles: game.tiles,
    guy: game.guy,
    status: game.status,
    levelName: game.levelName,
    collectiblesNeeded: countCollectibles(game.tiles),
    inventory: game.inventory,
    vision: getVision(game.tiles, game.guy),
  };
}
