import { MESSAGES } from 'src/strings/messages';

const PAUSE_KEYS: readonly string[] = ['KeyP', 'Space'];

export interface PauseControl {
  /** Whether pressing P now would do anything: it always resumes, but doesn't pause while ignored. */
  readonly canToggle: () => boolean;
  readonly isPaused: () => boolean;
  /** Does what pressing P does: pauses when playing, resumes when paused. */
  readonly toggle: () => void;
}

/**
 * P or Space pauses and resumes, except that they don't pause while isPauseKeyIgnored. Losing
 * focus or becoming hidden pauses, and the game stays paused until the Player resumes. onResume
 * runs each time the game resumes.
 */
export function makePauseControl(
  target: Window,
  page: Document,
  onResume: () => void,
  isPauseKeyIgnored: () => boolean
): PauseControl {
  let paused = false;

  function canToggle(): boolean {
    return paused || !isPauseKeyIgnored();
  }

  function toggle(): void {
    if (!canToggle()) {
      return;
    }
    paused = !paused;
    if (!paused) {
      onResume();
    }
  }

  target.addEventListener('keydown', (event) => {
    if (!PAUSE_KEYS.includes(event.code)) {
      return;
    }
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    toggle();
  });
  target.addEventListener('blur', () => {
    paused = true;
  });
  page.addEventListener('visibilitychange', () => {
    if (page.visibilityState === 'hidden') {
      paused = true;
    }
  });

  return { canToggle, isPaused: () => paused, toggle };
}

/**
 * Clicking the button toggles the pause like P. The button hands the keyboard back to the game,
 * so a later Space or P isn't swallowed by the focused button or applied twice.
 */
export function listenForPauseButton(button: HTMLButtonElement, pause: PauseControl): void {
  button.addEventListener('click', () => {
    pause.toggle();
    button.blur();
  });
}

/** Labels the button with what a click will do, and disables it where P does nothing. */
export function drawPauseButton(button: HTMLButtonElement, pause: PauseControl): void {
  const text = pause.isPaused() ? MESSAGES.RESUME : MESSAGES.PAUSE;
  if (button.textContent !== text) {
    button.textContent = text;
  }
  button.disabled = !pause.canToggle();
}
