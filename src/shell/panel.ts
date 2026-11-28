import type { Snapshot } from 'src/rules/game';
import { collectiblesNeededToLabel, levelNumberToLabel } from 'src/strings/messages';

/** Until the Level Sequence exists, the single playable Level is Level 1. */
const LEVEL_NUMBER = 1;

export interface PanelElements {
  readonly levelLabel: HTMLElement;
  readonly collectiblesLabel: HTMLElement;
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
}
