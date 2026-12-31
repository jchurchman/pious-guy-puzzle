import {
  DEATH_REASON,
  DIRECTION,
  GAME_STATUS,
  GEAR,
  TICKS_PER_MOVE,
  TICKS_PER_SECOND,
  TICKS_PER_SLIDE,
  TILE,
  TIMER_MODE,
} from 'src/constants';
import type { DeathReason } from 'src/types/death';
import type { Direction } from 'src/types/direction';
import type { GameStatus, Snapshot } from 'src/types/game';
import type { Inventory } from 'src/types/keys';
import type { Position } from 'src/types/position';
import type { Tile } from 'src/types/tiles';
import type { TimerMode } from 'src/types/timerMode';

import { directionToOpposite, positionToNeighbour } from './direction';
import {
  createInventory,
  getKeyCount,
  hasGear,
  inventoryToInventoryWithGear,
  inventoryToInventoryWithKeyChange,
  inventoryToInventoryWithSledgehammerChange,
} from './inventory';
import { levelTextToLevel } from './level';
import { doorTileToKeyColor, iceCornerToOpenSides, keyTileToKeyColor, tileToGear } from './tiles';
import { getVision } from './vision';
import type { Hint } from './types';

export interface Game {
  readonly deathReason: DeathReason | undefined;
  /** Each Dirt Block's position, in grid order at the start; a block sunk in Water drops out. */
  readonly dirtBlocks: readonly Position[];
  /** Ticks that have passed since the Level was Started, counting the Tick that Started it. */
  readonly elapsedTicks: number;
  readonly guy: Position;
  readonly hints: readonly Hint[];
  readonly inventory: Inventory;
  readonly levelName: string | undefined;
  /** Ticks left before the Guy may move again; 0 means he may move this Tick. */
  readonly moveCooldown: number;
  /** The way the Guy is sliding on Ice; undefined while he is not. */
  readonly slide: Direction | undefined;
  readonly status: GameStatus;
  readonly tiles: readonly (readonly Tile[])[];
  /** The Level's Time Limit in Ticks, which Countdown mode counts down from. */
  readonly timeLimitTicks: number;
  readonly timerMode: TimerMode;
}

