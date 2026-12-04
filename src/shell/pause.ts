const PAUSE_KEYS: readonly string[] = ['KeyP', 'Space'];

export interface PauseControl {
  readonly isPaused: () => boolean;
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

  target.addEventListener('keydown', (event) => {
    if (!PAUSE_KEYS.includes(event.code)) {
      return;
    }
    event.preventDefault();
    if (event.repeat || (!paused && isPauseKeyIgnored())) {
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
