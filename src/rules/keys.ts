import type { ValueOf } from 'src/types/utility';

/* eslint-disable perfectionist/sort-objects */
export const KEY_COLOR = {
  RED: 'red',
  BLUE: 'blue',
  YELLOW: 'yellow',
  GREEN: 'green',
} as const;
/* eslint-enable perfectionist/sort-objects */

export type KeyColor = ValueOf<typeof KEY_COLOR>;

export type KeyCounts = Readonly<Record<KeyColor, number>>;

/** Each Gear makes one kind of Hazard safe for the rest of the Level. */
export const GEAR = {
  WATER: 'water',
} as const;

export type Gear = ValueOf<typeof GEAR>;

/** What the Guy carries in the current Level. */
export interface Inventory {
  /** How many sticks of Dynamite he carries. */
  readonly dynamite: number;
  /** Whether he carries each Gear. */
  readonly gear: Readonly<Record<Gear, boolean>>;
  readonly keys: KeyCounts;
}

export function createInventory(): Inventory {
  return {
    dynamite: 0,
    gear: { [GEAR.WATER]: false },
    keys: {
      [KEY_COLOR.BLUE]: 0,
      [KEY_COLOR.GREEN]: 0,
      [KEY_COLOR.RED]: 0,
      [KEY_COLOR.YELLOW]: 0,
    },
  };
}

export function getKeyCount(inventory: Inventory, color: KeyColor): number {
  return inventory.keys[color];
}

/** Adds change (+1 to pick a Key up, -1 to spend one) to the count of one color. */
export function inventoryToInventoryWithKeyChange(
  inventory: Inventory,
  color: KeyColor,
  change: number
): Inventory {
  return { ...inventory, keys: { ...inventory.keys, [color]: inventory.keys[color] + change } };
}

export function hasGear(inventory: Inventory, gear: Gear): boolean {
  return inventory.gear[gear];
}

export function inventoryToInventoryWithGear(inventory: Inventory, gear: Gear): Inventory {
  return { ...inventory, gear: { ...inventory.gear, [gear]: true } };
}

/** Adds change (+1 to pick a stick up, -1 to use one) to the Dynamite count. */
export function inventoryToInventoryWithDynamiteChange(
  inventory: Inventory,
  change: number
): Inventory {
  return { ...inventory, dynamite: inventory.dynamite + change };
}
