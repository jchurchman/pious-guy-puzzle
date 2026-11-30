import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import {
  chooseTimerMode,
  clearBestTimes,
  createProgression,
  enterLevelCode,
  getLevelAfter,
  getStartingLevel,
  isTimerModeLocked,
  LEVEL_AFTER,
  type LevelAfter,
  loadTimerMode,
  type Progression,
  recordBestTime,
  recordLevelCompleted,
  type SequenceLevel,
} from 'src/progression/progression';
import { advanceGame, createGame, GAME_STATUS, getSnapshot, type Snapshot } from 'src/rules/game';
import { DEATH_MESSAGE, MESSAGES } from 'src/strings/messages';

import { makeKeyboardInput } from './input';
import {
  type CompletedRun,
  drawLevelCompleteScreen,
  listenForClearBestTimes as listenForCompleteClearBestTimes,
  listenForContinue,
} from './levelComplete';
import { createLocalStorage } from './localStorage';
import { startLoop } from './loop';
import {
  advanceMotion,
  createMotion,
  getDirtBlockDrawPositions,
  getGuyDrawPosition,
} from './motion';
import { createDynamiteCountLabel, createGearRows, createKeyCountLabels, drawPanel } from './panel';
import { makePauseControl } from './pause';
import { drawPausedOverlay, drawSnapshot } from './renderer';
import {
  clearSettingsMessages,
  drawSettingsPanel,
  listenForClearBestTimes as listenForSettingsClearBestTimes,
  listenForLevelCode,
  listenForTimerMode,
  writeSettingsText,
} from './settings';

/** Development builds only: the Level N in a `?level=N` URL parameter, if there is one. */
function levelParamToLevel(progression: Progression, search: string): SequenceLevel | undefined {
  if (!import.meta.env.DEV) {
    return undefined;
  }
  const levelNumber = Number(new URLSearchParams(search).get('level'));
  return progression.levels[levelNumber - 1];
}

