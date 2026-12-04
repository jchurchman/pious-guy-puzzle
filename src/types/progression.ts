import type { LEVEL_AFTER } from 'src/constants';

import type { StoragePort } from './storage';

export interface SequenceLevel {
  readonly levelCode: string;
  /** Its position in the Level Sequence, from 1. */
  readonly levelNumber: number;
  readonly levelText: string;
}

export interface Progression {
  readonly levels: readonly SequenceLevel[];
  readonly storage: StoragePort;
}

export type LevelAfter =
  | { readonly kind: typeof LEVEL_AFTER.NEXT_LEVEL; readonly level: SequenceLevel }
  | { readonly kind: typeof LEVEL_AFTER.SEQUENCE_COMPLETE };
