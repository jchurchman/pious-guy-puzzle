import { DIRECTION, type Direction } from 'src/rules/direction';

const DIRECTION_BY_KEY: Readonly<Record<string, Direction>> = {
  ArrowUp: DIRECTION.UP,
  ArrowDown: DIRECTION.DOWN,
  ArrowLeft: DIRECTION.LEFT,
  ArrowRight: DIRECTION.RIGHT,
  KeyW: DIRECTION.UP,
  KeyS: DIRECTION.DOWN,
  KeyA: DIRECTION.LEFT,
  KeyD: DIRECTION.RIGHT,
};

const RESTART_KEY = 'KeyR';

/** The Use key, for Tools. */
const USE_KEY = 'KeyE';

export interface KeyboardInput {
  /** The direction to feed the next Tick, or null. Clears any tap made since the last call. */
  readonly takeDirection: () => Direction | null;
  /** Whether R was pressed since the last call. */
  readonly takeRestart: () => boolean;
  /** Whether the Use key was pressed since the last call; holding it down counts once. */
  readonly takeUse: () => boolean;
  /** Forgets taps, R and Use key presses not yet taken, e.g. ones made while paused. Held keys stay held. */
  readonly discardPresses: () => void;
}

/**
 * Listens to the keyboard: movement keys, R and the Use key. The most recently pressed held movement key wins; a key pressed and released
 * between two Ticks still counts for the next Tick, so quick taps are never lost.
 */
export function makeKeyboardInput(target: Window): KeyboardInput {
  const heldKeys: string[] = [];
  let tapped: Direction | null = null;
  let restartPressed = false;
  let usePressed = false;

  target.addEventListener('keydown', (event) => {
    if (event.code === RESTART_KEY && !event.repeat) {
      restartPressed = true;
      return;
    }
    if (event.code === USE_KEY && !event.repeat) {
      usePressed = true;
      return;
    }
    const direction = DIRECTION_BY_KEY[event.code];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    if (!heldKeys.includes(event.code)) {
      heldKeys.push(event.code);
      tapped = direction;
    }
  });
  target.addEventListener('keyup', (event) => {
    const index = heldKeys.indexOf(event.code);
    if (index !== -1) {
      heldKeys.splice(index, 1);
    }
  });
  target.addEventListener('blur', () => {
    heldKeys.length = 0;
  });

  return {
    takeDirection: () => {
      const lastHeld = heldKeys.at(-1);
      const direction = lastHeld === undefined ? tapped : (DIRECTION_BY_KEY[lastHeld] ?? null);
      tapped = null;
      return direction;
    },
    takeRestart: () => {
      const pressed = restartPressed;
      restartPressed = false;
      return pressed;
    },
    takeUse: () => {
      const pressed = usePressed;
      usePressed = false;
      return pressed;
    },
    discardPresses: () => {
      tapped = null;
      restartPressed = false;
      usePressed = false;
    },
  };
}
