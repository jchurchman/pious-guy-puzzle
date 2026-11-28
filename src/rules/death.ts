import type { ValueOf } from 'src/types/utility';

/** Why the Guy died. Countdown adds "out of time" later. */
export const DEATH_REASON = {
  DROWNED: 'drowned',
} as const;

export type DeathReason = ValueOf<typeof DEATH_REASON>;
