import { FOG_SIZE, GEAR, TILE } from 'src/constants';
import { positionToNeighbour } from 'src/rules/direction';
import { hasGear } from 'src/rules/inventory';
import { VIEWPORT_SIZE } from 'src/rules/vision';
import type { Direction } from 'src/types/direction';
import type { Snapshot } from 'src/types/game';
import type { Position } from 'src/types/position';
import type { Tile } from 'src/types/tiles';

import {
  DIRT_BLOCK_SPRITE,
  GUY_ON_LAVA_SPRITE,
  GUY_ON_WATER_SPRITE,
  GUY_SPRITE,
  TILE_SIZE_PX,
  TILE_SPRITE,
} from './constants';
import { drawSprite } from './sprites';
import { drawVoidDust } from './voidDust';
import type { Sprite } from './constants';

const CANVAS_SIZE_PX = FOG_SIZE * TILE_SIZE_PX;
const FOG_RADIUS = (FOG_SIZE - 1) / 2;
const VIEWPORT_RADIUS = (VIEWPORT_SIZE - 1) / 2;

/** Laid over a Tile to dim it in the Fog. */
const FOG_SHADE = 'rgb(16 17 20 / 68%)';
/** The ground the Fog shows dimly. Anything else is hidden, so it looks like Stone Floor. */
const TILES_SEEN_IN_FOG: readonly Tile[] = [
  TILE.CONVEYOR_DOWN,
  TILE.CONVEYOR_LEFT,
  TILE.CONVEYOR_RIGHT,
  TILE.CONVEYOR_UP,
  TILE.DIRT_FLOOR,
  TILE.FRACTURED_WALL,
  TILE.GRAVEL,
  TILE.ICE,
  TILE.ICE_CORNER_BOTTOM_LEFT,
  TILE.ICE_CORNER_BOTTOM_RIGHT,
  TILE.ICE_CORNER_TOP_LEFT,
  TILE.ICE_CORNER_TOP_RIGHT,
  TILE.LAVA,
  TILE.VOID,
  TILE.WALL,
  TILE.WATER,
];
const ROPE_COLOR = '#c9a46a';
const ROPE_WIDTH_PX = 3;
const PAUSED_COLOR = '#16171a';
const PAUSED_TEXT_COLOR = '#f4f1ea';
const PAUSED_FONT = 'bold 28px sans-serif';

/** Where to draw things that slide between Tiles, in Tiles; fractional mid-slide. */
export interface DrawPositions {
  /** In the Snapshot's Dirt Block order. */
  readonly dirtBlocks: readonly Position[];
  readonly guy: Position;
}

/**
 * How far from the canvas's left or top edge to draw something that many Tiles from the Guy, in
 * whole pixels so that neighbouring sprites meet without seams mid-slide.
 */
function tilesFromGuyToPx(tilesFromGuy: number): number {
  return Math.round((tilesFromGuy + FOG_RADIUS) * TILE_SIZE_PX);
}

/** Outside the Level looks like Wall, so the Player can't see where the Level ends. */
function getTileOrWall(snapshot: Snapshot, position: Position): Tile {
  return snapshot.tiles[position.y]?.[position.x] ?? TILE.WALL;
}

/** Whether a position falls in the Viewport around the Guy, so what is on it may be shown. */
function isInViewport(snapshot: Snapshot, position: Position): boolean {
  return (
    Math.abs(position.x - snapshot.guy.x) <= VIEWPORT_RADIUS &&
    Math.abs(position.y - snapshot.guy.y) <= VIEWPORT_RADIUS
  );
}

function drawTile(
  context: CanvasRenderingContext2D,
  snapshot: Snapshot,
  position: Position,
  left: number,
  top: number,
  clockMs: number
): void {
  const tile = getTileOrWall(snapshot, position);
  drawSprite(context, TILE_SPRITE[TILE.STONE_FLOOR], left, top);
  if (isInViewport(snapshot, position)) {
    drawSprite(context, TILE_SPRITE[tile], left, top);
    if (tile === TILE.VOID) {
      drawVoidDust(context, position, left, top, clockMs);
    }
    return;
  }
  if (TILES_SEEN_IN_FOG.includes(tile)) {
    drawSprite(context, TILE_SPRITE[tile], left, top);
  }
  context.fillStyle = FOG_SHADE;
  context.fillRect(left, top, TILE_SIZE_PX, TILE_SIZE_PX);
}

/**
 * Draws the Viewport and Fog around the Guy, scrolled so that guyDrawPosition sits at the
 * canvas's center while he slides between Tiles. One Tile more on each side fills the edge that
 * the slide uncovers.
 */
function drawVision(
  context: CanvasRenderingContext2D,
  snapshot: Snapshot,
  guyDrawPosition: Position,
  clockMs: number
): void {
  const { guy } = snapshot;
  for (let y = guy.y - FOG_RADIUS - 1; y <= guy.y + FOG_RADIUS + 1; y += 1) {
    for (let x = guy.x - FOG_RADIUS - 1; x <= guy.x + FOG_RADIUS + 1; x += 1) {
      const left = tilesFromGuyToPx(x - guyDrawPosition.x);
      const top = tilesFromGuyToPx(y - guyDrawPosition.y);
      drawTile(context, snapshot, { x, y }, left, top, clockMs);
    }
  }
}

