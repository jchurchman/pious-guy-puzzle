import { GAME_STATUS, type GameStatus } from 'src/rules/game';
import { levelTextToLevel } from 'src/rules/level';
import { TIMER_MODE, type TimerMode } from 'src/rules/timerMode';

import type { StoragePort } from './storage';

/** A Level in the Level Sequence. */
export interface SequenceLevel {
  /** Its position in the Level Sequence, from 1. */
  readonly levelNumber: number;
  readonly levelCode: string;
  readonly levelText: string;
}

export interface Progression {
  readonly levels: readonly SequenceLevel[];
  readonly storage: StoragePort;
}

/** The Level Sequence is the Level files in play order. */
export function createProgression(
  levelTexts: readonly string[],
  storage: StoragePort,
): Progression {
  const levels = levelTexts.map((levelText, index) => ({
    levelNumber: index + 1,
    levelCode: levelTextToLevel(levelText).code,
    levelText,
  }));
  return { levels, storage };
}

/** Throws for a number outside the Level Sequence. */
export function getLevel(progression: Progression, levelNumber: number): SequenceLevel {
  const level = progression.levels[levelNumber - 1];
  if (level === undefined) {
    throw new Error(`There is no Level ${levelNumber} in the Level Sequence`);
  }
  return level;
}

export const LEVEL_AFTER = {
  NEXT_LEVEL: 'next-level',
  SEQUENCE_COMPLETE: 'sequence-complete',
} as const;

/** What follows a completed Level: the next Level, or the end of the Level Sequence. */
export type LevelAfter =
  | { readonly kind: typeof LEVEL_AFTER.NEXT_LEVEL; readonly level: SequenceLevel }
  | { readonly kind: typeof LEVEL_AFTER.SEQUENCE_COMPLETE };

export function getLevelAfter(progression: Progression, levelNumber: number): LevelAfter {
  const level = progression.levels[levelNumber];
  return level === undefined
    ? { kind: LEVEL_AFTER.SEQUENCE_COMPLETE }
    : { kind: LEVEL_AFTER.NEXT_LEVEL, level };
}

const LAST_LEVEL_REACHED_KEY = 'lastLevelReached';

/** Saves the Level the Player has reached: the next one, or the final Level if this was it. */
export function recordLevelCompleted(progression: Progression, levelNumber: number): void {
  const levelAfter = getLevelAfter(progression, levelNumber);
  const reached =
    levelAfter.kind === LEVEL_AFTER.NEXT_LEVEL
      ? levelAfter.level
      : getLevel(progression, levelNumber);
  saveLastLevelReached(progression, reached);
}

function saveLastLevelReached(progression: Progression, level: SequenceLevel): void {
  progression.storage.save(LAST_LEVEL_REACHED_KEY, level.levelCode);
}

/**
 * The Level saved as reached, found by its Level Code so that inserting Levels doesn't move it.
 * Undefined when none is saved, or its Level is no longer in the Level Sequence.
 */
export function loadLastLevelReached(progression: Progression): SequenceLevel | undefined {
  const levelCode = progression.storage.load(LAST_LEVEL_REACHED_KEY);
  return progression.levels.find((level) => level.levelCode === levelCode);
}

/**
 * The Level with the Level Code the Player entered, ignoring letter case, saved as the last Level
 * reached. Undefined when no Level has that code; nothing is saved then.
 */
export function enterLevelCode(
  progression: Progression,
  enteredCode: string,
): SequenceLevel | undefined {
  const wantedCode = enteredCode.toUpperCase();
  const level = progression.levels.find((each) => each.levelCode.toUpperCase() === wantedCode);
  if (level !== undefined) {
    saveLastLevelReached(progression, level);
  }
  return level;
}

/** Where the game opens: the last Level reached, or Level 1 when there is none. */
export function getStartingLevel(progression: Progression): SequenceLevel {
  return loadLastLevelReached(progression) ?? getLevel(progression, 1);
}

const TIMER_MODE_KEY = 'timerMode';

