import type { ValueOf } from 'src/types/utility';

/** How time works in every Level: counting up with no limit, or down from the Time Limit. */
export const TIMER_MODE = {
  CASUAL: 'casual',
  COUNTDOWN: 'countdown',
} as const;

export type TimerMode = ValueOf<typeof TIMER_MODE>;
