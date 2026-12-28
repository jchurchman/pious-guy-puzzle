import { GEAR, KEY_COLOR, TICKS_PER_SECOND, TILE } from 'src/constants';
import { getKeyCount, hasGear } from 'src/rules/inventory';
import {
  collectiblesRemainingToLabel,
  GEAR_LABEL,
  keyCountToLabel,
  levelNumberToLabel,
  secondsToTimeLabel,
  sledgehammerCountToLabel,
} from 'src/strings/messages';
import type { Snapshot } from 'src/types/game';
import type { Gear, KeyColor } from 'src/types/keys';

import { GEAR_SPRITE, KEY_SPRITE, TILE_SPRITE } from './constants';
import { createSpriteElement } from './sprites';
import type { Sprite } from './constants';

/** Key colors in the order the panel lists them. */
export const KEY_COLORS: readonly KeyColor[] = Object.values(KEY_COLOR);

/** Gear in the order the panel lists it. */
export const GEARS: readonly Gear[] = Object.values(GEAR);

export interface PanelElements {
  readonly collectiblesLabel: HTMLElement;
  readonly gearRows: Readonly<Record<Gear, HTMLElement>>;
  readonly hintLabel: HTMLElement;
  readonly keyCountLabels: Readonly<Record<KeyColor, HTMLElement>>;
  readonly levelLabel: HTMLElement;
  readonly sledgehammerCountLabel: HTMLElement;
  readonly timeLabel: HTMLElement;
}

/** An Inventory row and the label inside it that shows a count. */
export interface CountRow {
  readonly label: HTMLElement;
  readonly row: HTMLElement;
}

/** The Inventory rows for Keys, in KEY_COLORS order, and each row's count label by color. */
export interface KeyCountRows {
  readonly labels: Readonly<Record<KeyColor, HTMLElement>>;
  readonly rows: readonly HTMLElement[];
}

function createCountRow(sprite: Sprite): CountRow {
  const row = document.createElement('li');
  const label = document.createElement('span');
  row.append(createSpriteElement(sprite), ' ', label);
  return { label, row };
}

/** One Inventory row per Key color: its sprite, then a count label. */
export function createKeyCountRows(): KeyCountRows {
  const entries = KEY_COLORS.map((color) => [color, createCountRow(KEY_SPRITE[color])] as const);
  const labelEntries = entries.map(([color, countRow]) => [color, countRow.label] as const);
  return {
    labels: Object.fromEntries(labelEntries) as Record<KeyColor, HTMLElement>,
    rows: entries.map(([, countRow]) => countRow.row),
  };
}

/** One hidden Inventory row per Gear: its sprite and name, shown while the Guy carries it. */
export function createGearRows(): Readonly<Record<Gear, HTMLElement>> {
  const entries = GEARS.map((gear) => {
    const row: HTMLElement = document.createElement('li');
    row.append(createSpriteElement(GEAR_SPRITE[gear]), ' ', GEAR_LABEL[gear]);
    row.hidden = true;
    return [gear, row] as const;
  });
  return Object.fromEntries(entries) as Record<Gear, HTMLElement>;
}

/** The Inventory row for Sledgehammers: its sprite, then a count label. */
export function createSledgehammerCountRow(): CountRow {
  return createCountRow(TILE_SPRITE[TILE.SLEDGEHAMMER]);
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
  setText(panel.collectiblesLabel, collectiblesRemainingToLabel(snapshot.collectiblesRemaining));
  setText(panel.timeLabel, secondsToTimeLabel(getShownSeconds(snapshot)));
  for (const color of KEY_COLORS) {
    const keyCount = getKeyCount(snapshot.inventory, color);
    setText(panel.keyCountLabels[color], keyCountToLabel(color, keyCount));
  }
  for (const gear of GEARS) {
    panel.gearRows[gear].hidden = !hasGear(snapshot.inventory, gear);
  }
  setText(panel.sledgehammerCountLabel, sledgehammerCountToLabel(snapshot.inventory.sledgehammers));
  setText(panel.hintLabel, snapshot.hint ?? '');
  panel.hintLabel.hidden = snapshot.hint === undefined;
}
