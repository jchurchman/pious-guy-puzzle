import { describe, expect, it } from 'vitest';

import {
  createProgression,
  enterLevelCode,
  getLevel,
  getLevelAfter,
  getStartingLevel,
  LEVEL_AFTER,
  loadLastLevelReached,
  recordLevelCompleted,
} from 'src/progression/progression';
import { createMemoryStorage } from 'src/progression/storage';

function levelText(code: string): string {
  return [`code: ${code}`, '', '###', '#@E', '###'].join('\n');
}

const LEVEL_TEXTS = [levelText('ONEE'), levelText('twoo'), levelText('TRES')];

describe('the Level Sequence', () => {
  it('numbers each Level by its position and keeps its handwritten Level Code', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(getLevel(progression, 2)).toEqual({
      levelNumber: 2,
      levelCode: 'twoo',
      levelText: LEVEL_TEXTS[1],
    });
  });
});

describe('completing a Level', () => {
  const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

  it('gives the next Level and its Level Code', () => {
    expect(getLevelAfter(progression, 1)).toEqual({
      kind: LEVEL_AFTER.NEXT_LEVEL,
      level: { levelNumber: 2, levelCode: 'twoo', levelText: LEVEL_TEXTS[1] },
    });
  });

  it('ends the Level Sequence after the final Level', () => {
    expect(getLevelAfter(progression, 3)).toEqual({ kind: LEVEL_AFTER.SEQUENCE_COMPLETE });
  });
});

describe('the last Level reached', () => {
  it('is none before any Level is completed', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(loadLastLevelReached(progression)).toBeUndefined();
  });

  it('is the next Level once a Level is completed, and is kept in storage', () => {
    const storage = createMemoryStorage();
    recordLevelCompleted(createProgression(LEVEL_TEXTS, storage), 1);
    expect(loadLastLevelReached(createProgression(LEVEL_TEXTS, storage))).toEqual(
      getLevel(createProgression(LEVEL_TEXTS, storage), 2),
    );
  });

  it('stays the final Level once the Level Sequence is complete', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordLevelCompleted(progression, 3);
    expect(loadLastLevelReached(progression)?.levelNumber).toBe(3);
  });

  it('is found by its Level Code, so it survives a Level added before it', () => {
    const storage = createMemoryStorage();
    recordLevelCompleted(createProgression(LEVEL_TEXTS, storage), 1);
    const longer = createProgression([levelText('ZERO'), ...LEVEL_TEXTS], storage);
    expect(loadLastLevelReached(longer)?.levelCode).toBe('twoo');
  });
});

describe('entering a Level Code', () => {
  it('gives the Level with that code', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(enterLevelCode(progression, 'TRES')).toEqual(getLevel(progression, 3));
  });

  it('ignores letter case, in the entry and in the Level file', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(enterLevelCode(progression, 'tReS')?.levelNumber).toBe(3);
    expect(enterLevelCode(progression, 'TWOO')?.levelNumber).toBe(2);
  });

  it('rejects a code no Level has', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(enterLevelCode(progression, 'NOPE')).toBeUndefined();
  });

  it('makes that Level the last Level reached', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    enterLevelCode(progression, 'tres');
    expect(loadLastLevelReached(progression)?.levelNumber).toBe(3);
  });

  it('leaves the last Level reached alone when the code is rejected', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordLevelCompleted(progression, 1);
    enterLevelCode(progression, 'NOPE');
    expect(loadLastLevelReached(progression)?.levelNumber).toBe(2);
  });
});

describe('opening the game', () => {
  it('starts at Level 1 for a new Player', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    expect(getStartingLevel(progression).levelNumber).toBe(1);
  });

  it('resumes at the last Level reached', () => {
    const storage = createMemoryStorage();
    enterLevelCode(createProgression(LEVEL_TEXTS, storage), 'TRES');
    expect(getStartingLevel(createProgression(LEVEL_TEXTS, storage)).levelNumber).toBe(3);
  });

  it('starts at Level 1 when the saved Level is no longer in the Level Sequence', () => {
    const storage = createMemoryStorage();
    enterLevelCode(createProgression(LEVEL_TEXTS, storage), 'TRES');
    const shorter = createProgression(LEVEL_TEXTS.slice(0, 2), storage);
    expect(getStartingLevel(shorter).levelNumber).toBe(1);
  });
});
