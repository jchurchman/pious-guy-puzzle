import { CONTROLS, MESSAGES, PREMISE } from 'src/strings/messages';

export interface TitleScreen {
  readonly controls: HTMLElement;
  readonly heading: HTMLElement;
  readonly premise: HTMLElement;
  readonly saveWarning: HTMLElement;
  readonly screen: HTMLElement;
  readonly startButton: HTMLButtonElement;
}

export function createTitleScreen(root: ParentNode): TitleScreen | undefined {
  const controls = root.querySelector<HTMLElement>('#title-controls');
  const heading = root.querySelector<HTMLElement>('#title-heading');
  const premise = root.querySelector<HTMLElement>('#title-premise');
  const saveWarning = root.querySelector<HTMLElement>('#title-save-warning');
  const screen = root.querySelector<HTMLElement>('#title-screen');
  const startButton = root.querySelector<HTMLButtonElement>('#start-button');
  if (
    controls === null ||
    heading === null ||
    premise === null ||
    saveWarning === null ||
    screen === null ||
    startButton === null
  ) {
    return undefined;
  }
  return { controls, heading, premise, saveWarning, screen, startButton };
}

function createTextElement(tag: 'dd' | 'dt' | 'p', text: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function writeTitleText(title: TitleScreen): void {
  title.heading.textContent = MESSAGES.GAME_NAME;
  title.premise.append(...PREMISE.map((line) => createTextElement('p', line)));
  title.controls.append(
    ...CONTROLS.flatMap(({ action, input }) => [
      createTextElement('dt', input),
      createTextElement('dd', action),
    ])
  );
  title.saveWarning.textContent = MESSAGES.CANNOT_SAVE;
  title.startButton.textContent = MESSAGES.START;
}

/**
 * Shows the title screen from its top, with Start focused, warning the Player when the game can't
 * save. Pressing Start hides it, scrolls back to the top, then calls onStart.
 */
export function showTitleScreen(title: TitleScreen, canSave: boolean, onStart: () => void): void {
  writeTitleText(title);
  title.saveWarning.hidden = canSave;
  if (!canSave) {
    title.startButton.setAttribute('aria-describedby', title.saveWarning.id);
  }
  title.screen.hidden = false;
  title.startButton.focus({ preventScroll: true });
  title.startButton.addEventListener(
    'click',
    () => {
      title.screen.hidden = true;
      window.scrollTo(0, 0);
      onStart();
    },
    { once: true }
  );
}
