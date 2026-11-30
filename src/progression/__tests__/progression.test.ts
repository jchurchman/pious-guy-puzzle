import { describe, expect, it } from 'vitest';

import {
  chooseTimerMode,
  clearBestTimes,
  createProgression,
  enterLevelCode,
  getLevel,
  getLevelAfter,
  getStartingLevel,
  isTimerModeLocked,
  LEVEL_AFTER,
  loadBestTime,
  loadLastLevelReached,
  loadTimerMode,
  recordBestTime,
  recordLevelCompleted,
} from 'src/progression/progression';
import { createMemoryStorage } from 'src/progression/storage';
import { GAME_STATUS } from 'src/rules/game';
import { TIMER_MODE } from 'src/rules/timerMode';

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

describe('the Timer Mode setting', () => {
  it('is Casual until the Player chooses', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

    expect(loadTimerMode(progression)).toBe(TIMER_MODE.CASUAL);
  });

  it('is remembered between visits', () => {
    const storage = createMemoryStorage();
    chooseTimerMode(
      createProgression(LEVEL_TEXTS, storage),
      TIMER_MODE.COUNTDOWN,
      GAME_STATUS.NOT_STARTED,
    );

    expect(loadTimerMode(createProgression(LEVEL_TEXTS, storage))).toBe(TIMER_MODE.COUNTDOWN);
  });

  it('is locked while the current Level is Started', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

    expect(isTimerModeLocked(GAME_STATUS.PLAYING)).toBe(true);
    expect(chooseTimerMode(progression, TIMER_MODE.COUNTDOWN, GAME_STATUS.PLAYING)).toBe(
      TIMER_MODE.CASUAL,
    );
    expect(loadTimerMode(progression)).toBe(TIMER_MODE.CASUAL);
  });

  it.each([GAME_STATUS.NOT_STARTED, GAME_STATUS.DEAD, GAME_STATUS.COMPLETE])(
    'is unlocked while the current Level is %s',
    (status) => {
      const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

      expect(isTimerModeLocked(status)).toBe(false);
      expect(chooseTimerMode(progression, TIMER_MODE.COUNTDOWN, status)).toBe(TIMER_MODE.COUNTDOWN);
    },
  );

  it('reads anything unrecognised in storage as Casual', () => {
    const storage = createMemoryStorage();
    storage.save('timerMode', 'sideways');

    expect(loadTimerMode(createProgression(LEVEL_TEXTS, storage))).toBe(TIMER_MODE.CASUAL);
  });
});

describe('Best Times', () => {
  it('are none before a Level is completed', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.CASUAL)).toBeUndefined();
  });

  it('count a first completion as beating the Best Time', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());

    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 87)).toEqual({
      bestTicks: 87,
      beaten: true,
    });
    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.CASUAL)).toBe(87);
  });

  it('in Casual are beaten by fewer Ticks elapsed', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 87);

    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 90)).toEqual({
      bestTicks: 87,
      beaten: false,
    });
    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 86)).toEqual({
      bestTicks: 86,
      beaten: true,
    });
    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.CASUAL)).toBe(86);
  });

  it('in Countdown are beaten by more Ticks remaining', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordBestTime(progression, 'ONEE', TIMER_MODE.COUNTDOWN, 87);

    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.COUNTDOWN, 86)).toEqual({
      bestTicks: 87,
      beaten: false,
    });
    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.COUNTDOWN, 90)).toEqual({
      bestTicks: 90,
      beaten: true,
    });
  });

  it.each([TIMER_MODE.CASUAL, TIMER_MODE.COUNTDOWN])('are not beaten by a tie in %s', (mode) => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordBestTime(progression, 'ONEE', mode, 87);

    expect(recordBestTime(progression, 'ONEE', mode, 87)).toEqual({ bestTicks: 87, beaten: false });
  });

  it('are kept apart per Level and per Timer Mode', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 87);
    recordBestTime(progression, 'ONEE', TIMER_MODE.COUNTDOWN, 40);
    recordBestTime(progression, 'twoo', TIMER_MODE.CASUAL, 120);

    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.CASUAL)).toBe(87);
    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.COUNTDOWN)).toBe(40);
    expect(loadBestTime(progression, 'twoo', TIMER_MODE.CASUAL)).toBe(120);
    expect(loadBestTime(progression, 'twoo', TIMER_MODE.COUNTDOWN)).toBeUndefined();
  });

  it('are remembered between visits', () => {
    const storage = createMemoryStorage();
    recordBestTime(createProgression(LEVEL_TEXTS, storage), 'TRES', TIMER_MODE.CASUAL, 87);

    expect(loadBestTime(createProgression(LEVEL_TEXTS, storage), 'TRES', TIMER_MODE.CASUAL)).toBe(
      87,
    );
  });

  it('can all be cleared, after which the next completion beats them again', () => {
    const progression = createProgression(LEVEL_TEXTS, createMemoryStorage());
    recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 87);
    recordBestTime(progression, 'twoo', TIMER_MODE.COUNTDOWN, 40);

    clearBestTimes(progression);

    expect(loadBestTime(progression, 'ONEE', TIMER_MODE.CASUAL)).toBeUndefined();
    expect(loadBestTime(progression, 'twoo', TIMER_MODE.COUNTDOWN)).toBeUndefined();
    expect(recordBestTime(progression, 'ONEE', TIMER_MODE.CASUAL, 200)).toEqual({
      bestTicks: 200,
      beaten: true,
    });
  });

  it.each(['not json', '42', 'null', '{"ONEE:casual":"fast"}'])(
    'read unreadable storage (%s) as none',
    (saved) => {
      const storage = createMemoryStorage();
      storage.save('bestTimes', saved);

      expect(
        loadBestTime(createProgression(LEVEL_TEXTS, storage), 'ONEE', TIMER_MODE.CASUAL),
      ).toBeUndefined();
    },
  );
});
