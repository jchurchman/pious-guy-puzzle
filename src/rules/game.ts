import {
  DEATH_REASON,
  GAME_STATUS,
  GEAR,
  TICKS_PER_MOVE,
  TICKS_PER_SECOND,
  TICKS_PER_SLIDE,
  TILE,
  TIMER_MODE,
  TOOL,
} from 'src/constants';
import type { DeathReason } from 'src/types/death';
import type { Direction } from 'src/types/direction';
import type { GameStatus, Snapshot } from 'src/types/game';
import type { Gear, Inventory, Tool } from 'src/types/keys';
import type { Position } from 'src/types/position';
import type { Pull } from 'src/types/pull';
import type { Tile } from 'src/types/tiles';
import type { TimerMode } from 'src/types/timerMode';

import { directionToOpposite, positionToNeighbour } from './direction';
import {
  createInventory,
  getKeyCount,
  getNextTool,
  hasGear,
  inventoryToInventoryWithGear,
  inventoryToInventoryWithKeyChange,
  inventoryToInventoryWithToolChange,
} from './inventory';
import { levelTextToLevel } from './level';
import {
  conveyorTileToDirection,
  doorTileToKeyColor,
  iceCornerToOpenSides,
  keyTileToKeyColor,
  tileToGear,
  tileToTool,
} from './tiles';
import { getVision } from './vision';
import type { Hint } from './types';

export interface Game {
  /** The way a Tool held the Guy's direction on the last Tick, instead of moving him. */
  readonly aim: Direction | undefined;
  readonly deathReason: DeathReason | undefined;
  /** Each Dirt Block's position, in grid order at the start; a block lost in a Hazard drops out. */
  readonly dirtBlocks: readonly Position[];
  /** Ticks that have passed since the Level was Started, counting the Tick that Started it. */
  readonly elapsedTicks: number;
  readonly guy: Position;
  readonly hints: readonly Hint[];
  readonly inventory: Inventory;
  readonly levelName: string | undefined;
  /** Ticks left before the Guy may move again; 0 means he may move this Tick. */
  readonly moveCooldown: number;
  /** The Grappling Hook's pull on the Guy; undefined while he is not being pulled. */
  readonly pull: Pull | undefined;
  /** The Tool the next direction will use; undefined while none is selected. */
  readonly selectedTool: Tool | undefined;
  /** The way the Guy is sliding on Ice; undefined while he is not. */
  readonly slide: Direction | undefined;
  /** The direction that used a Tool, while it stays held: it does not move the Guy. */
  readonly spentDirection: Direction | undefined;
  readonly status: GameStatus;
  readonly tiles: readonly (readonly Tile[])[];
  /** The Level's Time Limit in Ticks, which Countdown mode counts down from. */
  readonly timeLimitTicks: number;
  readonly timerMode: TimerMode;
}

