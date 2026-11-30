import type { SequenceLevel } from 'src/progression/progression';
import { levelLoadedToLabel, MESSAGES, unknownLevelCodeToLabel } from 'src/strings/messages';

/** The settings panel, which is also the pause screen. */
export interface SettingsElements {
  readonly panel: HTMLElement;
  readonly levelCodeForm: HTMLFormElement;
  readonly levelCodeLabel: HTMLElement;
  readonly levelCodeInput: HTMLInputElement;
  readonly levelCodeButton: HTMLButtonElement;
  readonly levelCodeMessage: HTMLElement;
}

export function writeSettingsText(elements: SettingsElements): void {
  elements.levelCodeLabel.textContent = MESSAGES.LEVEL_CODE;
  elements.levelCodeButton.textContent = MESSAGES.GO;
}

/**
 * Submitting the Level Code field (Go, or Enter in the field) calls onLevelCode with the trimmed
 * entry, which returns the Level loaded or undefined for an unknown code. Keys typed in the field
 * stay in the field: they don't move the Guy, pause, restart or continue.
 */
export function listenForLevelCode(
  elements: SettingsElements,
  onLevelCode: (enteredCode: string) => SequenceLevel | undefined,
): void {
  elements.levelCodeInput.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  elements.levelCodeForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const enteredCode = elements.levelCodeInput.value.trim();
    const level = onLevelCode(enteredCode);
    if (level === undefined) {
      elements.levelCodeMessage.textContent = unknownLevelCodeToLabel(enteredCode);
      elements.levelCodeInput.select();
      return;
    }
    elements.levelCodeMessage.textContent = levelLoadedToLabel(level.levelNumber, level.levelCode);
    elements.levelCodeInput.value = '';
    // Hands the keyboard back to the game, so P resumes into the loaded Level.
    elements.levelCodeInput.blur();
  });
}

/** Shows the panel only while paused. */
export function drawSettingsPanel(elements: SettingsElements, paused: boolean): void {
  elements.panel.hidden = !paused;
}

/** Empties the field and its message, so the next pause opens a clean panel. */
export function clearLevelCodeEntry(elements: SettingsElements): void {
  elements.levelCodeInput.value = '';
  elements.levelCodeMessage.textContent = '';
}
