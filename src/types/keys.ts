import type { GEAR, KEY_COLOR } from 'src/constants';

import type { ValueOf } from './utility';

export type KeyColor = ValueOf<typeof KEY_COLOR>;

export type KeyCounts = Readonly<Record<KeyColor, number>>;

export type Gear = ValueOf<typeof GEAR>;

/** What the Guy carries in the current Level. */
export interface Inventory {
  readonly gear: Readonly<Record<Gear, boolean>>;
  readonly keys: KeyCounts;
  readonly sledgehammers: number;
}
