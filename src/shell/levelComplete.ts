import { LEVEL_AFTER, type LevelAfter } from 'src/progression/progression';
import { MESSAGES, nextLevelCodeToLabel } from 'src/strings/messages';

const CONTINUE_KEY = 'Enter';

export interface LevelCompleteElements {
  readonly screen: HTMLElement;
  readonly heading: HTMLElement;
  readonly nextLevelCode: HTMLElement;
  readonly continueButton: HTMLButtonElement;
}

/**
 * The Continue button, or Enter anywhere on the page, calls onContinue while the screen is shown.
 * Enter's default is prevented so a focused button isn't pressed a second time.
 */
export function listenForContinue(
  target: Window,
  elements: LevelCompleteElements,
  onContinue: () => void,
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

/** Shows the screen with what follows the completed Level, or hides it when levelAfter is undefined. */
export function drawLevelCompleteScreen(
  elements: LevelCompleteElements,
  levelAfter: LevelAfter | undefined,
): void {
  elements.screen.hidden = levelAfter === undefined;
  if (levelAfter === undefined) {
    return;
  }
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
