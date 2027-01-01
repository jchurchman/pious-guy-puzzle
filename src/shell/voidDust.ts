import type { Position } from 'src/types/position';

/** Each Void Tile gets one chance of a speck per cycle, of which the drift takes the first part. */
const DUST_CYCLE_MS = 4000;
const DUST_DRIFT_MS = 2000;
/** About one Void Tile in this many has a speck in any cycle. */
const DUST_RARITY = 5;
/** How far the speck travels each way from the middle of its path, up and to the right. */
const DUST_DRIFT_PX = 8;

/** The speck's pixels, head first, as `voidDust` draws them in scripts/sprites/draw.mjs. */
const DUST_PIXELS = [
  { color: '#8d8a80', x: 19, y: 11 },
  { color: '#3c3a36', x: 18, y: 12 },
  { color: '#1f1e1c', x: 17, y: 13 },
] as const;

/** The usual integer-hash multiplier and seed: odd, with their bits well mixed. */
const HASH_MULTIPLIER = 0x45d9f3b;
const HASH_SEED = 0x9e3779b9;

/** Scatters neighbouring inputs widely; the same inputs always give the same number. */
function hash(...values: readonly number[]): number {
  return values.reduce((seed, value) => {
    const mixed = Math.imul(seed ^ value, HASH_MULTIPLIER);
    return (mixed ^ (mixed >>> 16)) >>> 0;
  }, HASH_SEED);
}

/** Draws the speck of dust drifting through a Void Tile at this time, if it has one. */
export function drawVoidDust(
  context: CanvasRenderingContext2D,
  position: Position,
  left: number,
  top: number,
  clockMs: number
): void {
  const tileClockMs = clockMs + (hash(position.x, position.y) % DUST_CYCLE_MS);
  const cycle = Math.floor(tileClockMs / DUST_CYCLE_MS);
  const driftMs = tileClockMs % DUST_CYCLE_MS;
  if (driftMs >= DUST_DRIFT_MS || hash(position.x, position.y, cycle) % DUST_RARITY !== 0) {
    return;
  }
  const drift = Math.round((driftMs / DUST_DRIFT_MS) * 2 * DUST_DRIFT_PX) - DUST_DRIFT_PX;
  DUST_PIXELS.forEach((pixel) => {
    context.fillStyle = pixel.color;
    context.fillRect(left + pixel.x + drift, top + pixel.y - drift, 1, 1);
  });
}
