import type { Snapshot } from 'src/rules/game';
import type { Position } from 'src/rules/position';
import { TILE, type Tile } from 'src/rules/tiles';

const TILE_SIZE_PX = 32;

/** Placeholder art: flat colors only (ADR-0001). */
const TILE_COLOR: Readonly<Record<Tile, string>> = {
  [TILE.WALL]: '#555b66',
  [TILE.FLOOR]: '#d9d4c7',
  [TILE.EXIT]: '#3a9d5d',
};
const GUY_COLOR = '#c0504d';
const GUY_INSET_PX = 6;

function drawTiles(context: CanvasRenderingContext2D, snapshot: Snapshot): void {
  snapshot.tiles.forEach((row, y) => {
    row.forEach((tile, x) => {
      context.fillStyle = TILE_COLOR[tile];
      context.fillRect(x * TILE_SIZE_PX, y * TILE_SIZE_PX, TILE_SIZE_PX, TILE_SIZE_PX);
    });
  });
}

/** guy is in Tiles and may be fractional while he slides between two Tiles. */
function drawGuy(context: CanvasRenderingContext2D, guy: Position): void {
  context.fillStyle = GUY_COLOR;
  context.fillRect(
    guy.x * TILE_SIZE_PX + GUY_INSET_PX,
    guy.y * TILE_SIZE_PX + GUY_INSET_PX,
    TILE_SIZE_PX - 2 * GUY_INSET_PX,
    TILE_SIZE_PX - 2 * GUY_INSET_PX,
  );
}

export function drawSnapshot(
  canvas: HTMLCanvasElement,
  snapshot: Snapshot,
  guyDrawPosition: Position,
): void {
  const context = canvas.getContext('2d');
  if (context === null) {
    return;
  }
  const width = (snapshot.tiles[0]?.length ?? 0) * TILE_SIZE_PX;
  const height = snapshot.tiles.length * TILE_SIZE_PX;
  // Setting a canvas's size clears it and its context state, so only do it when it changes.
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  drawTiles(context, snapshot);
  drawGuy(context, guyDrawPosition);
}
