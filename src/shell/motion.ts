import { TICKS_PER_MOVE } from 'src/rules/game';
import type { Position } from 'src/rules/position';

/** The Guy's last move, so the renderer can slide him between Tiles. */
export interface GuyMotion {
  readonly from: Position;
  readonly to: Position;
  /** Whole Ticks run since the move happened. */
  readonly ticksSinceMove: number;
}

export function createGuyMotion(guy: Position): GuyMotion {
  return { from: guy, to: guy, ticksSinceMove: TICKS_PER_MOVE };
}

/** Call once per Tick with where the Guy is after it. */
export function advanceGuyMotion(motion: GuyMotion, guy: Position): GuyMotion {
  if (guy.x !== motion.to.x || guy.y !== motion.to.y) {
    return { from: motion.to, to: guy, ticksSinceMove: 0 };
  }
  return { ...motion, ticksSinceMove: motion.ticksSinceMove + 1 };
}

/** Where to draw the Guy, in Tiles: a slide from `from` to `to` lasting TICKS_PER_MOVE Ticks. */
export function getGuyDrawPosition(motion: GuyMotion, tickFraction: number): Position {
  const progress = Math.min(1, (motion.ticksSinceMove + tickFraction) / TICKS_PER_MOVE);
  return {
    x: motion.from.x + (motion.to.x - motion.from.x) * progress,
    y: motion.from.y + (motion.to.y - motion.from.y) * progress,
  };
}
