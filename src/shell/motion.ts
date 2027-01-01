import { TICKS_PER_MOVE } from 'src/constants';
import type { Snapshot } from 'src/types/game';
import type { Position } from 'src/types/position';

/**
 * How long a move between Tiles is drawn for. Only for show: shorter than TICKS_PER_MOVE, so a
 * walking Guy snaps to the next Tile and stands there until he may move again, rather than gliding.
 * No longer than TICKS_PER_SLIDE, so each step on Ice is drawn out before the next begins.
 */
const TWEEN_TICKS = 2;

/** The Grappling Hook moves him every Tick, so each Tile of a pull is drawn over one. */
const PULL_TWEEN_TICKS = 1;

/**
 * The Guy's last move, and where the Dirt Blocks were before and after it, so the renderer can
 * slide him and any block he pushed between Tiles. A block only moves when the Guy pushes it.
 */
export interface Motion {
  readonly dirtBlocksFrom: readonly Position[];
  readonly dirtBlocksTo: readonly Position[];
  readonly from: Position;
  /** Whether the Grappling Hook was still pulling him after the last Tick. */
  readonly isPulling: boolean;
  /** Whole Ticks run since the move happened. */
  readonly ticksSinceMove: number;
  readonly to: Position;
  /** How many Ticks the last move is drawn over. */
  readonly tweenTicks: number;
}

export function createMotion(snapshot: Snapshot): Motion {
  return {
    dirtBlocksFrom: snapshot.dirtBlocks,
    dirtBlocksTo: snapshot.dirtBlocks,
    from: snapshot.guy,
    isPulling: false,
    ticksSinceMove: TICKS_PER_MOVE,
    to: snapshot.guy,
    tweenTicks: TWEEN_TICKS,
  };
}

/** Call once per Tick with the Snapshot after it. */
export function advanceMotion(motion: Motion, snapshot: Snapshot): Motion {
  const { dirtBlocks, guy } = snapshot;
  const isPulling = snapshot.pull !== undefined;
  if (guy.x !== motion.to.x || guy.y !== motion.to.y) {
    return {
      dirtBlocksFrom: motion.dirtBlocksTo,
      dirtBlocksTo: dirtBlocks,
      from: motion.to,
      isPulling,
      ticksSinceMove: 0,
      to: guy,
      tweenTicks: motion.isPulling || isPulling ? PULL_TWEEN_TICKS : TWEEN_TICKS,
    };
  }
  return { ...motion, isPulling, ticksSinceMove: motion.ticksSinceMove + 1 };
}

/** How far through its slide, from 0 to 1, the last move is. */
function getProgress(motion: Motion, tickFraction: number): number {
  return Math.min(1, (motion.ticksSinceMove + tickFraction) / motion.tweenTicks);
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
 * are matched by position, not index: a block lost in a Hazard drops out of the list.)
 */
export function getDirtBlockDrawPositions(motion: Motion, tickFraction: number): Position[] {
  const progress = getProgress(motion, tickFraction);
  return motion.dirtBlocksTo.map((to) => {
    const wasHere = motion.dirtBlocksFrom.some((from) => isSamePosition(from, to));
    return wasHere ? to : getSlidePosition(motion.to, to, progress);
  });
}
