import type { ValueOf } from 'src/types/utility';

export const DEATH_REASON = {
  DROWNED: 'drowned',
  OUT_OF_TIME: 'out-of-time',
} as const;

export type DeathReason = ValueOf<typeof DEATH_REASON>;
