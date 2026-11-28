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

export interface DirectionInput {
  /** The direction to feed the next Tick, or null. Clears any tap made since the last call. */
  readonly takeDirection: () => Direction | null;
}

/**
 * Listens to the keyboard. The most recently pressed held key wins; a key pressed and released
 * between two Ticks still counts for the next Tick, so quick taps are never lost.
 */
export function makeDirectionInput(target: Window): DirectionInput {
  const heldKeys: string[] = [];
  let tapped: Direction | null = null;

  target.addEventListener('keydown', (event) => {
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
  };
}
