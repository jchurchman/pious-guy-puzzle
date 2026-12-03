import { DIRECTION } from 'src/constants';
import type { Direction } from 'src/types/direction';

const DIRECTION_BY_KEY: Readonly<Record<string, Direction>> = {
  ArrowDown: DIRECTION.DOWN,
  ArrowLeft: DIRECTION.LEFT,
  ArrowRight: DIRECTION.RIGHT,
  ArrowUp: DIRECTION.UP,
  KeyA: DIRECTION.LEFT,
  KeyD: DIRECTION.RIGHT,
  KeyS: DIRECTION.DOWN,
  KeyW: DIRECTION.UP,
};

const RESTART_KEY = 'KeyR';

const USE_KEY = 'KeyE';

export interface KeyboardInput {
  /** Forgets key presses not yet taken, e.g. ones made while paused. Held keys stay held. */
  readonly discardPresses: () => void;
  /** Forgets key presses not yet taken and every held key, until it is pressed again. */
  readonly forgetKeys: () => void;
  /** Whether any key was pressed since the last call; holding a key down counts once. */
  readonly takeAnyPress: () => boolean;
  /** The direction to feed the next Tick, or null. Clears any tap made since the last call. */
  readonly takeDirection: () => Direction | null;
  /** Whether R was pressed since the last call. */
  readonly takeRestart: () => boolean;
  /** Whether the Use key was pressed since the last call; holding it down counts once. */
  readonly takeUse: () => boolean;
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
  let anyPressed = false;

  function discardPresses(): void {
    tapped = null;
    restartPressed = false;
    usePressed = false;
    anyPressed = false;
  }

  target.addEventListener('keydown', (event) => {
    if (!event.repeat) {
      anyPressed = true;
    }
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
    if (!event.repeat && !heldKeys.includes(event.code)) {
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
    discardPresses,
    forgetKeys: () => {
      discardPresses();
      heldKeys.length = 0;
    },
    takeAnyPress: () => {
      const pressed = anyPressed;
      anyPressed = false;
      return pressed;
    },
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
  };
}
