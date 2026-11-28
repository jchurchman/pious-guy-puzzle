import type { Snapshot } from 'src/rules/game';
import type { KeyColor } from 'src/rules/keys';
import type { Position } from 'src/rules/position';
import { doorTileToKeyColor, keyTileToKeyColor, TILE, type Tile } from 'src/rules/tiles';
import { FOG_SIZE, VISIBILITY, type Visibility } from 'src/rules/vision';

import { GEAR_ART, WATER_COLOR } from './gearArt';
import { KEY_ART } from './keyArt';

const TILE_SIZE_PX = 32;
const CANVAS_SIZE_PX = FOG_SIZE * TILE_SIZE_PX;
const FOG_RADIUS = (FOG_SIZE - 1) / 2;

/** Placeholder art: flat colors only (ADR-0001). */
const TILE_COLOR: Readonly<Record<Tile, string>> = {
  [TILE.WALL]: '#555b66',
  [TILE.FLOOR]: '#d9d4c7',
  [TILE.EXIT]: '#3a9d5d',
  [TILE.COLLECTIBLE]: '#d9d4c7',
  [TILE.GATE]: '#7a5aa6',
  [TILE.WATER]: WATER_COLOR,
  [TILE.WATER_GEAR]: '#d9d4c7',
  [TILE.HINT]: '#d9d4c7',
  [TILE.KEY_RED]: '#d9d4c7',
  [TILE.KEY_BLUE]: '#d9d4c7',
  [TILE.KEY_YELLOW]: '#d9d4c7',
  [TILE.KEY_GREEN]: '#d9d4c7',
  [TILE.DOOR_RED]: KEY_ART.red.color,
  [TILE.DOOR_BLUE]: KEY_ART.blue.color,
  [TILE.DOOR_YELLOW]: KEY_ART.yellow.color,
  [TILE.DOOR_GREEN]: KEY_ART.green.color,
};
const COLLECTIBLE_COLOR = '#d4a017';
const GATE_BAR_COLOR = '#e6dff0';
const SYMBOL_INSET_PX = 9;
const GATE_BAR_COUNT = 3;
const KEY_SYMBOL_FONT = 'bold 18px sans-serif';
const DOOR_SYMBOL_COLOR = '#f4f1ea';
const WATER_SYMBOL = '≈';
const HINT_SYMBOL = '?';
const HINT_SYMBOL_COLOR = '#3d6fb0';
/** Fog hides what is on its Tiles, so every Fog Tile gets the same dimmed color. */
const FOG_COLOR = '#6b6862';
/** Positions outside the Level, and anything beyond the Fog, are drawn as empty. */
const OUTSIDE_COLOR = '#16171a';
const GUY_COLOR = '#c0504d';
const PAUSED_TEXT_COLOR = '#f4f1ea';
const PAUSED_FONT = 'bold 28px sans-serif';
const GUY_INSET_PX = 6;

function visibilityToColor(visibility: Visibility, tile: Tile | undefined): string | null {
  if (visibility === VISIBILITY.FOG) {
    return FOG_COLOR;
  }
  if (visibility === VISIBILITY.VIEWPORT && tile !== undefined) {
    return TILE_COLOR[tile];
  }
  return null;
}

/** A gold diamond on floor. */
function drawCollectibleSymbol(context: CanvasRenderingContext2D, left: number, top: number): void {
  const middle = TILE_SIZE_PX / 2;
  context.fillStyle = COLLECTIBLE_COLOR;
  context.beginPath();
  context.moveTo(left + middle, top + SYMBOL_INSET_PX);
  context.lineTo(left + TILE_SIZE_PX - SYMBOL_INSET_PX, top + middle);
  context.lineTo(left + middle, top + TILE_SIZE_PX - SYMBOL_INSET_PX);
  context.lineTo(left + SYMBOL_INSET_PX, top + middle);
  context.closePath();
  context.fill();
}

/** Vertical bars across the Tile. */
function drawGateSymbol(context: CanvasRenderingContext2D, left: number, top: number): void {
  const spacing = TILE_SIZE_PX / (GATE_BAR_COUNT + 1);
  context.fillStyle = GATE_BAR_COLOR;
  for (let bar = 1; bar <= GATE_BAR_COUNT; bar += 1) {
    context.fillRect(left + bar * spacing - 1, top + 3, 3, TILE_SIZE_PX - 6);
  }
}

/** A text glyph centered on the Tile. */
function drawGlyph(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  glyphColor: string,
  glyph: string,
): void {
  context.fillStyle = glyphColor;
  context.font = KEY_SYMBOL_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(glyph, left + TILE_SIZE_PX / 2, top + TILE_SIZE_PX / 2);
}

function drawKeyColorSymbol(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  symbolColor: string,
  color: KeyColor,
): void {
  drawGlyph(context, left, top, symbolColor, KEY_ART[color].symbol);
}

/** Light waves on the Water's color. */
function drawWaterSymbol(context: CanvasRenderingContext2D, left: number, top: number): void {
  drawGlyph(context, left, top, DOOR_SYMBOL_COLOR, WATER_SYMBOL);
}

