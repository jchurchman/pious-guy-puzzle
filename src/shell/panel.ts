import { GEAR, KEY_COLOR, TICKS_PER_SECOND } from 'src/constants';
import { getKeyCount, hasGear } from 'src/rules/keys';
import {
  collectiblesNeededToLabel,
  dynamiteCountToLabel,
  GEAR_LABEL,
  keyCountToLabel,
  levelNumberToLabel,
  secondsToTimeLabel,
} from 'src/strings/messages';
import type { Snapshot } from 'src/types/game';
import type { Gear, KeyColor } from 'src/types/keys';

import { DYNAMITE_ART, GEAR_ART, KEY_ART } from './constants';

/** Key colors in the order the panel lists them. */
export const KEY_COLORS: readonly KeyColor[] = Object.values(KEY_COLOR);

/** Gear in the order the panel lists it. */
export const GEARS: readonly Gear[] = Object.values(GEAR);

export interface PanelElements {
  readonly collectiblesLabel: HTMLElement;
  readonly dynamiteCountLabel: HTMLElement;
  readonly gearRows: Readonly<Record<Gear, HTMLElement>>;
  readonly hintLabel: HTMLElement;
  readonly keyCountLabels: Readonly<Record<KeyColor, HTMLElement>>;
  readonly levelLabel: HTMLElement;
  readonly timeLabel: HTMLElement;
}

/** Fills the Inventory list with one row per Key color: its symbol, then a count label. */
export function createKeyCountLabels(
  inventoryList: HTMLElement
): Readonly<Record<KeyColor, HTMLElement>> {
  const entries = KEY_COLORS.map((color) => {
    const row = document.createElement('li');
    const symbol = document.createElement('span');
    symbol.textContent = KEY_ART[color].symbol;
    symbol.style.color = KEY_ART[color].color;
    const label = document.createElement('span');
    row.append(symbol, ' ', label);
    inventoryList.append(row);
    return [color, label] as const;
  });
  return Object.fromEntries(entries) as Record<KeyColor, HTMLElement>;
}

/** Adds one hidden Inventory row per Gear: its symbol and name, shown while the Guy carries it. */
export function createGearRows(inventoryList: HTMLElement): Readonly<Record<Gear, HTMLElement>> {
  const entries = GEARS.map((gear) => {
    const row: HTMLElement = document.createElement('li');
    const symbol = document.createElement('span');
    symbol.textContent = GEAR_ART[gear].symbol;
    symbol.style.color = GEAR_ART[gear].color;
    row.append(symbol, ' ', GEAR_LABEL[gear]);
    row.hidden = true;
    inventoryList.append(row);
    return [gear, row] as const;
  });
  return Object.fromEntries(entries) as Record<Gear, HTMLElement>;
}

/** Adds the Inventory row for Dynamite: its symbol, then a count label. */
export function createDynamiteCountLabel(inventoryList: HTMLElement): HTMLElement {
  const row = document.createElement('li');
  const symbol = document.createElement('span');
  symbol.textContent = DYNAMITE_ART.symbol;
  symbol.style.color = DYNAMITE_ART.color;
  const label = document.createElement('span');
  row.append(symbol, ' ', label);
  inventoryList.append(row);
  return label;
}

/** Touches the DOM only when the text changes. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) {
    element.textContent = text;
  }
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

/** Writes the side panel's text. levelNumber is the Level's position in the Level Sequence. */
export function drawPanel(panel: PanelElements, snapshot: Snapshot, levelNumber: number): void {
  setText(panel.levelLabel, levelNumberToLabel(levelNumber, snapshot.levelName));
  setText(panel.collectiblesLabel, collectiblesNeededToLabel(snapshot.collectiblesNeeded));
  setText(panel.timeLabel, secondsToTimeLabel(getShownSeconds(snapshot)));
  for (const color of KEY_COLORS) {
    const keyCount = getKeyCount(snapshot.inventory, color);
    setText(panel.keyCountLabels[color], keyCountToLabel(color, keyCount));
  }
  for (const gear of GEARS) {
    panel.gearRows[gear].hidden = !hasGear(snapshot.inventory, gear);
  }
  setText(panel.dynamiteCountLabel, dynamiteCountToLabel(snapshot.inventory.dynamite));
  setText(panel.hintLabel, snapshot.hint ?? '');
  panel.hintLabel.hidden = snapshot.hint === undefined;
}
