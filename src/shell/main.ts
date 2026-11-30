import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import {
  createProgression,
  getLevel,
  getLevelAfter,
  LEVEL_AFTER,
  type LevelAfter,
  recordLevelCompleted,
} from 'src/progression/progression';
import { advanceGame, createGame, GAME_STATUS, getSnapshot } from 'src/rules/game';
import { DEATH_MESSAGE, MESSAGES } from 'src/strings/messages';

import { makeKeyboardInput } from './input';
import { drawLevelCompleteScreen, listenForContinue } from './levelComplete';
import { createLocalStorage } from './localStorage';
import { startLoop } from './loop';
import { advanceGuyMotion, createGuyMotion, getGuyDrawPosition } from './motion';
import { createGearRows, createKeyCountLabels, drawPanel } from './panel';
import { makePauseControl } from './pause';
import { drawPausedOverlay, drawSnapshot } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');
const levelLabel = document.querySelector<HTMLElement>('#level-label');
const collectiblesLabel = document.querySelector<HTMLElement>('#collectibles-label');
const timeLabel = document.querySelector<HTMLElement>('#time-label');
const inventoryList = document.querySelector<HTMLElement>('#inventory');
const hintLabel = document.querySelector<HTMLElement>('#hint');
const levelCompleteScreen = document.querySelector<HTMLElement>('#level-complete');
const levelCompleteHeading = document.querySelector<HTMLElement>('#level-complete-heading');
const nextLevelCode = document.querySelector<HTMLElement>('#next-level-code');
const continueButton = document.querySelector<HTMLButtonElement>('#continue');

if (
  canvas !== null &&
  message !== null &&
  levelLabel !== null &&
  collectiblesLabel !== null &&
  timeLabel !== null &&
  inventoryList !== null &&
  hintLabel !== null &&
  levelCompleteScreen !== null &&
  levelCompleteHeading !== null &&
  nextLevelCode !== null &&
  continueButton !== null
) {
  const levelCompleteElements = {
    screen: levelCompleteScreen,
    heading: levelCompleteHeading,
    nextLevelCode,
    continueButton,
  };
  continueButton.textContent = MESSAGES.CONTINUE;
  const keyCountLabels = createKeyCountLabels(inventoryList);
  const gearRows = createGearRows(inventoryList);
  const input = makeKeyboardInput(window);
  // Presses made while paused are dropped, so resuming never moves the Guy or restarts on its own.
  const pause = makePauseControl(window, document, input.discardPresses);
  const progression = createProgression(LEVEL_SEQUENCE_TEXTS, createLocalStorage(localStorage));
  let level = getLevel(progression, 1);
  let game = createGame(level.levelText);
  let motion = createGuyMotion(getSnapshot(game).guy);
  /** Shown after a Death, over the restarted Level, until the Player Starts it. */
  let deathMessage = '';
  /** What follows the Level, once it is complete; undefined until then. */
  let levelAfter: LevelAfter | undefined;

  function restartLevel(): void {
    game = createGame(level.levelText);
    motion = createGuyMotion(getSnapshot(game).guy);
    levelAfter = undefined;
  }

  function completeLevel(): void {
    recordLevelCompleted(progression, level.levelNumber);
    levelAfter = getLevelAfter(progression, level.levelNumber);
  }

  listenForContinue(window, levelCompleteElements, () => {
    if (levelAfter?.kind === LEVEL_AFTER.NEXT_LEVEL) {
      level = levelAfter.level;
      restartLevel();
    }
  });

  startLoop({
    isPaused: pause.isPaused,
    onTick: () => {
      if (input.takeRestart()) {
        restartLevel();
      }
      const statusBefore = getSnapshot(game).status;
      game = advanceGame(game, input.takeDirection());
      const { status, deathReason } = getSnapshot(game);
      if (status === GAME_STATUS.DEAD && deathReason !== undefined) {
        deathMessage = DEATH_MESSAGE[deathReason];
        restartLevel();
        return;
      }
      if (status === GAME_STATUS.COMPLETE && statusBefore !== GAME_STATUS.COMPLETE) {
        completeLevel();
      }
      if (status !== GAME_STATUS.NOT_STARTED) {
        deathMessage = '';
      }
      motion = advanceGuyMotion(motion, getSnapshot(game).guy);
    },
    onFrame: (tickFraction) => {
      const snapshot = getSnapshot(game);
      if (pause.isPaused()) {
        drawPausedOverlay(canvas, MESSAGES.PAUSED);
      } else {
        drawSnapshot(canvas, snapshot, getGuyDrawPosition(motion, tickFraction));
      }
      drawPanel(
        { levelLabel, collectiblesLabel, timeLabel, keyCountLabels, gearRows, hintLabel },
        snapshot,
        level.levelNumber,
      );
      message.textContent = deathMessage;
      drawLevelCompleteScreen(levelCompleteElements, levelAfter);
    },
  });
}
