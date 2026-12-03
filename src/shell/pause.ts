const PAUSE_KEYS: readonly string[] = ['KeyP', 'Space'];

export interface PauseControl {
  readonly isPaused: () => boolean;
}

/**
 * P or Space pauses and resumes. Losing focus or becoming hidden pauses, and the game stays
 * paused until the Player resumes. onResume runs each time the game resumes.
 */
export function makePauseControl(
  target: Window,
  page: Document,
  onResume: () => void,
): PauseControl {
  let paused = false;

  target.addEventListener('keydown', (event) => {
    if (!PAUSE_KEYS.includes(event.code)) {
      return;
    }
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    paused = !paused;
    if (!paused) {
      onResume();
    }
  });
  target.addEventListener('blur', () => {
    paused = true;
  });
  page.addEventListener('visibilitychange', () => {
    if (page.visibilityState === 'hidden') {
      paused = true;
    }
  });

  return { isPaused: () => paused };
}