export function createGame(levelText: string, timerMode: TimerMode = TIMER_MODE.CASUAL): Game {
  const level = levelTextToLevel(levelText);
  return {
    aim: undefined,
    deathReason: undefined,
    dirtBlocks: level.dirtBlocks,
    elapsedTicks: 0,
    guy: level.guyStart,
    hints: level.hints,
    inventory: createInventory(),
    levelName: level.name,
    moveCooldown: 0,
    pull: undefined,
    selectedTool: undefined,
    slide: undefined,
    spentDirection: undefined,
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

/** What stops the Grappling Hook, along with any Door. */
const TILES_STOPPING_HOOK: readonly Tile[] = [TILE.EXIT, TILE.FRACTURED_WALL, TILE.GATE, TILE.WALL];

/** An object lying on Stone Floor: a Collectible, Key, Gear, Tool or Hint Tile. */
function isObjectOnStoneFloor(tile: Tile): boolean {
  return (
    tile === TILE.COLLECTIBLE ||
    tileToGear(tile) !== undefined ||
    tileToTool(tile) !== undefined ||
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
    tileToTool(tile) !== undefined ||
    keyTileToKeyColor(tile) !== undefined ||
    doorTileToKeyColor(tile) !== undefined;
  return becomesStoneFloor ? TILE.STONE_FLOOR : tile;
}

/**
 * The Inventory after the Guy enters a Tile: one Key more for a Key, one fewer for a Door, the
 * Gear for a Gear Tile, and one Tool more for a Tool.
 */
function inventoryToInventoryAfterEntering(inventory: Inventory, tile: Tile): Inventory {
  const gear = tileToGear(tile);
  if (gear !== undefined) {
    return inventoryToInventoryWithGear(inventory, gear);
  }
  const tool = tileToTool(tile);
  if (tool !== undefined) {
    return inventoryToInventoryWithToolChange(inventory, tool, 1);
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

/** The way a Tile's Conveyor moves the Guy, unless he carries Conveyor Gear. */
function getConveyorPush(inventory: Inventory, tile: Tile): Direction | undefined {
  return hasGear(inventory, GEAR.CONVEYOR) ? undefined : conveyorTileToDirection(tile);
}

/**
 * The game after the Guy steps one Tile, or undefined if a wall, a braced Ice Corner side, a locked
 * Door, the closed Gate, a stopped Dirt Block or the Level's edge is in the way. A step that the
 * ground carries him through, or one onto ground that will carry him, takes TICKS_PER_SLIDE; any
 * other takes TICKS_PER_MOVE.
 */
function gameToGameAfterStep(
  game: Game,
  direction: Direction,
  isCarried: boolean
): Game | undefined {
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
  return pushed === undefined
    ? undefined
    : gameToGameAfterArriving(pushed, target, direction, isCarried);
}

/**
 * The game once the Guy is on a Tile, having reached it heading that way: he takes what is there,
 * and the ground acts on him.
 */
function gameToGameAfterArriving(
  game: Game,
  target: Position,
  direction: Direction,
  isCarried: boolean
): Game {
  const targetTile = getTileAt(game, target) ?? TILE.STONE_FLOOR;
  const tiles = replaceTileAt(game.tiles, target, tileToTileAfterEntering(targetTile));
  const inventory = inventoryToInventoryAfterEntering(game.inventory, targetTile);
  const slide = getSlideAfterEntering(inventory, targetTile, direction);
  const isFast =
    isCarried || slide !== undefined || getConveyorPush(inventory, targetTile) !== undefined;
  const moveCooldown = (isFast ? TICKS_PER_SLIDE : TICKS_PER_MOVE) - 1;
  return gameToGameAfterEntering(
    { ...game, guy: target, inventory, moveCooldown, slide, tiles },
    targetTile
  );
}

/** Walks the Guy one Tile. A blocked move is still spent: he waits before he can try again. */
function moveGuy(game: Game, direction: Direction): Game {
  return (
    gameToGameAfterStep(game, direction, false) ?? { ...game, moveCooldown: TICKS_PER_MOVE - 1 }
  );
}

/** Slides the Guy one Tile on, or back the way he came if he is blocked. */
function slideGuy(game: Game, direction: Direction): Game {
  const guyTile = getTileAt(game, game.guy) ?? TILE.STONE_FLOOR;
  return (
    gameToGameAfterStep(game, direction, true) ??
    gameToGameAfterStep(game, getSlideDirectionBack(guyTile, direction), true) ?? {
      ...game,
      moveCooldown: TICKS_PER_SLIDE - 1,
    }
  );
}

/**
 * Carries the Guy one Tile along the Conveyor under him, unless he steps off it sideways. He
 * can't walk against it, and stays on it while the way ahead is blocked.
 */
function rideConveyor(game: Game, push: Direction, held: Direction | null): Game {
  const isSideways = held !== null && held !== push && held !== directionToOpposite(push);
  const steppedOff = isSideways ? gameToGameAfterStep(game, held, false) : undefined;
  return steppedOff ?? gameToGameAfterStep(game, push, true) ?? game;
}

/** The way the Conveyor under the Guy moves him, if one does. */
function getConveyorPushUnderGuy(game: Game): Direction | undefined {
  const tile = getTileAt(game, game.guy);
  return tile === undefined ? undefined : getConveyorPush(game.inventory, tile);
}

/** Pulls the Guy one Tile on. Only the Tile the pull ends on acts on him. */
function pullGuy(game: Game, { direction, to }: Pull): Game {
  const target = positionToNeighbour(game.guy, direction);
  return isSamePosition(target, to)
    ? gameToGameAfterArriving({ ...game, pull: undefined }, target, direction, false)
    : { ...game, guy: target };
}

/**
 * The game after the Guy's part of a Tick: the Grappling Hook pulls him, or he waits out his last
 * move, slides, rides a Conveyor, or walks the way held. A pull or a slide ignores the held
 * direction.
 */
function gameToGameAfterMovement(game: Game, direction: Direction | null): Game {
  if (game.pull !== undefined) {
    return pullGuy(game, game.pull);
  }
  if (game.moveCooldown > 0) {
    return { ...game, moveCooldown: game.moveCooldown - 1 };
  }
  if (game.slide !== undefined) {
    return slideGuy(game, game.slide);
  }
  const push = getConveyorPushUnderGuy(game);
  if (push !== undefined) {
    return rideConveyor(game, push, direction);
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

/** What each Tile that swallows a Dirt Block becomes; any other Tile keeps the block in play. */
const TILE_AFTER_LOSING_DIRT_BLOCK: Partial<Record<Tile, Tile>> = {
  [TILE.LAVA]: TILE.LAVA,
  [TILE.VOID]: TILE.VOID,
  [TILE.WATER]: TILE.DIRT_FLOOR,
};

/**
 * The game after the Guy pushes whatever Dirt Block is at a position one Tile on: unchanged if
 * there is none, undefined if the block is stopped. A block pushed into Water sinks, filling it
 * with Dirt Floor; one pushed into Lava or the Void is gone, and the Hazard stays.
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
  const beyondTile = getTileAt(game, beyond);
  const tileAfterLosingBlock =
    beyondTile === undefined ? undefined : TILE_AFTER_LOSING_DIRT_BLOCK[beyondTile];
  if (tileAfterLosingBlock !== undefined) {
    return {
      ...game,
      dirtBlocks: game.dirtBlocks.filter((block) => !isSamePosition(block, position)),
      tiles: replaceTileAt(game.tiles, beyond, tileAfterLosingBlock),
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

interface Hazard {
  readonly deathReason: DeathReason;
  /** The Gear that makes it safe; undefined if none does. */
  readonly gear: Gear | undefined;
}

const HAZARDS: Partial<Record<Tile, Hazard>> = {
  [TILE.LAVA]: { deathReason: DEATH_REASON.BURNED, gear: GEAR.LAVA },
  [TILE.VOID]: { deathReason: DEATH_REASON.FELL, gear: undefined },
  [TILE.WATER]: { deathReason: DEATH_REASON.DROWNED, gear: GEAR.WATER },
};

/** Why entering a Tile kills the Guy; undefined if he survives it. */
function getDeathReasonOnEntering(inventory: Inventory, tile: Tile): DeathReason | undefined {
  const hazard = HAZARDS[tile];
  const isSafe = hazard?.gear !== undefined && hasGear(inventory, hazard.gear);
  return isSafe ? undefined : hazard?.deathReason;
}

/** Entering the Exit completes the Level; entering a Hazard without its Gear is a Death. */
function gameToGameAfterEntering(game: Game, tile: Tile): Game {
  if (tile === TILE.EXIT) {
    return { ...game, status: GAME_STATUS.COMPLETE };
  }
  const deathReason = getDeathReasonOnEntering(game.inventory, tile);
  return deathReason === undefined ? game : { ...game, deathReason, status: GAME_STATUS.DEAD };
}

/** The game after a Sledgehammer swung that way; undefined if no Fractured Wall is there. */
function gameToGameAfterSledgehammer(game: Game, direction: Direction): Game | undefined {
  const target = positionToNeighbour(game.guy, direction);
  return getTileAt(game, target) === TILE.FRACTURED_WALL
    ? { ...game, tiles: replaceTileAt(game.tiles, target, TILE.GRAVEL) }
    : undefined;
}

/**
 * Whether the Grappling Hook flies from one position on to its neighbour: not into a Dirt Block,
 * the Level's edge, a brace or a Tile that stops it. A Door stops it even if the Guy has its Key.
 */
function canHookFly(game: Game, from: Position, direction: Direction): boolean {
  const to = positionToNeighbour(from, direction);
  const fromTile = getTileAt(game, from) ?? TILE.STONE_FLOOR;
  const toTile = getTileAt(game, to);
  return (
    toTile !== undefined &&
    !TILES_STOPPING_HOOK.includes(toTile) &&
    doorTileToKeyColor(toTile) === undefined &&
    !hasDirtBlockAt(game, to) &&
    canCrossBetween(fromTile, toTile, direction)
  );
}

/** The game with the Guy pulled that way; undefined if he is already beside what stops the Hook. */
function gameToGameAfterGrapplingHook(game: Game, direction: Direction): Game | undefined {
  let to = game.guy;
  while (canHookFly(game, to, direction)) {
    to = positionToNeighbour(to, direction);
  }
  return isSamePosition(to, game.guy)
    ? undefined
    : { ...game, pull: { direction, to }, slide: undefined };
}

/** What each Tool does when used a way; undefined if it can't affect anything. */
const GET_GAME_AFTER_USE: Readonly<
  Record<Tool, (game: Game, direction: Direction) => Game | undefined>
> = {
  [TOOL.GRAPPLING_HOOK]: gameToGameAfterGrapplingHook,
  [TOOL.SLEDGEHAMMER]: gameToGameAfterSledgehammer,
};

/**
 * The game after the held direction meets the Tools. A selected Tool takes it, and is used up
 * along with one of its kind if it can affect something that way. The direction that used a Tool
 * stays taken, and aims no other Tool, until it is released or changed. No Tool can be used
 * during a pull.
 */
function gameToGameAfterAiming(game: Game, direction: Direction | null): Game {
  const spentDirection = direction === game.spentDirection ? game.spentDirection : undefined;
  const { selectedTool } = game;
  const isFree = direction !== spentDirection && game.pull === undefined;
  if (direction === null || selectedTool === undefined || !isFree) {
    return { ...game, aim: spentDirection, spentDirection };
  }
  const used = GET_GAME_AFTER_USE[selectedTool](game, direction);
  if (used === undefined) {
    return { ...game, aim: direction, spentDirection };
  }
  return {
    ...used,
    aim: direction,
    inventory: inventoryToInventoryWithToolChange(game.inventory, selectedTool, -1),
    selectedTool: undefined,
    spentDirection: direction,
  };
}

/**
 * Steps the game one Tick, given the direction held during that Tick (or null for none) and
 * whether the Use key was pressed. The Use key selects a Tool, and the direction then aims it
 * from where the Guy stands, before he moves; neither costs a move.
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
  const selecting = isUsePressed ? gameToGameAfterSelecting(playing) : playing;
  const aimed = gameToGameAfterAiming(selecting, direction);
  const moved = gameToGameAfterMovement(aimed, aimed.aim === undefined ? direction : null);
  return gameToGameAfterTimeCheck(moved);
}

function gameToGameAfterSelecting(game: Game): Game {
  return { ...game, selectedTool: getNextTool(game.inventory, game.selectedTool) };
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

/** The way the Conveyor under the Guy is carrying him, unless he is stopped on it. */
function getConveyorCarrying(game: Game): Direction | undefined {
  const push = game.pull === undefined ? getConveyorPushUnderGuy(game) : undefined;
  return push !== undefined && gameToGameAfterStep(game, push, true) !== undefined
    ? push
    : undefined;
}

export function getSnapshot(game: Game): Snapshot {
  return {
    aim: game.aim,
    collectiblesRemaining: countCollectibles(game.tiles),
    conveyor: getConveyorCarrying(game),
    deathReason: game.deathReason,
    dirtBlocks: game.dirtBlocks,
    elapsedTicks: game.elapsedTicks,
    guy: game.guy,
    hint: game.pull === undefined ? getHintAt(game, game.guy) : undefined,
    inventory: game.inventory,
    levelName: game.levelName,
    pull: game.pull,
    remainingTicks:
      game.timerMode === TIMER_MODE.COUNTDOWN ? game.timeLimitTicks - game.elapsedTicks : undefined,
    selectedTool: game.selectedTool,
    slide: game.slide,
    status: game.status,
    tiles: getTilesSeen(game),
    vision: getVision(game.tiles, game.guy),
  };
}
