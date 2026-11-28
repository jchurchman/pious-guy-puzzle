import { type Snapshot, TICKS_PER_SECOND } from 'src/rules/game';
import { type Gear, getKeyCount, hasGear, type KeyColor } from 'src/rules/keys';
import {
  collectiblesNeededToLabel,
  GEAR_LABEL,
  keyCountToLabel,
  levelNumberToLabel,
  secondsToTimeLabel,
} from 'src/strings/messages';

import { GEAR_ART, GEARS } from './gearArt';
import { KEY_ART, KEY_COLORS } from './keyArt';

/** Until the Level Sequence exists, the single playable Level is Level 1. */
const LEVEL_NUMBER = 1;

export interface PanelElements {
  readonly levelLabel: HTMLElement;
  readonly collectiblesLabel: HTMLElement;
  readonly timeLabel: HTMLElement;
  readonly keyCountLabels: Readonly<Record<KeyColor, HTMLElement>>;
  readonly gearRows: Readonly<Record<Gear, HTMLElement>>;
  readonly hintLabel: HTMLElement;
}

/** Fills the Inventory list with one row per Key color: its symbol, then a count label. */
export function createKeyCountLabels(
  inventoryList: HTMLElement,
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

/** Touches the DOM only when the text changes. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

/** Writes the side panel's text. */
export function drawPanel(panel: PanelElements, snapshot: Snapshot): void {
  setText(panel.levelLabel, levelNumberToLabel(LEVEL_NUMBER, snapshot.levelName));
  setText(panel.collectiblesLabel, collectiblesNeededToLabel(snapshot.collectiblesNeeded));
  setText(
    panel.timeLabel,
    secondsToTimeLabel(Math.floor(snapshot.elapsedTicks / TICKS_PER_SECOND)),
  );
  for (const color of KEY_COLORS) {
    const keyCount = getKeyCount(snapshot.inventory, color);
    setText(panel.keyCountLabels[color], keyCountToLabel(color, keyCount));
  }
  for (const gear of GEARS) {
    panel.gearRows[gear].hidden = !hasGear(snapshot.inventory, gear);
  }
  setText(panel.hintLabel, snapshot.hint ?? '');
  panel.hintLabel.hidden = snapshot.hint === undefined;
}
