import { LEVEL_AFTER } from 'src/constants';
import {
  bestTimeToLabel,
  MESSAGES,
  nextLevelCodeToLabel,
  runTimeToLabel,
} from 'src/strings/messages';
import type { LevelAfter } from 'src/types/progression';

import type { CompletedRun } from './types';

const CONTINUE_KEY = 'Enter';

export interface LevelCompleteElements {
  readonly bestTime: HTMLElement;
  readonly clearBestTimesButton: HTMLButtonElement;
  readonly continueButton: HTMLButtonElement;
  readonly heading: HTMLElement;
  readonly newBestTime: HTMLElement;
  readonly nextLevelCode: HTMLElement;
  readonly runTime: HTMLElement;
  readonly screen: HTMLElement;
}

/**
 * The Continue button, or Enter anywhere on the page, calls onContinue while the screen is shown.
 * Enter's default is prevented so a focused button isn't pressed a second time.
 */
export function listenForContinue(
  target: Window,
  elements: LevelCompleteElements,
  onContinue: () => void
): void {
  elements.continueButton.addEventListener('click', onContinue);
  target.addEventListener('keydown', (event) => {
    if (event.code !== CONTINUE_KEY || event.repeat || elements.screen.hidden) {
      return;
    }
    event.preventDefault();
    onContinue();
  });
}

/**
 * Clear Best Times calls onClearBestTimes, then hands the keyboard back to the game so Enter
 * continues rather than pressing the button again.
 */
export function listenForClearBestTimes(
  elements: LevelCompleteElements,
  onClearBestTimes: () => void
): void {
  elements.clearBestTimesButton.addEventListener('click', () => {
    onClearBestTimes();
    elements.clearBestTimesButton.blur();
  });
}

function drawCompletedRun(elements: LevelCompleteElements, completedRun: CompletedRun): void {
  elements.runTime.textContent = runTimeToLabel(completedRun.runTicks);
  elements.bestTime.textContent =
    completedRun.bestTicks === undefined
      ? MESSAGES.BEST_TIMES_CLEARED
      : bestTimeToLabel(completedRun.bestTicks);
  elements.newBestTime.hidden = !completedRun.beaten;
  elements.clearBestTimesButton.hidden = completedRun.bestTicks === undefined;
}

/**
 * Shows the screen with how the Player did and what follows the completed Level, or hides it when
 * the Level isn't complete.
 */
export function drawLevelCompleteScreen(
  elements: LevelCompleteElements,
  levelAfter: LevelAfter | undefined,
  completedRun: CompletedRun | undefined
): void {
  elements.screen.hidden = levelAfter === undefined || completedRun === undefined;
  if (levelAfter === undefined || completedRun === undefined) {
    return;
  }
  drawCompletedRun(elements, completedRun);
  const hasNextLevel = levelAfter.kind === LEVEL_AFTER.NEXT_LEVEL;
  elements.heading.textContent = hasNextLevel
    ? MESSAGES.LEVEL_COMPLETE
    : MESSAGES.SEQUENCE_COMPLETE;
  elements.nextLevelCode.textContent = hasNextLevel
    ? nextLevelCodeToLabel(levelAfter.level.levelCode)
    : '';
  elements.nextLevelCode.hidden = !hasNextLevel;
  elements.continueButton.hidden = !hasNextLevel;
}
