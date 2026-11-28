import type { Snapshot } from 'src/rules/game';
import { levelNumberToLabel } from 'src/strings/messages';

/** Until the Level Sequence exists, the single playable Level is Level 1. */
const LEVEL_NUMBER = 1;

/** Writes the side panel's text, touching the DOM only when the text changes. */
export function drawPanel(levelLabel: HTMLElement, snapshot: Snapshot): void {
  const text = levelNumberToLabel(LEVEL_NUMBER, snapshot.levelName);
  if (levelLabel.textContent !== text) {
    levelLabel.textContent = text;
  }
}