/** A completed run's time in Ticks: elapsed in Casual mode, remaining in Countdown. */
function getRunTicks(snapshot: Snapshot): number {
  return snapshot.remainingTicks ?? snapshot.elapsedTicks;
}

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');
const levelLabel = document.querySelector<HTMLElement>('#level-label');
const collectiblesLabel = document.querySelector<HTMLElement>('#collectibles-label');
const timeLabel = document.querySelector<HTMLElement>('#time-label');
const inventoryList = document.querySelector<HTMLElement>('#inventory');
const hintLabel = document.querySelector<HTMLElement>('#hint');
const levelCompleteScreen = document.querySelector<HTMLElement>('#level-complete');
const levelCompleteHeading = document.querySelector<HTMLElement>('#level-complete-heading');
const runTime = document.querySelector<HTMLElement>('#run-time');
const bestTime = document.querySelector<HTMLElement>('#best-time');
const newBestTime = document.querySelector<HTMLElement>('#new-best-time');
const completeClearBestTimes = document.querySelector<HTMLButtonElement>(
  '#complete-clear-best-times',
);
const nextLevelCode = document.querySelector<HTMLElement>('#next-level-code');
const continueButton = document.querySelector<HTMLButtonElement>('#continue');
const settingsPanel = document.querySelector<HTMLElement>('#settings');
const timerModeFieldset = document.querySelector<HTMLFieldSetElement>('#timer-mode');
const timerModeLegend = document.querySelector<HTMLElement>('#timer-mode-legend');
const levelCodeForm = document.querySelector<HTMLFormElement>('#level-code-form');
const levelCodeLabel = document.querySelector<HTMLElement>('#level-code-label');
const levelCodeInput = document.querySelector<HTMLInputElement>('#level-code-input');
const levelCodeButton = document.querySelector<HTMLButtonElement>('#level-code-button');
const levelCodeMessage = document.querySelector<HTMLElement>('#level-code-message');
const settingsClearBestTimes = document.querySelector<HTMLButtonElement>(
  '#settings-clear-best-times',
);
const settingsBestTimesMessage = document.querySelector<HTMLElement>(
  '#settings-best-times-message',
);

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
  runTime !== null &&
  bestTime !== null &&
  newBestTime !== null &&
  completeClearBestTimes !== null &&
  nextLevelCode !== null &&
  continueButton !== null &&
  settingsPanel !== null &&
  timerModeFieldset !== null &&
  timerModeLegend !== null &&
  levelCodeForm !== null &&
  levelCodeLabel !== null &&
  levelCodeInput !== null &&
  levelCodeButton !== null &&
  levelCodeMessage !== null &&
  settingsClearBestTimes !== null &&
  settingsBestTimesMessage !== null
) {
  const settingsElements = {
    panel: settingsPanel,
    timerModeFieldset,
    timerModeLegend,
    levelCodeForm,
    levelCodeLabel,
    levelCodeInput,
    levelCodeButton,
    levelCodeMessage,
    clearBestTimesButton: settingsClearBestTimes,
    bestTimesMessage: settingsBestTimesMessage,
  };
  writeSettingsText(settingsElements);
  const levelCompleteElements = {
    screen: levelCompleteScreen,
    heading: levelCompleteHeading,
    runTime,
    bestTime,
    newBestTime,
    clearBestTimesButton: completeClearBestTimes,
    nextLevelCode,
    continueButton,
  };
  continueButton.textContent = MESSAGES.CONTINUE;
  newBestTime.textContent = MESSAGES.NEW_BEST_TIME;
  completeClearBestTimes.textContent = MESSAGES.CLEAR_BEST_TIMES;
  const keyCountLabels = createKeyCountLabels(inventoryList);
  const gearRows = createGearRows(inventoryList);
  const dynamiteCountLabel = createDynamiteCountLabel(inventoryList);
  const input = makeKeyboardInput(window);
  // Presses made while paused are dropped, so resuming never moves the Guy or restarts on its own.
  const pause = makePauseControl(window, document, () => {
    input.discardPresses();
    clearSettingsMessages(settingsElements);
  });
  const progression = createProgression(LEVEL_SEQUENCE_TEXTS, createLocalStorage(localStorage));
  let level =
    levelParamToLevel(progression, window.location.search) ?? getStartingLevel(progression);
  let timerMode = loadTimerMode(progression);
  let game = createGame(level.levelText, timerMode);
  let motion = createMotion(getSnapshot(game));
  /** Shown after a Death, over the restarted Level, until the Player Starts it. */
  let deathMessage = '';
  /** What follows the Level, once it is complete; undefined until then. */
  let levelAfter: LevelAfter | undefined;
  /** How the Player did, once the Level is complete; undefined until then. */
  let completedRun: CompletedRun | undefined;

  function restartLevel(): void {
    game = createGame(level.levelText, timerMode);
    motion = createMotion(getSnapshot(game));
    levelAfter = undefined;
    completedRun = undefined;
  }

  function completeLevel(snapshot: Snapshot): void {
    recordLevelCompleted(progression, level.levelNumber);
    levelAfter = getLevelAfter(progression, level.levelNumber);
    const runTicks = getRunTicks(snapshot);
    const { bestTicks, beaten } = recordBestTime(progression, level.levelCode, timerMode, runTicks);
    completedRun = { runTicks, bestTicks, beaten };
  }

  // Clearing forgets every Best Time; a Level-complete screen on show says so instead of its Best.
  function forgetBestTimes(): void {
    clearBestTimes(progression);
    if (completedRun !== undefined) {
      completedRun = { runTicks: completedRun.runTicks, bestTicks: undefined, beaten: false };
    }
  }
  listenForCompleteClearBestTimes(levelCompleteElements, forgetBestTimes);
  listenForSettingsClearBestTimes(settingsElements, forgetBestTimes);

  listenForContinue(window, levelCompleteElements, () => {
    if (levelAfter?.kind === LEVEL_AFTER.NEXT_LEVEL) {
      level = levelAfter.level;
      restartLevel();
    }
  });

  // A known code abandons the current Level at once; it shows, not Started, when play resumes.
  listenForLevelCode(settingsElements, (enteredCode) => {
    const enteredLevel = enterLevelCode(progression, enteredCode);
    if (enteredLevel !== undefined) {
      level = enteredLevel;
      deathMessage = '';
      restartLevel();
    }
    return enteredLevel;
  });

  // A Level not yet Started is started again in the new mode, so its time shows the new way. A
  // complete Level keeps its screen; the next Level starts in the new mode.
  listenForTimerMode(settingsElements, (chosenMode) => {
    const { status } = getSnapshot(game);
    timerMode = chooseTimerMode(progression, chosenMode, status);
    if (status === GAME_STATUS.NOT_STARTED) {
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
      game = advanceGame(game, input.takeDirection(), input.takeUse());
      const snapshot = getSnapshot(game);
      const { status, deathReason } = snapshot;
      if (status === GAME_STATUS.DEAD && deathReason !== undefined) {
        deathMessage = DEATH_MESSAGE[deathReason];
        restartLevel();
        return;
      }
      if (status === GAME_STATUS.COMPLETE && statusBefore !== GAME_STATUS.COMPLETE) {
        completeLevel(snapshot);
      }
      if (status !== GAME_STATUS.NOT_STARTED) {
        deathMessage = '';
      }
      motion = advanceMotion(motion, snapshot);
    },
    onFrame: (tickFraction) => {
      const snapshot = getSnapshot(game);
      if (pause.isPaused()) {
        drawPausedOverlay(canvas, MESSAGES.PAUSED);
      } else {
        drawSnapshot(canvas, snapshot, {
          guy: getGuyDrawPosition(motion, tickFraction),
          dirtBlocks: getDirtBlockDrawPositions(motion, tickFraction),
        });
      }
      drawPanel(
        {
          levelLabel,
          collectiblesLabel,
          timeLabel,
          keyCountLabels,
          gearRows,
          dynamiteCountLabel,
          hintLabel,
        },
        snapshot,
        level.levelNumber,
      );
      message.textContent = deathMessage;
      drawLevelCompleteScreen(levelCompleteElements, levelAfter, completedRun);
      drawSettingsPanel(
        settingsElements,
        pause.isPaused(),
        timerMode,
        isTimerModeLocked(snapshot.status),
      );
    },
  });
}
