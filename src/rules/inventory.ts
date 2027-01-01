import { GEAR, KEY_COLOR, TOOL } from 'src/constants';
import type { Gear, Inventory, KeyColor, Tool } from 'src/types/keys';

export function createInventory(): Inventory {
  return {
    gear: {
      [GEAR.CONVEYOR]: false,
      [GEAR.ICE]: false,
      [GEAR.LAVA]: false,
      [GEAR.WATER]: false,
    },
    keys: {
      [KEY_COLOR.BLUE]: 0,
      [KEY_COLOR.GREEN]: 0,
      [KEY_COLOR.RED]: 0,
      [KEY_COLOR.YELLOW]: 0,
    },
    tools: { [TOOL.GRAPPLING_HOOK]: 0, [TOOL.SLEDGEHAMMER]: 0 },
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

/** Adds change (+1 to pick one up, -1 to use one) to the count of one kind of Tool. */
export function inventoryToInventoryWithToolChange(
  inventory: Inventory,
  tool: Tool,
  change: number
): Inventory {
  return { ...inventory, tools: { ...inventory.tools, [tool]: inventory.tools[tool] + change } };
}

/**
 * The next kind of Tool carried after the selected one, or the first if none is selected;
 * undefined after the last.
 */
export function getNextTool(inventory: Inventory, selected: Tool | undefined): Tool | undefined {
  const tools = Object.values(TOOL);
  const later = selected === undefined ? tools : tools.slice(tools.indexOf(selected) + 1);
  return later.find((tool) => inventory.tools[tool] > 0);
}
