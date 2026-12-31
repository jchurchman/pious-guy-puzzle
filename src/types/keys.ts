import type { GEAR, KEY_COLOR, TOOL } from 'src/constants';

import type { ValueOf } from './utility';

export type KeyColor = ValueOf<typeof KEY_COLOR>;

export type KeyCounts = Readonly<Record<KeyColor, number>>;

export type Gear = ValueOf<typeof GEAR>;

export type Tool = ValueOf<typeof TOOL>;

/** What the Guy carries in the current Level. */
export interface Inventory {
  readonly gear: Readonly<Record<Gear, boolean>>;
  readonly keys: KeyCounts;
  /** How many of each Tool. */
  readonly tools: Readonly<Record<Tool, number>>;
}
