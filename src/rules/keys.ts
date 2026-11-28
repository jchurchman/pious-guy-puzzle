import type { ValueOf } from 'src/types/utility';

export const KEY_COLOR = {
  RED: 'red',
  BLUE: 'blue',
  YELLOW: 'yellow',
  GREEN: 'green',
} as const;

export type KeyColor = ValueOf<typeof KEY_COLOR>;

export type KeyCounts = Readonly<Record<KeyColor, number>>;

/** What the Guy carries in the current Level. */
export interface Inventory {
  readonly keys: KeyCounts;
}

export function createInventory(): Inventory {
  return {
    keys: {
      [KEY_COLOR.RED]: 0,
      [KEY_COLOR.BLUE]: 0,
      [KEY_COLOR.YELLOW]: 0,
      [KEY_COLOR.GREEN]: 0,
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
  change: number,
): Inventory {
  return { ...inventory, keys: { ...inventory.keys, [color]: inventory.keys[color] + change } };
}