/**
 * The Guy's sprites for the Tile he is drawn mostly on, so they change mid-slide: in his boat or
 * hovercraft on a Hazard he can cross, otherwise on foot, as he is while pulled over one.
 */
function getGuySprites(
  snapshot: Snapshot,
  guyDrawPosition: Position
): Readonly<Record<Direction, Sprite>> {
  if (snapshot.pull !== undefined) {
    return GUY_SPRITE;
  }
  const tile = snapshot.tiles[Math.round(guyDrawPosition.y)]?.[Math.round(guyDrawPosition.x)];
  if (tile === TILE.WATER && hasGear(snapshot.inventory, GEAR.WATER)) {
    return GUY_ON_WATER_SPRITE;
  }
  if (tile === TILE.LAVA && hasGear(snapshot.inventory, GEAR.LAVA)) {
    return GUY_ON_LAVA_SPRITE;
  }
  return GUY_SPRITE;
}

/**
 * During a pull, a line from the Guy to the far side of the Tile it ends on, where the Hook has
 * caught. Both are measured from where the Guy is drawn.
 */
function drawRope(
  context: CanvasRenderingContext2D,
  snapshot: Snapshot,
  guyDrawPosition: Position
): void {
  const { pull } = snapshot;
  if (pull === undefined) {
    return;
  }
  const beyond = positionToNeighbour(pull.to, pull.direction);
  const hook = { x: (pull.to.x + beyond.x) / 2, y: (pull.to.y + beyond.y) / 2 };
  const halfTile = TILE_SIZE_PX / 2;
  context.strokeStyle = ROPE_COLOR;
  context.lineWidth = ROPE_WIDTH_PX;
  context.beginPath();
  context.moveTo(tilesFromGuyToPx(0) + halfTile, tilesFromGuyToPx(0) + halfTile);
  context.lineTo(
    tilesFromGuyToPx(hook.x - guyDrawPosition.x) + halfTile,
    tilesFromGuyToPx(hook.y - guyDrawPosition.y) + halfTile
  );
  context.stroke();
}

/** The view follows the Guy, so he is always drawn in the central Tile. */
function drawGuy(context: CanvasRenderingContext2D, sprite: Sprite): void {
  drawSprite(context, sprite, tilesFromGuyToPx(0), tilesFromGuyToPx(0));
}

/** Drawn only in the Viewport: Fog hides Dirt Blocks. */
function drawDirtBlocks(
  context: CanvasRenderingContext2D,
  snapshot: Snapshot,
  drawPositions: DrawPositions
): void {
  snapshot.dirtBlocks.forEach((block, index) => {
    const drawPosition = drawPositions.dirtBlocks[index];
    if (drawPosition === undefined || !isInViewport(snapshot, block)) {
      return;
    }
    drawSprite(
      context,
      DIRT_BLOCK_SPRITE,
      tilesFromGuyToPx(drawPosition.x - drawPositions.guy.x),
      tilesFromGuyToPx(drawPosition.y - drawPositions.guy.y)
    );
  });
}

/** Setting a canvas's size clears it and its context state, so this skips a size already set. */
function sizeCanvasToFog(canvas: HTMLCanvasElement): void {
  if (canvas.width !== CANVAS_SIZE_PX || canvas.height !== CANVAS_SIZE_PX) {
    canvas.width = CANVAS_SIZE_PX;
    canvas.height = CANVAS_SIZE_PX;
  }
}

export function drawSnapshot(
  canvas: HTMLCanvasElement,
  snapshot: Snapshot,
  drawPositions: DrawPositions,
  facing: Direction,
  clockMs: number
): void {
  sizeCanvasToFog(canvas);
  const context = canvas.getContext('2d');
  if (context === null) {
    return;
  }
  drawVision(context, snapshot, drawPositions.guy, clockMs);
  drawDirtBlocks(context, snapshot, drawPositions);
  drawRope(context, snapshot, drawPositions.guy);
  drawGuy(context, getGuySprites(snapshot, drawPositions.guy)[facing]);
}

/** Covers the whole canvas, so the Level can't be studied while paused, and writes the text on it. */
export function drawPausedOverlay(canvas: HTMLCanvasElement, text: string): void {
  sizeCanvasToFog(canvas);
  const context = canvas.getContext('2d');
  if (context === null) {
    return;
  }
  context.fillStyle = PAUSED_COLOR;
  context.fillRect(0, 0, CANVAS_SIZE_PX, CANVAS_SIZE_PX);
  context.fillStyle = PAUSED_TEXT_COLOR;
  context.font = PAUSED_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, CANVAS_SIZE_PX / 2, CANVAS_SIZE_PX / 2);
}