export function createGame(levelText: string, timerMode: TimerMode = TIMER_MODE.CASUAL): Game {
  const level = levelTextToLevel(levelText);
  return {
    deathReason: undefined,
    dirtBlocks: level.dirtBlocks,
    elapsedTicks: 0,
    guy: level.guyStart,
    hints: level.hints,
    inventory: createInventory(),
    levelName: level.name,
    moveCooldown: 0,
    slide: undefined,
    status: GAME_STATUS.NOT_STARTED,
    tiles: level.tiles,
    timeLimitTicks: level.timeLimitSeconds * TICKS_PER_SECOND,
    timerMode,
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

/** An object lying on Stone Floor: a Collectible, Key, Gear, Sledgehammer or Hint Tile. */
function isObjectOnStoneFloor(tile: Tile): boolean {
  return (
    tile === TILE.COLLECTIBLE ||
    tileToGear(tile) !== undefined ||
    tile === TILE.SLEDGEHAMMER ||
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
    tileToGear(tile) !== undefined ||
    tile === TILE.SLEDGEHAMMER ||
    keyTileToKeyColor(tile) !== undefined ||
    doorTileToKeyColor(tile) !== undefined;
  return becomesStoneFloor ? TILE.STONE_FLOOR : tile;
}

/**
 * The Inventory after the Guy enters a Tile: one Key more for a Key, one fewer for a Door, the
 * Gear for a Gear Tile, and one Sledgehammer more for a Sledgehammer.
 */
function inventoryToInventoryAfterEntering(inventory: Inventory, tile: Tile): Inventory {
  const gear = tileToGear(tile);
  if (gear !== undefined) {
    return inventoryToInventoryWithGear(inventory, gear);
  }
  if (tile === TILE.SLEDGEHAMMER) {
    return inventoryToInventoryWithSledgehammerChange(inventory, 1);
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
    y === position.y ? row.map((current, x) => (x === position.x ? tile : current)) : row
  );
}

function countCollectibles(tiles: Game['tiles']): number {
  return tiles.flat().filter((tile) => tile === TILE.COLLECTIBLE).length;
}

/** Whether a Tile has a side facing that way open to pass: any Tile but a braced Ice Corner side. */
function isSideOpen(tile: Tile, side: Direction): boolean {
  return iceCornerToOpenSides(tile)?.includes(side) ?? true;
}

/** Whether no Ice Corner's brace stands between a Tile and its neighbour that way. */
function canCrossBetween(from: Tile, to: Tile, direction: Direction): boolean {
  return isSideOpen(from, direction) && isSideOpen(to, directionToOpposite(direction));
}

/**
 * The way a slide goes on from a Tile it reached heading that way: out of an Ice Corner by its
 * other open side, or straight on across anything else.
 */
function getSlideDirectionFrom(tile: Tile, heading: Direction): Direction {
  const openSides = iceCornerToOpenSides(tile);
  if (openSides === undefined) {
    return heading;
  }
  const [first, second] = openSides;
  return first === directionToOpposite(heading) ? second : first;
}

/**
 * The way back for a sliding Guy whose way ahead is blocked: the way he came, which out of an Ice
 * Corner is its other open side.
 */
function getSlideDirectionBack(tile: Tile, direction: Direction): Direction {
  return iceCornerToOpenSides(tile) === undefined
    ? directionToOpposite(direction)
    : getSlideDirectionFrom(tile, directionToOpposite(direction));
}

function isIce(tile: Tile): boolean {
  return tile === TILE.ICE || iceCornerToOpenSides(tile) !== undefined;
}

/** The way the Guy goes on sliding after a step onto a Tile; undefined if he stops there. */
function getSlideAfterEntering(
  inventory: Inventory,
  tile: Tile,
  direction: Direction
): Direction | undefined {
  return isIce(tile) && !hasGear(inventory, GEAR.ICE)
    ? getSlideDirectionFrom(tile, direction)
    : undefined;
}

/**
 * The game after the Guy steps one Tile, or undefined if a wall, a braced Ice Corner side, a locked
 * Door, the closed Gate, a stopped Dirt Block or the Level's edge is in the way. A step onto Ice,
 * or one made while sliding, takes TICKS_PER_SLIDE; any other takes TICKS_PER_MOVE.
 */
function gameToGameAfterStep(game: Game, direction: Direction): Game | undefined {
  const target = positionToNeighbour(game.guy, direction);
  const targetTile = getTileAt(game, target);
  const guyTile = getTileAt(game, game.guy) ?? TILE.STONE_FLOOR;
  if (
    targetTile === undefined ||
    !isEnterable(game, targetTile) ||
    !canCrossBetween(guyTile, targetTile, direction)
  ) {
    return undefined;
  }
  const pushed = gameToGameAfterPush(game, target, direction);
  if (pushed === undefined) {
    return undefined;
  }
  const tiles = replaceTileAt(pushed.tiles, target, tileToTileAfterEntering(targetTile));
  const inventory = inventoryToInventoryAfterEntering(game.inventory, targetTile);
  const slide = getSlideAfterEntering(inventory, targetTile, direction);
  const isSlideStep = slide !== undefined || game.slide !== undefined;
  const moveCooldown = (isSlideStep ? TICKS_PER_SLIDE : TICKS_PER_MOVE) - 1;
  return gameToGameAfterEntering(
    { ...pushed, guy: target, inventory, moveCooldown, slide, tiles },
    targetTile
  );
}

/** Walks the Guy one Tile. A blocked move is still spent: he waits before he can try again. */
function moveGuy(game: Game, direction: Direction): Game {
  return gameToGameAfterStep(game, direction) ?? { ...game, moveCooldown: TICKS_PER_MOVE - 1 };
}

/** Slides the Guy one Tile on, or back the way he came if he is blocked. */
function slideGuy(game: Game, direction: Direction): Game {
  const guyTile = getTileAt(game, game.guy) ?? TILE.STONE_FLOOR;
  return (
    gameToGameAfterStep(game, direction) ??
    gameToGameAfterStep(game, getSlideDirectionBack(guyTile, direction)) ?? {
      ...game,
      moveCooldown: TICKS_PER_SLIDE - 1,
    }
  );
}

/**
 * The game after the Guy's part of a Tick: he waits out his last move, slides, or walks the way
 * held. A slide ignores the held direction.
 */
function gameToGameAfterMovement(game: Game, direction: Direction | null): Game {
  if (game.moveCooldown > 0) {
    return { ...game, moveCooldown: game.moveCooldown - 1 };
  }
  if (game.slide !== undefined) {
    return slideGuy(game, game.slide);
  }
  return direction === null ? game : moveGuy(game, direction);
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
  direction: Direction
): Game | undefined {
  if (!hasDirtBlockAt(game, position)) {
    return game;
  }
  const beyond = positionToNeighbour(position, direction);
  if (getTileAt(game, beyond) === TILE.WATER) {
    return {
      ...game,
      dirtBlocks: game.dirtBlocks.filter((block) => !isSamePosition(block, position)),
      tiles: replaceTileAt(game.tiles, beyond, TILE.DIRT_FLOOR),
    };
  }
  if (!canDirtBlockEnter(game, beyond)) {
    return undefined;
  }
  const dirtBlocks = game.dirtBlocks.map((block) =>
    isSamePosition(block, position) ? beyond : block
  );
  return { ...game, dirtBlocks };
}

/** Entering the Exit completes the Level; entering Water without Water Gear drowns the Guy. */
function gameToGameAfterEntering(game: Game, tile: Tile): Game {
  if (tile === TILE.EXIT) {
    return { ...game, status: GAME_STATUS.COMPLETE };
  }
  if (tile === TILE.WATER && !hasGear(game.inventory, GEAR.WATER)) {
    return { ...game, deathReason: DEATH_REASON.DROWNED, status: GAME_STATUS.DEAD };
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
  isUsePressed: boolean = false
): Game {
  if (game.status === GAME_STATUS.COMPLETE || game.status === GAME_STATUS.DEAD) {
    return game;
  }
  if (game.status === GAME_STATUS.NOT_STARTED && direction === null) {
    return game;
  }
  const playing = { ...game, elapsedTicks: game.elapsedTicks + 1, status: GAME_STATUS.PLAYING };
  const used = isUsePressed ? gameToGameAfterUsingSledgehammer(playing) : playing;
  return gameToGameAfterTimeCheck(gameToGameAfterMovement(used, direction));
}

function getCardinalNeighbours(position: Position): Position[] {
  return Object.values(DIRECTION).map((direction) => positionToNeighbour(position, direction));
}

/**
 * Uses up a Sledgehammer, if the Guy carries one and a Fractured Wall is up, down, left or right
 * of him: every such Fractured Wall turns to Gravel. Otherwise nothing happens.
 */
function gameToGameAfterUsingSledgehammer(game: Game): Game {
  const fracturedWalls = getCardinalNeighbours(game.guy).filter(
    (position) => getTileAt(game, position) === TILE.FRACTURED_WALL
  );
  if (game.inventory.sledgehammers === 0 || fracturedWalls.length === 0) {
    return game;
  }
  return {
    ...game,
    inventory: inventoryToInventoryWithSledgehammerChange(game.inventory, -1),
    tiles: fracturedWalls.reduce(
      (tiles, position) => replaceTileAt(tiles, position, TILE.GRAVEL),
      game.tiles
    ),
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
  return { ...game, deathReason: DEATH_REASON.OUT_OF_TIME, status: GAME_STATUS.DEAD };
}

/** Hint Tiles never change, so the Hint under the Guy is found by his position alone. */
function getHintAt(game: Game, position: Position): string | undefined {
  return game.hints.find((hint) => isSamePosition(hint.position, position))?.message;
}

/** The Tiles as the Player sees them: Stone Floor under every Dirt Block, hiding any object. */
function getTilesSeen(game: Game): Game['tiles'] {
  return game.dirtBlocks.reduce(
    (tiles, block) => replaceTileAt(tiles, block, TILE.STONE_FLOOR),
    game.tiles
  );
}

export function getSnapshot(game: Game): Snapshot {
  return {
    collectiblesRemaining: countCollectibles(game.tiles),
    deathReason: game.deathReason,
    dirtBlocks: game.dirtBlocks,
    elapsedTicks: game.elapsedTicks,
    guy: game.guy,
    hint: getHintAt(game, game.guy),
    inventory: game.inventory,
    levelName: game.levelName,
    remainingTicks:
      game.timerMode === TIMER_MODE.COUNTDOWN ? game.timeLimitTicks - game.elapsedTicks : undefined,
    slide: game.slide,
    status: game.status,
    tiles: getTilesSeen(game),
    vision: getVision(game.tiles, game.guy),
  };
}
