import type { Snapshot } from 'src/rules/game';
import type { Position } from 'src/rules/position';
import { TILE, type Tile } from 'src/rules/tiles';
import { FOG_SIZE, VISIBILITY, type Visibility } from 'src/rules/vision';

const TILE_SIZE_PX = 32;
const CANVAS_SIZE_PX = FOG_SIZE * TILE_SIZE_PX;
const FOG_RADIUS = (FOG_SIZE - 1) / 2;

/** Placeholder art: flat colors only (ADR-0001). */
const TILE_COLOR: Readonly<Record<Tile, string>> = {
  [TILE.WALL]: '#555b66',
  [TILE.FLOOR]: '#d9d4c7',
  [TILE.EXIT]: '#3a9d5d',
};
/** Fog hides what is on its Tiles, so every Fog Tile gets the same dimmed color. */
const FOG_COLOR = '#6b6862';
/** Positions outside the Level, and anything beyond the Fog, are drawn as empty. */
const OUTSIDE_COLOR = '#16171a';
const GUY_COLOR = '#c0504d';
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
      const color = visibilityToColor(visibility, snapshot.tiles[y]?.[x]);
      if (color === null) {
        return;
      }
      context.fillStyle = color;
      context.fillRect(
        (x - guyDrawPosition.x + FOG_RADIUS) * TILE_SIZE_PX,
        (y - guyDrawPosition.y + FOG_RADIUS) * TILE_SIZE_PX,
        TILE_SIZE_PX,
        TILE_SIZE_PX,
      );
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
export function drawSnapshot(
  canvas: HTMLCanvasElement,
  snapshot: Snapshot,
  guyDrawPosition: Position,
): void {
  const context = canvas.getContext('2d');
  if (context === null) {
    return;
  }
  // Setting a canvas's size clears it and its context state, so only do it when it changes.
  if (canvas.width !== CANVAS_SIZE_PX || canvas.height !== CANVAS_SIZE_PX) {
    canvas.width = CANVAS_SIZE_PX;
    canvas.height = CANVAS_SIZE_PX;
  }
  drawVision(context, snapshot, guyDrawPosition);
  drawGuy(context);
}
