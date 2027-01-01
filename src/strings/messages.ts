import { DEATH_REASON, GEAR, KEY_COLOR, TICKS_PER_SECOND, TIMER_MODE, TOOL } from 'src/constants';
import type { DeathReason } from 'src/types/death';
import type { Gear, KeyColor, Tool } from 'src/types/keys';
import type { TimerMode } from 'src/types/timerMode';

/** Text the Player reads on screen. */
export const MESSAGES = {
  BEST_TIMES_CLEARED: 'Best Times cleared',
  CANNOT_SAVE: "Your browser isn't letting the game save, so write down your Passphrases.",
  CARRIED: 'Carried',
  CLEAR_BEST_TIMES: 'Clear Best Times',
  COLLECTIBLES_NEEDED: 'Insights needed',
  CONTINUE: 'Continue (Enter)',
  GAME_NAME: 'Pious Guy Puzzle',
  GO: 'Go',
  LEVEL: 'Chapter',
  LEVEL_CODE: 'Passphrase',
  LEVEL_COMPLETE: 'Chapter complete',
  NEW_BEST_TIME: 'New Best Time!',
  PAUSE: 'Pause (P)',
  PAUSED: 'Paused',
  RESTART: 'Restart (R)',
  RESUME: 'Resume (P)',
  SEQUENCE_COMPLETE: "You've reached the end, for now.",
  START: 'Start',
  TIME: 'Time',
  TIMER_MODE: 'Timer Mode',
  TOOLS: 'Tools',
  USE: 'Use (E)',
} as const;

/** The title screen's premise, one paragraph each. */
export const PREMISE: readonly string[] = [
  "Life has knocked him down more times than he can count. Now he's out looking for answers.",
  'Gather what each place has to teach, pay your way past the guards, and gain understanding.',
];

/** The title screen's list of what the Player presses or taps, and what it does. */
export const CONTROLS: readonly { readonly action: string; readonly input: string }[] = [
  { action: 'Move', input: 'Arrow keys or W\u00a0A\u00a0S\u00a0D' },
  { action: 'Move toward that point; hold to keep moving', input: 'Tap or click the game area' },
  { action: 'Ready a Tool, then move to aim it', input: 'E or the Use button' },
  { action: 'Restart the Chapter', input: 'R or the Restart button' },
  { action: 'Pause and open settings', input: 'P, Space or the Pause button' },
  { action: 'Continue after completing a Chapter', input: 'Enter or the Continue button' },
];

/** The settings panel's name for each Timer Mode. */
export const TIMER_MODE_LABEL: Readonly<Record<TimerMode, string>> = {
  [TIMER_MODE.CASUAL]: 'Casual',
  [TIMER_MODE.COUNTDOWN]: 'Countdown',
};

/** What the Player reads after a Death, until the restarted Level is Started. */
export const DEATH_MESSAGE: Readonly<Record<DeathReason, string>> = {
  [DEATH_REASON.BURNED]: 'You burned up.',
  [DEATH_REASON.CRUSHED]: 'You were crushed.',
  [DEATH_REASON.DROWNED]: 'You went under.',
  [DEATH_REASON.FELL]: 'You fell into the Void.',
  [DEATH_REASON.OUT_OF_TIME]: 'Time ran out.',
};

/** The side panel's name for each Gear. */
export const GEAR_LABEL: Readonly<Record<Gear, string>> = {
  [GEAR.CONVEYOR]: 'Work Boots',
  [GEAR.ICE]: 'Ice Boots',
  [GEAR.LAVA]: 'Hovercraft',
  [GEAR.WATER]: 'Boat',
};

/** The side panel's Level counter: "1", or "1: <name>" when the Level has a name. */
export function levelNumberToCounterText(
  levelNumber: number,
  levelName: string | undefined
): string {
  return levelName === undefined ? `${levelNumber}` : `${levelNumber}: ${levelName}`;
}

/** The accessible name of a Gear's Inventory slot. */
export function gearToLabel(gear: Gear, carried: boolean): string {
  return `${GEAR_LABEL[gear]}: ${carried ? 'carried' : 'not carried'}`;
}

const KEY_PLURAL_LABEL: Readonly<Record<KeyColor, string>> = {
  [KEY_COLOR.BLUE]: 'Diamonds',
  [KEY_COLOR.GREEN]: 'Dollars',
  [KEY_COLOR.RED]: 'Rubies',
  [KEY_COLOR.YELLOW]: 'Gold',
};

/** The accessible name of a Key's Inventory slot, with how many the Guy carries. */
export function keyCountToLabel(color: KeyColor, keyCount: number): string {
  return `${KEY_PLURAL_LABEL[color]}: ${keyCount}`;
}

const TOOL_PLURAL_LABEL: Readonly<Record<Tool, string>> = {
  [TOOL.SLEDGEHAMMER]: 'Sledgehammers',
};

/** The accessible name of a Tool's Inventory slot, with how many he carries. */
export function toolCountToLabel(tool: Tool, count: number, isSelected: boolean): string {
  return `${TOOL_PLURAL_LABEL[tool]}: ${count}${isSelected ? ', selected' : ''}`;
}

/** The Level-complete screen's line giving the next Level's Level Code. */
export function nextLevelCodeToLabel(levelCode: string): string {
  return `Next Passphrase: ${levelCode}`;
}

/** The settings panel's reply to a Level Code that loaded a Level. */
export function levelLoadedToLabel(levelNumber: number, levelCode: string): string {
  return `Chapter loaded: Chapter ${levelNumber} (${levelCode})`;
}

/** The settings panel's reply to a Level Code no Level has. */
export function unknownLevelCodeToLabel(enteredCode: string): string {
  return `Unknown Passphrase: ${enteredCode}`;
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