/** The Water Gear's symbol in its color on floor. */
function drawWaterGearSymbol(context: CanvasRenderingContext2D, left: number, top: number): void {
  drawGlyph(context, left, top, GEAR_ART.water.color, GEAR_ART.water.symbol);
}

/** A question mark on floor. */
function drawHintSymbol(context: CanvasRenderingContext2D, left: number, top: number): void {
  drawGlyph(context, left, top, HINT_SYMBOL_COLOR, HINT_SYMBOL);
}

/** A Key is its color's symbol on floor; a Door is its color with the symbol in light. */
function drawKeyOrDoorSymbol(
  context: CanvasRenderingContext2D,
  tile: Tile,
  left: number,
  top: number,
): void {
  const keyColor = keyTileToKeyColor(tile);
  if (keyColor !== undefined) {
    drawKeyColorSymbol(context, left, top, KEY_ART[keyColor].color, keyColor);
    return;
  }
  const doorColor = doorTileToKeyColor(tile);
  if (doorColor !== undefined) {
    drawKeyColorSymbol(context, left, top, DOOR_SYMBOL_COLOR, doorColor);
  }
}

type SymbolDrawer = (context: CanvasRenderingContext2D, left: number, top: number) => void;

/** Placeholder art: simple symbols on the Tiles that hold an object (ADR-0001). */
const SYMBOL_DRAWER: Partial<Record<Tile, SymbolDrawer>> = {
  [TILE.COLLECTIBLE]: drawCollectibleSymbol,
  [TILE.GATE]: drawGateSymbol,
  [TILE.WATER]: drawWaterSymbol,
  [TILE.WATER_GEAR]: drawWaterGearSymbol,
  [TILE.HINT]: drawHintSymbol,
};

function drawSymbol(
  context: CanvasRenderingContext2D,
  tile: Tile,
  left: number,
  top: number,
): void {
  SYMBOL_DRAWER[tile]?.(context, left, top);
  drawKeyOrDoorSymbol(context, tile, left, top);
}

/**
 * Draws the Viewport and Fog around the Guy, scrolled so that guyDrawPosition sits at the
 * canvas's center while he slides between Tiles.
 */
function drawVision(
  context: CanvasRenderingContext2D,
  snapshot: Snapshot,
  guyDrawPosition: Position,
): void {
  context.fillStyle = OUTSIDE_COLOR;
  context.fillRect(0, 0, CANVAS_SIZE_PX, CANVAS_SIZE_PX);
  snapshot.vision.forEach((row, rowIndex) => {
    row.forEach((visibility, columnIndex) => {
      const x = snapshot.guy.x + columnIndex - FOG_RADIUS;
      const y = snapshot.guy.y + rowIndex - FOG_RADIUS;
      const tile = snapshot.tiles[y]?.[x];
      const color = visibilityToColor(visibility, tile);
      if (color === null) {
        return;
      }
      const left = (x - guyDrawPosition.x + FOG_RADIUS) * TILE_SIZE_PX;
      const top = (y - guyDrawPosition.y + FOG_RADIUS) * TILE_SIZE_PX;
      context.fillStyle = color;
      context.fillRect(left, top, TILE_SIZE_PX, TILE_SIZE_PX);
      if (visibility === VISIBILITY.VIEWPORT && tile !== undefined) {
        drawSymbol(context, tile, left, top);
      }
    });
  });
}

/** The view follows the Guy, so he is always drawn in the central Tile. */
function drawGuy(context: CanvasRenderingContext2D): void {
  context.fillStyle = GUY_COLOR;
  context.fillRect(
    FOG_RADIUS * TILE_SIZE_PX + GUY_INSET_PX,
    FOG_RADIUS * TILE_SIZE_PX + GUY_INSET_PX,
    TILE_SIZE_PX - 2 * GUY_INSET_PX,
    TILE_SIZE_PX - 2 * GUY_INSET_PX,
  );
}

/** guyDrawPosition is in Tiles and may be fractional while he slides between two Tiles. */
/** The canvas's 2D context, sized to the Fog. */
function getSizedContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  // Setting a canvas's size clears it and its context state, so only do it when it changes.
  if (canvas.width !== CANVAS_SIZE_PX || canvas.height !== CANVAS_SIZE_PX) {
    canvas.width = CANVAS_SIZE_PX;
    canvas.height = CANVAS_SIZE_PX;
  }
  return canvas.getContext('2d');
}

export function drawSnapshot(
  canvas: HTMLCanvasElement,
  snapshot: Snapshot,
  guyDrawPosition: Position,
): void {
  const context = getSizedContext(canvas);
  if (context === null) {
    return;
  }
  drawVision(context, snapshot, guyDrawPosition);
  drawGuy(context);
}

/** Covers the whole canvas, so the Level can't be studied while paused, and writes the text on it. */
export function drawPausedOverlay(canvas: HTMLCanvasElement, text: string): void {
  const context = getSizedContext(canvas);
  if (context === null) {
    return;
  }
  context.fillStyle = OUTSIDE_COLOR;
  context.fillRect(0, 0, CANVAS_SIZE_PX, CANVAS_SIZE_PX);
  context.fillStyle = PAUSED_TEXT_COLOR;
  context.font = PAUSED_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, CANVAS_SIZE_PX / 2, CANVAS_SIZE_PX / 2);
}
