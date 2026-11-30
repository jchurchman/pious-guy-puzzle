import type { Snapshot } from 'src/rules/game';
import { TICKS_PER_MOVE } from 'src/rules/game';
import type { Position } from 'src/rules/position';

/**
 * The Guy's last move, and where the Dirt Blocks were before and after it, so the renderer can
 * slide him and any block he pushed between Tiles. A block only moves when the Guy pushes it.
 */
export interface Motion {
  readonly from: Position;
  readonly to: Position;
  readonly dirtBlocksFrom: readonly Position[];
  readonly dirtBlocksTo: readonly Position[];
  /** Whole Ticks run since the move happened. */
  readonly ticksSinceMove: number;
}

export function createMotion(snapshot: Snapshot): Motion {
  return {
    from: snapshot.guy,
    to: snapshot.guy,
    dirtBlocksFrom: snapshot.dirtBlocks,
    dirtBlocksTo: snapshot.dirtBlocks,
    ticksSinceMove: TICKS_PER_MOVE,
  };
}

/** Call once per Tick with the Snapshot after it. */
export function advanceMotion(motion: Motion, snapshot: Snapshot): Motion {
  const { guy, dirtBlocks } = snapshot;
  if (guy.x !== motion.to.x || guy.y !== motion.to.y) {
    return {
      from: motion.to,
      to: guy,
      dirtBlocksFrom: motion.dirtBlocksTo,
      dirtBlocksTo: dirtBlocks,
      ticksSinceMove: 0,
    };
  }
  return { ...motion, ticksSinceMove: motion.ticksSinceMove + 1 };
}

/** How far through the slide, from 0 to 1, a move lasting TICKS_PER_MOVE Ticks is. */
function getProgress(motion: Motion, tickFraction: number): number {
  return Math.min(1, (motion.ticksSinceMove + tickFraction) / TICKS_PER_MOVE);
}

function getSlidePosition(from: Position, to: Position, progress: number): Position {
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
}

/** Where to draw the Guy, in Tiles. */
export function getGuyDrawPosition(motion: Motion, tickFraction: number): Position {
  return getSlidePosition(motion.from, motion.to, getProgress(motion, tickFraction));
}

function isSamePosition(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Where to draw each Dirt Block, in Tiles, in the Snapshot's order. A block that was not already
 * where it is now was pushed out of the Tile the Guy moved into, so it slides from there. (Blocks
 * are matched by position, not index: a block sunk in Water drops out of the list.)
 */
export function getDirtBlockDrawPositions(motion: Motion, tickFraction: number): Position[] {
  const progress = getProgress(motion, tickFraction);
  return motion.dirtBlocksTo.map((to) => {
    const wasHere = motion.dirtBlocksFrom.some((from) => isSamePosition(from, to));
    return wasHere ? to : getSlidePosition(motion.to, to, progress);
  });
}
