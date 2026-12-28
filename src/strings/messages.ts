import { DEATH_REASON, GEAR, KEY_COLOR, TICKS_PER_SECOND, TIMER_MODE } from 'src/constants';
import type { DeathReason } from 'src/types/death';
import type { Gear, KeyColor } from 'src/types/keys';
import type { TimerMode } from 'src/types/timerMode';

/** Text the Player reads on screen. */
export const MESSAGES = {
  BEST_TIMES_CLEARED: 'Best Times cleared',
  CLEAR_BEST_TIMES: 'Clear Best Times',
  CONTINUE: 'Continue (Enter)',
  GO: 'Go',
  LEVEL_CODE: 'Level Code',
  LEVEL_COMPLETE: 'Level complete',
  NEW_BEST_TIME: 'New Best Time!',
  PAUSE: 'Pause',
  PAUSED: 'Paused',
  RESUME: 'Resume',
  SEQUENCE_COMPLETE: 'Level Sequence complete',
  TIMER_MODE: 'Timer Mode',
} as const;

/** The settings panel's name for each Timer Mode. */
export const TIMER_MODE_LABEL: Readonly<Record<TimerMode, string>> = {
  [TIMER_MODE.CASUAL]: 'Casual',
  [TIMER_MODE.COUNTDOWN]: 'Countdown',
};

/** What the Player reads after a Death, until the restarted Level is Started. */
export const DEATH_MESSAGE: Readonly<Record<DeathReason, string>> = {
  [DEATH_REASON.DROWNED]: 'Drowned',
  [DEATH_REASON.OUT_OF_TIME]: 'Out of time',
};

/** The side panel's Inventory line for a Gear the Guy carries. */
export const GEAR_LABEL: Readonly<Record<Gear, string>> = {
  [GEAR.ICE]: 'Ice Boots',
  [GEAR.WATER]: 'Water Gear',
};

/** The side panel's heading: "Level 1", or "Level 1: <name>" when the Level has a name. */
export function levelNumberToLabel(levelNumber: number, levelName: string | undefined): string {
  const label = `Level ${levelNumber}`;
  return levelName === undefined ? label : `${label}: ${levelName}`;
}

/** The side panel's Collectible count: how many the Guy still has to collect. */
export function collectiblesRemainingToLabel(collectiblesRemaining: number): string {
  return `Collectibles needed: ${collectiblesRemaining}`;
}

const KEY_COLOR_NAME: Readonly<Record<KeyColor, string>> = {
  [KEY_COLOR.BLUE]: 'Blue',
  [KEY_COLOR.GREEN]: 'Green',
  [KEY_COLOR.RED]: 'Red',
  [KEY_COLOR.YELLOW]: 'Yellow',
};

/** One line of the side panel's Inventory: how many Keys of a color the Guy carries. */
export function keyCountToLabel(color: KeyColor, keyCount: number): string {
  return `${KEY_COLOR_NAME[color]} Keys: ${keyCount}`;
}

/** The side panel's Inventory line for Sledgehammers. */
export function sledgehammerCountToLabel(sledgehammerCount: number): string {
  return `Sledgehammers: ${sledgehammerCount}`;
}

/** The side panel's time in whole seconds: elapsed in Casual mode, remaining in Countdown. */
export function secondsToTimeLabel(seconds: number): string {
  return `Time: ${seconds}`;
}

/** The Level-complete screen's line giving the next Level's Level Code. */
export function nextLevelCodeToLabel(levelCode: string): string {
  return `Next Level Code: ${levelCode}`;
}

/** The settings panel's reply to a Level Code that loaded a Level. */
export function levelLoadedToLabel(levelNumber: number, levelCode: string): string {
  return `Level loaded: Level ${levelNumber} (${levelCode})`;
}

/** The settings panel's reply to a Level Code no Level has. */
export function unknownLevelCodeToLabel(enteredCode: string): string {
  return `Unknown Level Code: ${enteredCode}`;
}

const HUNDREDTHS_PER_TICK = 100 / TICKS_PER_SECOND;

/** A recorded time: whole seconds, then the Ticks as hundredths of a second, e.g. 12.35. */
function ticksToSecondsText(ticks: number): string {
  const seconds = Math.floor(ticks / TICKS_PER_SECOND);
  const hundredths = (ticks % TICKS_PER_SECOND) * HUNDREDTHS_PER_TICK;
  return `${seconds}.${String(hundredths).padStart(2, '0')}`;
}

/** The Level-complete screen's time for this run: elapsed in Casual, remaining in Countdown. */
export function runTimeToLabel(ticks: number): string {
  return `Time: ${ticksToSecondsText(ticks)}`;
}

/** The Level-complete screen's Best Time for this Level in the current Timer Mode. */
export function bestTimeToLabel(ticks: number): string {
  return `Best Time: ${ticksToSecondsText(ticks)}`;
}
