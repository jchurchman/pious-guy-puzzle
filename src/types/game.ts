import type { GAME_STATUS } from 'src/constants';

import type { DeathReason } from './death';
import type { Direction } from './direction';
import type { Inventory, Tool } from './keys';
import type { Move, Position } from './position';
import type { Tile } from './tiles';
import type { ValueOf } from './utility';
import type { Visibility } from './vision';

export type GameStatus = ValueOf<typeof GAME_STATUS>;

/** A read-only view of a game, for the shell to draw and tests to assert on. */
export interface Snapshot {
  /**
   * The way the held direction went to a Tool on the last Tick instead of moving the Guy: aiming
   * a selected one, or still held after using one. Undefined otherwise.
   */
  readonly aim: Direction | undefined;
  /** How many Collectibles are left in the Level for the Guy to collect. */
  readonly collectiblesRemaining: number;
  /**
   * The way the Conveyor under the Guy is carrying him; undefined while none is, including when
   * the way ahead is blocked.
   */
  readonly conveyor: Direction | undefined;
  /** Why the Guy died, while status is DEAD; undefined otherwise. */
  readonly deathReason: DeathReason | undefined;
  /** The Dirt Block moves made on the last Tick, pushed or sliding. */
  readonly dirtBlockMoves: readonly Move[];
  /**
   * Each Dirt Block's position; a block lost in a Hazard drops out. The Tiles under a
   * block read as Stone Floor, except Ice and the ground under a crushed Guy: any object there is
   * hidden until the block is pushed off.
   */
  readonly dirtBlocks: readonly Position[];
  /** Ticks that have passed since the Level was Started; 0 before then. */
  readonly elapsedTicks: number;
  readonly guy: Position;
  /** The message of the Hint Tile the Guy stands on; undefined when he is on none. */
  readonly hint: string | undefined;
  readonly inventory: Inventory;
  readonly levelName: string | undefined;
  /** Countdown mode only: Ticks left of the Time Limit; undefined in Casual mode. */
  readonly remainingTicks: number | undefined;
  /** The Tool the next direction will use; undefined while none is selected. */
  readonly selectedTool: Tool | undefined;
  /** The way the Guy is sliding on Ice; undefined while he is not. */
  readonly slide: Direction | undefined;
  readonly status: GameStatus;
  readonly tiles: readonly (readonly Tile[])[];
  /** Which of the FOG_SIZE × FOG_SIZE positions centered on the Guy are Viewport, Fog or outside. */
  readonly vision: readonly (readonly Visibility[])[];
}
