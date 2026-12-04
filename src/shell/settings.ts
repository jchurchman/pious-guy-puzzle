import { TIMER_MODE } from 'src/constants';
import {
  levelLoadedToLabel,
  MESSAGES,
  TIMER_MODE_LABEL,
  unknownLevelCodeToLabel,
} from 'src/strings/messages';
import type { SequenceLevel } from 'src/types/progression';
import type { TimerMode } from 'src/types/timerMode';

/** The settings panel, which is also the pause screen. */
export interface SettingsElements {
  readonly bestTimesMessage: HTMLElement;
  readonly clearBestTimesButton: HTMLButtonElement;
  readonly levelCodeButton: HTMLButtonElement;
  readonly levelCodeForm: HTMLFormElement;
  readonly levelCodeInput: HTMLInputElement;
  readonly levelCodeLabel: HTMLElement;
  readonly levelCodeMessage: HTMLElement;
  readonly panel: HTMLElement;
  readonly timerModeFieldset: HTMLFieldSetElement;
  readonly timerModeLegend: HTMLElement;
}

const TIMER_MODES: readonly string[] = Object.values(TIMER_MODE);

function isTimerMode(value: string): value is TimerMode {
  return TIMER_MODES.includes(value);
}

function getTimerModeRadios(elements: SettingsElements): HTMLInputElement[] {
  return [...elements.timerModeFieldset.querySelectorAll<HTMLInputElement>('input[type=radio]')];
}

export function writeSettingsText(elements: SettingsElements): void {
  elements.timerModeLegend.textContent = MESSAGES.TIMER_MODE;
  for (const radio of getTimerModeRadios(elements)) {
    const label = radio.nextElementSibling;
    if (isTimerMode(radio.value) && label !== null) {
      label.textContent = TIMER_MODE_LABEL[radio.value];
    }
  }
  elements.levelCodeLabel.textContent = MESSAGES.LEVEL_CODE;
  elements.levelCodeButton.textContent = MESSAGES.GO;
  elements.clearBestTimesButton.textContent = MESSAGES.CLEAR_BEST_TIMES;
}

/**
 * Unfocuses a control the Player just used, so game keys (P, Enter, arrows) go back to the game
 * instead of pressing or changing it again.
 */
function handKeyboardBackToGame(control: HTMLElement): void {
  control.blur();
}

/** Clear Best Times calls onClearBestTimes and says they are cleared. */
export function listenForClearBestTimes(
  elements: SettingsElements,
  onClearBestTimes: () => void
): void {
  elements.clearBestTimesButton.addEventListener('click', () => {
    onClearBestTimes();
    elements.bestTimesMessage.textContent = MESSAGES.BEST_TIMES_CLEARED;
    handKeyboardBackToGame(elements.clearBestTimesButton);
  });
}

/**
 * Submitting the Level Code field (Go, or Enter in the field) calls onLevelCode with the trimmed
 * entry, which returns the Level loaded or undefined for an unknown code. Keys typed in the field
 * stay in the field: they don't move the Guy, pause, restart or continue.
 */
export function listenForLevelCode(
  elements: SettingsElements,
  onLevelCode: (enteredCode: string) => SequenceLevel | undefined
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
    handKeyboardBackToGame(elements.levelCodeInput);
  });
}

/** Choosing a Timer Mode calls onTimerMode with it. */
export function listenForTimerMode(
  elements: SettingsElements,
  onTimerMode: (timerMode: TimerMode) => void
): void {
  elements.timerModeFieldset.addEventListener('change', (event) => {
    const radio = event.target;
    if (radio instanceof HTMLInputElement && isTimerMode(radio.value)) {
      onTimerMode(radio.value);
      handKeyboardBackToGame(radio);
    }
  });
}

/** Shows the panel only while paused, with the Timer Mode in effect checked and maybe locked. */
export function drawSettingsPanel(
  elements: SettingsElements,
  paused: boolean,
  timerMode: TimerMode,
  timerModeLocked: boolean
): void {
  elements.panel.hidden = !paused;
  elements.timerModeFieldset.disabled = timerModeLocked;
  for (const radio of getTimerModeRadios(elements)) {
    radio.checked = radio.value === timerMode;
  }
}

/** Empties the field and the panel's messages, so the next pause opens a clean panel. */
export function clearSettingsMessages(elements: SettingsElements): void {
  elements.levelCodeInput.value = '';
  elements.levelCodeMessage.textContent = '';
  elements.bestTimesMessage.textContent = '';
}
