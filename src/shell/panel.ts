import type { Snapshot } from 'src/rules/game';
import { getKeyCount, type KeyColor } from 'src/rules/keys';
import {
  collectiblesNeededToLabel,
  keyCountToLabel,
  levelNumberToLabel,
} from 'src/strings/messages';

import { KEY_ART, KEY_COLORS } from './keyArt';

/** Until the Level Sequence exists, the single playable Level is Level 1. */
const LEVEL_NUMBER = 1;

export interface PanelElements {
  readonly levelLabel: HTMLElement;
  readonly collectiblesLabel: HTMLElement;
  readonly keyCountLabels: Readonly<Record<KeyColor, HTMLElement>>;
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
  for (const color of KEY_COLORS) {
    const keyCount = getKeyCount(snapshot.inventory, color);
    setText(panel.keyCountLabels[color], keyCountToLabel(color, keyCount));
  }
}
