import type { Snapshot } from 'src/types/game';
import type { Position } from 'src/types/position';

/**
 * How long a move between Tiles is drawn for. Only for show: shorter than TICKS_PER_MOVE, so a
 * walking Guy snaps to the next Tile and stands there until he may move again, rather than gliding.
 * No longer than TICKS_PER_SLIDE, so each step on Ice is drawn out before the next begins.
 */
const TWEEN_TICKS = 2;

/** Something that last moved from one Tile to another, being drawn on its way. */
interface Tween {
  readonly from: Position;
  /** Whole Ticks run since the move happened. */
  readonly ticksSinceMove: number;
  readonly to: Position;
}

/** The last moves of the Guy and each Dirt Block, so the renderer can slide them between Tiles. */
export interface Motion {
  /** In the Snapshot's Dirt Block order. */
  readonly dirtBlocks: readonly Tween[];
  /** The Snapshot's elapsedTicks; unchanged while no Ticks of game time pass. */
  readonly elapsedTicks: number;
  readonly guy: Tween;
}

function createRestingTween(position: Position): Tween {
  return { from: position, ticksSinceMove: TWEEN_TICKS, to: position };
}

export function createMotion(snapshot: Snapshot): Motion {
  return {
    dirtBlocks: snapshot.dirtBlocks.map(createRestingTween),
    elapsedTicks: snapshot.elapsedTicks,
    guy: createRestingTween(snapshot.guy),
  };
}

function isSamePosition(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}

function ageTween(tween: Tween): Tween {
  return { ...tween, ticksSinceMove: tween.ticksSinceMove + 1 };
}

/** A block is followed by where it is, not its index: a block lost in a Hazard drops out. */
function getDirtBlockTween(motion: Motion, snapshot: Snapshot, position: Position): Tween {
  const move = snapshot.dirtBlockMoves.find(({ to }) => isSamePosition(to, position));
  if (move !== undefined) {
    return { from: move.from, ticksSinceMove: 0, to: position };
  }
  const tween = motion.dirtBlocks.find(({ to }) => isSamePosition(to, position));
  return tween === undefined ? createRestingTween(position) : ageTween(tween);
}

/** Call once per Tick with the Snapshot after it. */
export function advanceMotion(motion: Motion, snapshot: Snapshot): Motion {
  const { dirtBlocks, elapsedTicks, guy } = snapshot;
  if (elapsedTicks === motion.elapsedTicks) {
    return {
      ...motion,
      dirtBlocks: motion.dirtBlocks.map(ageTween),
      guy: ageTween(motion.guy),
    };
  }
  return {
    dirtBlocks: dirtBlocks.map((position) => getDirtBlockTween(motion, snapshot, position)),
    elapsedTicks,
    guy: isSamePosition(guy, motion.guy.to)
      ? ageTween(motion.guy)
      : { from: motion.guy.to, ticksSinceMove: 0, to: guy },
  };
}

/** Where to draw a Tween, in Tiles, sliding from one Tile to the next. */
function getDrawPosition({ from, ticksSinceMove, to }: Tween, tickFraction: number): Position {
  const progress = Math.min(1, (ticksSinceMove + tickFraction) / TWEEN_TICKS);
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
}

/** Where to draw the Guy, in Tiles. */
export function getGuyDrawPosition(motion: Motion, tickFraction: number): Position {
  return getDrawPosition(motion.guy, tickFraction);
}

/** Where to draw each Dirt Block, in Tiles, in the Snapshot's order. */
export function getDirtBlockDrawPositions(motion: Motion, tickFraction: number): Position[] {
  return motion.dirtBlocks.map((tween) => getDrawPosition(tween, tickFraction));
}
