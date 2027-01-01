import { DIRECTION, FOG_SIZE } from 'src/constants';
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

/** The held pointer's entry among the held inputs; no key has this code. */
const POINTER = 'Pointer';

/**
 * The left button's bit in PointerEvent.buttons; a finger or pen tip sets it too. Letting go of
 * it while another button is down sends no pointerup, only a pointermove without it.
 */
const LEFT_BUTTON_HELD = 1;

export interface PlayerInput {
  /** Forgets key presses not yet taken, e.g. ones made while paused. Held keys stay held. */
  readonly discardPresses: () => void;
  /**
   * Call on the Tick a direction uses up a Tool. If the pointer gave that direction, it keeps
   * pointing that way until lifted, however it moves, as a held key would.
   */
  readonly fixPointer: (direction: Direction) => void;
  /** Forgets key presses not yet taken, held keys and a held pointer, until pressed again. */
  readonly forgetInput: () => void;
  /** Changes the way the held pointer points; does nothing when no pointer is held or it is fixed. */
  readonly movePointer: (direction: Direction | null) => void;
  /** Holds the pointer, like a movement key; null when it points nowhere, on the Guy. */
  readonly pressPointer: (direction: Direction | null) => void;
  /** Does what pressing R does. */
  readonly pressRestart: () => void;
  /** Does what pressing the Use key does. */
  readonly pressUse: () => void;
  readonly releasePointer: () => void;
  /** Whether any key, the pointer, Use or Restart was pressed since the last call; holding counts once. */
  readonly takeAnyPress: () => boolean;
  /** The direction to feed the next Tick, or null. Clears any tap made since the last call. */
  readonly takeDirection: () => Direction | null;
  /** Whether Restart was pressed since the last call. */
  readonly takeRestart: () => boolean;
  /** Whether Use was pressed since the last call; holding the key down counts once. */
  readonly takeUse: () => boolean;
}

/**
 * Listens to the keyboard (movement keys, R and the Use key) and takes pointer presses. The most
 * recently pressed held movement key or pointer wins; one pressed and released between two Ticks
 * still counts for the next Tick, so quick taps are never lost.
 */
export function makePlayerInput(target: Window): PlayerInput {
  const heldInputs: string[] = [];
  let pointerDirection: Direction | null = null;
  let isPointerFixed = false;
  let tapped: Direction | null = null;
  let tappedInput: string | undefined;
  let isPointerDirectionTaken = false;
  let restartPressed = false;
  let usePressed = false;
  let anyPressed = false;

  function discardPresses(): void {
    tapped = null;
    restartPressed = false;
    usePressed = false;
    anyPressed = false;
  }

  function pressRestart(): void {
    anyPressed = true;
    restartPressed = true;
  }

  function pressUse(): void {
    anyPressed = true;
    usePressed = true;
  }

  function releaseInput(code: string): void {
    const index = heldInputs.indexOf(code);
    if (index !== -1) {
      heldInputs.splice(index, 1);
    }
  }

  function getHeldDirection(code: string): Direction | null {
    return code === POINTER ? pointerDirection : (DIRECTION_BY_KEY[code] ?? null);
  }

  target.addEventListener('keydown', (event) => {
    if (!event.repeat) {
      anyPressed = true;
    }
    if (event.code === RESTART_KEY && !event.repeat) {
      pressRestart();
      return;
    }
    if (event.code === USE_KEY && !event.repeat) {
      pressUse();
      return;
    }
    const direction = DIRECTION_BY_KEY[event.code];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    if (!event.repeat && !heldInputs.includes(event.code)) {
      heldInputs.push(event.code);
      tapped = direction;
      tappedInput = event.code;
    }
  });
  target.addEventListener('keyup', (event) => {
    releaseInput(event.code);
  });
  target.addEventListener('blur', () => {
    heldInputs.length = 0;
  });

  return {
    discardPresses,
    fixPointer: (direction) => {
      if (isPointerDirectionTaken) {
        pointerDirection = direction;
        isPointerFixed = true;
      }
    },
    forgetInput: () => {
      discardPresses();
      heldInputs.length = 0;
    },
    movePointer: (direction) => {
      if (!isPointerFixed) {
        pointerDirection = direction;
      }
    },
    pressPointer: (direction) => {
      anyPressed = true;
      isPointerFixed = false;
      pointerDirection = direction;
      releaseInput(POINTER);
      heldInputs.push(POINTER);
      if (direction !== null) {
        tapped = direction;
        tappedInput = POINTER;
      }
    },
    pressRestart,
    pressUse,
    releasePointer: () => {
      releaseInput(POINTER);
    },
    takeAnyPress: () => {
      const pressed = anyPressed;
      anyPressed = false;
      return pressed;
    },
    takeDirection: () => {
      const held = [...heldInputs].reverse().find((code) => getHeldDirection(code) !== null);
      const direction = held === undefined ? tapped : getHeldDirection(held);
      isPointerDirectionTaken = (held ?? (tapped === null ? undefined : tappedInput)) === POINTER;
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

/** Clicking the button calls press, then hands the keyboard back to the game. */
export function listenForActionButton(button: HTMLButtonElement, press: () => void): void {
  button.addEventListener('click', () => {
    press();
    button.blur();
  });
}

/**
 * The way a pointer at that offset from the Guy's center points, or null on his own Tile. The
 * larger distance wins, and an exact diagonal counts as horizontal.
 */
function offsetToDirection(x: number, y: number, tileSize: number): Direction | null {
  if (Math.max(Math.abs(x), Math.abs(y)) <= tileSize / 2) {
    return null;
  }
  if (Math.abs(x) >= Math.abs(y)) {
    return x > 0 ? DIRECTION.RIGHT : DIRECTION.LEFT;
  }
  return y > 0 ? DIRECTION.DOWN : DIRECTION.UP;
}

/**
 * Presses, steers and releases the pointer from mouse, finger or pen on the game area. The view
 * follows the Guy, so he is always drawn at its center: the direction is measured from there, and
 * stays right as he walks under a still pointer.
 */
export function listenForPointer(canvas: HTMLCanvasElement, input: PlayerInput): void {
  let heldPointerId: number | undefined;

  function eventToDirection(event: PointerEvent): Direction | null {
    const { height, left, top, width } = canvas.getBoundingClientRect();
    return offsetToDirection(
      event.clientX - (left + width / 2),
      event.clientY - (top + height / 2),
      width / FOG_SIZE
    );
  }

  function release(event: PointerEvent): void {
    if (event.pointerId === heldPointerId) {
      heldPointerId = undefined;
      input.releasePointer();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvas.setPointerCapture(event.pointerId);
    heldPointerId = event.pointerId;
    input.pressPointer(eventToDirection(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== heldPointerId) {
      return;
    }
    if ((event.buttons & LEFT_BUTTON_HELD) === 0) {
      release(event);
      return;
    }
    input.movePointer(eventToDirection(event));
  });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
}
