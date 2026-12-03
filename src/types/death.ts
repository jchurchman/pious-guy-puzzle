import type { DEATH_REASON } from 'src/constants';

import type { ValueOf } from './utility';

export type DeathReason = ValueOf<typeof DEATH_REASON>;
