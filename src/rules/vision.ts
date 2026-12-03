import type { ValueOf } from 'src/types/utility';

import type { Position } from './position';
import type { Tile } from './tiles';

/** Width and height, in Tiles, of the square the Player sees clearly. Odd, so the Guy is central. */
export const VIEWPORT_SIZE = 7;

/** Width and height, in Tiles, of the Viewport plus the Fog ringed around it. */
export const FOG_SIZE = 11;

export const VISIBILITY = {
  VIEWPORT: 'viewport',
  FOG: 'fog',
  OUTSIDE: 'outside',
} as const;

export type Visibility = ValueOf<typeof VISIBILITY>;

function isInsideLevel(tiles: readonly (readonly Tile[])[], position: Position): boolean {
  return tiles[position.y]?.[position.x] !== undefined;
}

/** Whether a position within the Fog's square sits inside the smaller Viewport. */
function isInViewport(offset: Position): boolean {
  const viewportRadius = (VIEWPORT_SIZE - 1) / 2;
  return Math.abs(offset.x) <= viewportRadius && Math.abs(offset.y) <= viewportRadius;
}

/**
 * The FOG_SIZE × FOG_SIZE square centered on the Guy, row by row: row 0, column 0 is the
 * position (guy.x - (FOG_SIZE - 1) / 2, guy.y - (FOG_SIZE - 1) / 2).
 */
export function getVision(
  tiles: readonly (readonly Tile[])[],
  guy: Position,
): readonly (readonly Visibility[])[] {
  const fogRadius = (FOG_SIZE - 1) / 2;
  return Array.from({ length: FOG_SIZE }, (_, row) =>
    Array.from({ length: FOG_SIZE }, (_, column) => {
      const offset = { x: column - fogRadius, y: row - fogRadius };
      if (!isInsideLevel(tiles, { x: guy.x + offset.x, y: guy.y + offset.y })) {
        return VISIBILITY.OUTSIDE;
      }
      return isInViewport(offset) ? VISIBILITY.VIEWPORT : VISIBILITY.FOG;
    }),
  );
}
