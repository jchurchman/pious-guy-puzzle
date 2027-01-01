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
import type { Move, Position } from 'src/types/position';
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
} from './tiles';
import { getVision } from './vision';
import type { Hint } from './types';

interface DirtBlock {
  /** The elapsedTicks on which a sliding block next moves. */
  readonly nextSlideTick: number;
  readonly position: Position;
  /** The way it is sliding on Ice; undefined while it is at rest. */
  readonly slide: Direction | undefined;
}

export interface Game {
  /** The way a Tool held the Guy's direction on the last Tick, instead of moving him. */
  readonly aim: Direction | undefined;
  readonly deathReason: DeathReason | undefined;
  readonly dirtBlockMoves: readonly Move[];
  /** In grid order at the start; a block lost in a Hazard drops out. */
  readonly dirtBlocks: readonly DirtBlock[];
  /** Ticks that have passed since the Level was Started, counting the Tick that Started it. */
  readonly elapsedTicks: number;
  readonly guy: Position;
  readonly hints: readonly Hint[];
  readonly inventory: Inventory;
  readonly levelName: string | undefined;
  /** Ticks left before the Guy may move again; 0 means he may move this Tick. */
  readonly moveCooldown: number;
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
    dirtBlockMoves: [],
    dirtBlocks: level.dirtBlocks.map((position) => ({
      nextSlideTick: 0,
      position,
      slide: undefined,
    })),
    elapsedTicks: 0,
    guy: level.guyStart,
    hints: level.hints,
    inventory: createInventory(),
    levelName: level.name,
    moveCooldown: 0,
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
    return inventoryToInventoryWithToolChange(inventory, TOOL.SLEDGEHAMMER, 1);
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
 * Whether the Tiles let the Guy step from where he is onto a Tile that way: one he may enter, with
 * no Ice Corner brace between.
 */
function canGuyStep(game: Game, targetTile: Tile, direction: Direction): boolean {
  const guyTile = getTileAt(game, game.guy) ?? TILE.STONE_FLOOR;
  return isEnterable(game, targetTile) && canCrossBetween(guyTile, targetTile, direction);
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
  if (targetTile === undefined || !canGuyStep(game, targetTile, direction)) {
    return undefined;
  }
  const oncoming = getDirtBlockAt(game, target);
  if (oncoming?.slide === directionToOpposite(direction)) {
    return gameToGameAfterCrush(game, oncoming);
  }
  const pushed = gameToGameAfterPush(game, target, direction);
  if (pushed === undefined) {
    return undefined;
  }
  const tiles = replaceTileAt(pushed.tiles, target, tileToTileAfterEntering(targetTile));
  const inventory = inventoryToInventoryAfterEntering(game.inventory, targetTile);
  const slide = getSlideAfterEntering(inventory, targetTile, direction);
  const isFast =
    isCarried || slide !== undefined || getConveyorPush(inventory, targetTile) !== undefined;
  const moveCooldown = (isFast ? TICKS_PER_SLIDE : TICKS_PER_MOVE) - 1;
  return gameToGameAfterEntering(
    { ...pushed, guy: target, inventory, moveCooldown, slide, tiles },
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

/**
 * The game after the Guy's part of a Tick: he waits out his last move, slides, rides a Conveyor,
 * or walks the way held. A slide ignores the held direction.
 */
function gameToGameAfterMovement(game: Game, direction: Direction | null): Game {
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

function getDirtBlockAt(game: Game, position: Position): DirtBlock | undefined {
  return game.dirtBlocks.find((block) => isSamePosition(block.position, position));
}

/**
 * Whether a Dirt Block may move onto a position: Ice, Stone Floor, or Stone Floor holding an
 * object, with no other Dirt Block on it.
 */
function canDirtBlockEnter(game: Game, position: Position): boolean {
  const tile = getTileAt(game, position);
  return (
    tile !== undefined &&
    (tile === TILE.STONE_FLOOR || isIce(tile) || isObjectOnStoneFloor(tile)) &&
    getDirtBlockAt(game, position) === undefined
  );
}

/** What each Tile that swallows a Dirt Block becomes; any other Tile keeps the block in play. */
const TILE_AFTER_LOSING_DIRT_BLOCK: Partial<Record<Tile, Tile>> = {
  [TILE.LAVA]: TILE.LAVA,
  [TILE.VOID]: TILE.VOID,
  [TILE.WATER]: TILE.DIRT_FLOOR,
};

/** The game with a Dirt Block replaced by another state of it, which is reported as a move. */
function gameToGameWithDirtBlockMoved(game: Game, block: DirtBlock, moved: DirtBlock): Game {
  return {
    ...game,
    dirtBlockMoves: [...game.dirtBlockMoves, { from: block.position, to: moved.position }],
    dirtBlocks: game.dirtBlocks.map((current) => (current === block ? moved : current)),
  };
}

/** The game with a stuck Dirt Block due to try again a slide later. */
function gameToGameWithDirtBlockWaiting(game: Game, block: DirtBlock): Game {
  const waiting = { ...block, nextSlideTick: game.elapsedTicks + TICKS_PER_SLIDE };
  return {
    ...game,
    dirtBlocks: game.dirtBlocks.map((current) => (current === block ? waiting : current)),
  };
}

/** A sliding Dirt Block that runs into the Guy is a Death. */
function gameToGameAfterCrush(game: Game, block: DirtBlock): Game {
  return {
    ...gameToGameWithDirtBlockMoved(game, block, { ...block, position: game.guy }),
    deathReason: DEATH_REASON.CRUSHED,
    status: GAME_STATUS.DEAD,
  };
}

/**
 * The game after a Dirt Block moves one Tile, pushed or sliding; undefined if it is stopped. A
 * block moving into Water sinks, filling it with Dirt Floor; one moving into Lava or the Void is
 * gone, and the Hazard stays. One moving onto Ice slides on.
 */
function gameToGameAfterDirtBlockStep(
  game: Game,
  block: DirtBlock,
  direction: Direction
): Game | undefined {
  const target = positionToNeighbour(block.position, direction);
  const targetTile = getTileAt(game, target);
  const blockTile = getTileAt(game, block.position) ?? TILE.STONE_FLOOR;
  if (targetTile === undefined || !canCrossBetween(blockTile, targetTile, direction)) {
    return undefined;
  }
  if (isSamePosition(target, game.guy)) {
    return gameToGameAfterCrush(game, block);
  }
  const tileAfterLosingBlock = TILE_AFTER_LOSING_DIRT_BLOCK[targetTile];
  if (tileAfterLosingBlock !== undefined) {
    return {
      ...game,
      dirtBlocks: game.dirtBlocks.filter((current) => current !== block),
      tiles: replaceTileAt(game.tiles, target, tileAfterLosingBlock),
    };
  }
  if (!canDirtBlockEnter(game, target)) {
    return undefined;
  }
  return gameToGameWithDirtBlockMoved(game, block, {
    nextSlideTick: game.elapsedTicks + TICKS_PER_SLIDE,
    position: target,
    slide: isIce(targetTile) ? getSlideDirectionFrom(targetTile, direction) : undefined,
  });
}

/**
 * The game after the Guy pushes whatever Dirt Block is at a position one Tile on: unchanged if
 * there is none, undefined if the block is stopped.
 */
function gameToGameAfterPush(
  game: Game,
  position: Position,
  direction: Direction
): Game | undefined {
  const block = getDirtBlockAt(game, position);
  return block === undefined ? game : gameToGameAfterDirtBlockStep(game, block, direction);
}

/**
 * The game after a sliding Dirt Block moves on, or back the way it came if it is blocked. Blocked
 * both ways, it stays and tries again.
 */
function gameToGameAfterDirtBlockSlide(game: Game, block: DirtBlock, heading: Direction): Game {
  const tile = getTileAt(game, block.position) ?? TILE.STONE_FLOOR;
  return (
    gameToGameAfterDirtBlockStep(game, block, heading) ??
    gameToGameAfterDirtBlockStep(game, block, getSlideDirectionBack(tile, heading)) ??
    gameToGameWithDirtBlockWaiting(game, block)
  );
}

/** The game after each Dirt Block due to slide on this Tick has, until one crushes the Guy. */
function gameToGameAfterDirtBlocksSlide(game: Game): Game {
  return game.dirtBlocks.reduce((current, block) => {
    const isDue = block.slide !== undefined && game.elapsedTicks >= block.nextSlideTick;
    return isDue && current.status === GAME_STATUS.PLAYING
      ? gameToGameAfterDirtBlockSlide(current, block, block.slide)
      : current;
  }, game);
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

/** The Tiles after a Sledgehammer swung that way; undefined if no Fractured Wall is there. */
function getTilesAfterSledgehammer(game: Game, direction: Direction): Game['tiles'] | undefined {
  const target = positionToNeighbour(game.guy, direction);
  return getTileAt(game, target) === TILE.FRACTURED_WALL
    ? replaceTileAt(game.tiles, target, TILE.GRAVEL)
    : undefined;
}

/** What each Tool does to the Tiles when used a way; undefined if it can't affect anything. */
const GET_TILES_AFTER_USE: Readonly<
  Record<Tool, (game: Game, direction: Direction) => Game['tiles'] | undefined>
> = {
  [TOOL.SLEDGEHAMMER]: getTilesAfterSledgehammer,
};

/**
 * The game after the held direction meets the Tools. A selected Tool takes it, and is used up
 * along with one of its kind if it can affect something that way. The direction that used a Tool
 * stays taken until it is released or changed.
 */
function gameToGameAfterAiming(game: Game, direction: Direction | null): Game {
  const spentDirection = direction === game.spentDirection ? game.spentDirection : undefined;
  const { selectedTool } = game;
  if (direction === null || selectedTool === undefined) {
    return { ...game, aim: spentDirection, spentDirection };
  }
  const tiles = GET_TILES_AFTER_USE[selectedTool](game, direction);
  if (tiles === undefined) {
    return { ...game, aim: direction, spentDirection };
  }
  return {
    ...game,
    aim: direction,
    inventory: inventoryToInventoryWithToolChange(game.inventory, selectedTool, -1),
    selectedTool: undefined,
    spentDirection: direction,
    tiles,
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
  const playing = {
    ...game,
    dirtBlockMoves: [],
    elapsedTicks: game.elapsedTicks + 1,
    status: GAME_STATUS.PLAYING,
  };
  const selecting = isUsePressed ? gameToGameAfterSelecting(playing) : playing;
  const aimed = gameToGameAfterAiming(selecting, direction);
  const moved = gameToGameAfterMovement(aimed, aimed.aim === undefined ? direction : null);
  return gameToGameAfterTimeCheck(gameToGameAfterDirtBlocksSlide(moved));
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

/**
 * Whether a Dirt Block on a position hides what is under it: not Ice, and not the ground under a
 * Guy it crushed.
 */
function isHiddenUnderDirtBlock(game: Game, position: Position): boolean {
  const tile = getTileAt(game, position);
  return tile !== undefined && !isIce(tile) && !isSamePosition(position, game.guy);
}

/** The Tiles as the Player sees them: a Dirt Block may hide what is under it. */
function getTilesSeen(game: Game): Game['tiles'] {
  return game.dirtBlocks.reduce(
    (tiles, { position }) =>
      isHiddenUnderDirtBlock(game, position)
        ? replaceTileAt(tiles, position, TILE.STONE_FLOOR)
        : tiles,
    game.tiles
  );
}

/** The way the Conveyor under the Guy is carrying him, unless he is stopped on it. */
function getConveyorCarrying(game: Game): Direction | undefined {
  const push = getConveyorPushUnderGuy(game);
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
    dirtBlockMoves: game.dirtBlockMoves,
    dirtBlocks: game.dirtBlocks.map((block) => block.position),
    elapsedTicks: game.elapsedTicks,
    guy: game.guy,
    hint: getHintAt(game, game.guy),
    inventory: game.inventory,
    levelName: game.levelName,
    remainingTicks:
      game.timerMode === TIMER_MODE.COUNTDOWN ? game.timeLimitTicks - game.elapsedTicks : undefined,
    selectedTool: game.selectedTool,
    slide: game.slide,
    status: game.status,
    tiles: getTilesSeen(game),
    vision: getVision(game.tiles, game.guy),
  };
}