const TIMER_MODES: readonly string[] = Object.values(TIMER_MODE);

function isTimerMode(value: string | undefined): value is TimerMode {
  return value !== undefined && TIMER_MODES.includes(value);
}

/** The Timer Mode the Player chose last, or Casual when there is none. */
export function loadTimerMode(progression: Progression): TimerMode {
  const saved = progression.storage.load(TIMER_MODE_KEY);
  return isTimerMode(saved) ? saved : TIMER_MODE.CASUAL;
}

/** The Timer Mode can't change while the current Level is Started, so a time never mixes both. */
export function isTimerModeLocked(currentLevelStatus: GameStatus): boolean {
  return currentLevelStatus === GAME_STATUS.PLAYING;
}

/** Saves the Player's choice unless the Timer Mode is locked. Returns the Timer Mode in effect. */
export function chooseTimerMode(
  progression: Progression,
  timerMode: TimerMode,
  currentLevelStatus: GameStatus,
): TimerMode {
  if (isTimerModeLocked(currentLevelStatus)) {
    return loadTimerMode(progression);
  }
  progression.storage.save(TIMER_MODE_KEY, timerMode);
  return timerMode;
}

const BEST_TIMES_KEY = 'bestTimes';

/** Best Times in Ticks, keyed by Level Code and Timer Mode, as saved under BEST_TIMES_KEY. */
type BestTimes = Readonly<Record<string, number>>;

function toBestTimeKey(levelCode: string, timerMode: TimerMode): string {
  return `${levelCode}:${timerMode}`;
}

/** The saved Best Times, or none when nothing (or nothing readable) is saved. */
function loadBestTimes(progression: Progression): BestTimes {
  const saved = progression.storage.load(BEST_TIMES_KEY);
  if (saved === undefined) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(saved);
    return typeof parsed === 'object' && parsed !== null ? (parsed as BestTimes) : {};
  } catch {
    return {};
  }
}

/**
 * The Level's Best Time in Ticks for the Timer Mode: elapsed in Casual, remaining in Countdown.
 * Undefined when the Level hasn't been completed in that mode.
 */
export function loadBestTime(
  progression: Progression,
  levelCode: string,
  timerMode: TimerMode,
): number | undefined {
  const bestTicks = loadBestTimes(progression)[toBestTimeKey(levelCode, timerMode)];
  return typeof bestTicks === 'number' ? bestTicks : undefined;
}

/** Fewer Ticks elapsed is better in Casual; more Ticks remaining is better in Countdown. */
function isBetterTime(timerMode: TimerMode, ticks: number, bestTicks: number): boolean {
  return timerMode === TIMER_MODE.CASUAL ? ticks < bestTicks : ticks > bestTicks;
}

export interface BestTimeResult {
  /** The Best Time after this run, in Ticks. */
  readonly bestTicks: number;
  /** Whether this run beat the Best Time. A first completion beats it; a tie doesn't. */
  readonly beaten: boolean;
}

/**
 * Saves a completed run's time as the Level's Best Time in the Timer Mode when it beats it.
 * ticks is elapsed in Casual and remaining in Countdown.
 */
export function recordBestTime(
  progression: Progression,
  levelCode: string,
  timerMode: TimerMode,
  ticks: number,
): BestTimeResult {
  const previousTicks = loadBestTime(progression, levelCode, timerMode);
  if (previousTicks !== undefined && !isBetterTime(timerMode, ticks, previousTicks)) {
    return { bestTicks: previousTicks, beaten: false };
  }
  const bestTimes = { ...loadBestTimes(progression), [toBestTimeKey(levelCode, timerMode)]: ticks };
  progression.storage.save(BEST_TIMES_KEY, JSON.stringify(bestTimes));
  return { bestTicks: ticks, beaten: true };
}

/** Forgets every Best Time, for every Level in both Timer Modes. */
export function clearBestTimes(progression: Progression): void {
  progression.storage.save(BEST_TIMES_KEY, JSON.stringify({}));
}
