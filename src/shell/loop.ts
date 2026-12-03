import { TICKS_PER_SECOND } from 'src/rules/game';

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;

/** Caps catch-up after the tab was in the background, so we don't run hundreds of Ticks at once. */
const MAX_TICKS_PER_FRAME = 5;

export interface LoopCallbacks {
  /** While true, no Ticks run and real time is not carried over to run them later. */
  readonly isPaused: () => boolean;
  readonly onTick: () => void;
  /** tickFraction: how far real time has moved into the next Tick, from 0 up to 1. */
  readonly onFrame: (tickFraction: number) => void;
}

/** Turns real time into a fixed TICKS_PER_SECOND, then draws once per animation frame. */
export function startLoop({ isPaused, onTick, onFrame }: LoopCallbacks): void {
  let previousTime: number | null = null;
  let carriedMs = 0;

  function runFrame(time: number): void {
    carriedMs = Math.min(
      carriedMs + time - (previousTime ?? time),
      MAX_TICKS_PER_FRAME * MS_PER_TICK,
    );
    previousTime = time;
    if (isPaused()) {
      carriedMs = 0;
    }
    while (carriedMs >= MS_PER_TICK) {
      onTick();
      carriedMs -= MS_PER_TICK;
    }
    onFrame(carriedMs / MS_PER_TICK);
    requestAnimationFrame(runFrame);
  }

  requestAnimationFrame(runFrame);
}
