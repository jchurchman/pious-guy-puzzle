import { GEAR, KEY_COLOR, TICKS_PER_SECOND, TOOL } from 'src/constants';
import { getKeyCount, hasGear } from 'src/rules/inventory';
import {
  gearToLabel,
  keyCountToLabel,
  levelNumberToCounterText,
  MESSAGES,
  toolCountToLabel,
} from 'src/strings/messages';
import type { Snapshot } from 'src/types/game';
import type { Gear, KeyColor, Tool } from 'src/types/keys';

import { GEAR_SPRITE, KEY_SPRITE, TOOL_SPRITE } from './constants';
import { createSpriteElement } from './sprites';
import type { Sprite } from './constants';

/** Key colors in the order the panel lists them. */
const KEY_COLORS: readonly KeyColor[] = Object.values(KEY_COLOR);

/** Gear in the order the panel lists it. */
const GEARS: readonly Gear[] = Object.values(GEAR);

/** Tools in the order the panel lists them. */
const TOOLS: readonly Tool[] = Object.values(TOOL);

/** An Inventory slot: one Tile-sized place for one kind of object. */
interface Slot {
  /** How many are held, shown in the corner when more than one. */
  readonly count: HTMLElement;
  readonly element: HTMLElement;
}

export interface Panel {
  readonly collectibles: HTMLElement;
  readonly gearSlots: Readonly<Record<Gear, Slot>>;
  readonly hint: HTMLElement;
  readonly keySlots: Readonly<Record<KeyColor, Slot>>;
  readonly level: HTMLElement;
  readonly stats: HTMLElement;
  readonly time: HTMLElement;
  readonly toolSlots: Readonly<Record<Tool, Slot>>;
}

function createSlot(sprite: Sprite): Slot {
  const element = document.createElement('span');
  element.className = 'slot';
  element.setAttribute('role', 'img');
  const count = document.createElement('span');
  count.className = 'slot-count';
  element.append(createSpriteElement(sprite), count);
  return { count, element };
}

function createSlots<Kind extends string>(
  kinds: readonly Kind[],
  sprites: Readonly<Record<Kind, Sprite>>
): Readonly<Record<Kind, Slot>> {
  const entries = kinds.map((kind) => [kind, createSlot(sprites[kind])] as const);
  return Object.fromEntries(entries) as Record<Kind, Slot>;
}

function writeText(root: ParentNode, selector: string, text: string): void {
  const element = root.querySelector(selector);
  if (element !== null) {
    element.textContent = text;
  }
}

function writePanelHeadings(root: ParentNode): void {
  writeText(root, '#level-heading', MESSAGES.LEVEL);
  writeText(root, '#time-heading', MESSAGES.TIME);
  writeText(root, '#collectibles-heading', MESSAGES.COLLECTIBLES_NEEDED);
  writeText(root, '#carried-heading', MESSAGES.CARRIED);
  writeText(root, '#tools-heading', MESSAGES.TOOLS);
}

/**
 * Writes the panel's headings and fills its Inventory grids with empty slots. Undefined when the
 * page lacks a counter, the Hint or a grid.
 */
export function createPanel(root: ParentNode): Panel | undefined {
  const collectibles = root.querySelector<HTMLElement>('#collectibles-value');
  const hint = root.querySelector<HTMLElement>('#hint');
  const level = root.querySelector<HTMLElement>('#level-value');
  const stats = root.querySelector<HTMLElement>('#stats');
  const time = root.querySelector<HTMLElement>('#time-value');
  const carried = root.querySelector<HTMLElement>('#carried');
  const tools = root.querySelector<HTMLElement>('#tools');
  if (
    collectibles === null ||
    hint === null ||
    level === null ||
    stats === null ||
    time === null ||
    carried === null ||
    tools === null
  ) {
    return undefined;
  }
  writePanelHeadings(root);
  const keySlots = createSlots(KEY_COLORS, KEY_SPRITE);
  const gearSlots = createSlots(GEARS, GEAR_SPRITE);
  const toolSlots = createSlots(TOOLS, TOOL_SPRITE);
  carried.append(
    ...KEY_COLORS.map((color) => keySlots[color].element),
    ...GEARS.map((gear) => gearSlots[gear].element)
  );
  tools.append(...TOOLS.map((tool) => toolSlots[tool].element));
  return { collectibles, gearSlots, hint, keySlots, level, stats, time, toolSlots };
}

/** Touches the DOM only when the text changes. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function drawSlot({ count, element }: Slot, heldCount: number, label: string): void {
  element.classList.toggle('slot-empty', heldCount === 0);
  setText(count, heldCount > 1 ? String(heldCount) : '');
  if (element.getAttribute('aria-label') !== label) {
    element.setAttribute('aria-label', label);
  }
}

function drawInventory(panel: Panel, { inventory, selectedTool }: Snapshot): void {
  for (const color of KEY_COLORS) {
    const keyCount = getKeyCount(inventory, color);
    drawSlot(panel.keySlots[color], keyCount, keyCountToLabel(color, keyCount));
  }
  for (const gear of GEARS) {
    const carried = hasGear(inventory, gear);
    drawSlot(panel.gearSlots[gear], Number(carried), gearToLabel(gear, carried));
  }
  for (const tool of TOOLS) {
    const count = inventory.tools[tool];
    const isSelected = tool === selectedTool;
    panel.toolSlots[tool].element.classList.toggle('slot-selected', isSelected);
    drawSlot(panel.toolSlots[tool], count, toolCountToLabel(tool, count, isSelected));
  }
}

/** While the Guy stands on a Hint Tile, the Hint takes the stats block's place. */
function drawHint(panel: Panel, hint: string | undefined): void {
  setText(panel.hint, hint ?? '');
  panel.hint.hidden = hint === undefined;
  panel.stats.style.visibility = hint === undefined ? 'visible' : 'hidden';
}

/**
 * Whole seconds elapsed in Casual mode. In Countdown mode, whole seconds remaining rounded up,
 * so 0 shows only once the time has run out.
 */
function getShownSeconds(snapshot: Snapshot): number {
  return snapshot.remainingTicks === undefined
    ? Math.floor(snapshot.elapsedTicks / TICKS_PER_SECOND)
    : Math.ceil(snapshot.remainingTicks / TICKS_PER_SECOND);
}

/** Writes the side panel. levelNumber is the Level's position in the Level Sequence. */
export function drawPanel(panel: Panel, snapshot: Snapshot, levelNumber: number): void {
  setText(panel.level, levelNumberToCounterText(levelNumber, snapshot.levelName));
  setText(panel.collectibles, String(snapshot.collectiblesRemaining));
  setText(panel.time, String(getShownSeconds(snapshot)));
  drawInventory(panel, snapshot);
  drawHint(panel, snapshot.hint);
}
