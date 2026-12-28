import { GAME_STATUS, LEVEL_AFTER } from 'src/constants';
import { LEVEL_SEQUENCE_TEXTS } from 'src/progression/levelSequence';
import {
  chooseTimerMode,
  clearBestTimes,
  createProgression,
  enterLevelCode,
  getLevelAfter,
  isTimerModeLocked,
  loadStartingLevel,
  loadTimerMode,
  recordBestTime,
  recordLevelCompleted,
} from 'src/progression/progression';
import { advanceGame, createGame, getSnapshot } from 'src/rules/game';
import { DEATH_MESSAGE, MESSAGES } from 'src/strings/messages';
import type { Snapshot } from 'src/types/game';
import type { LevelAfter, Progression, SequenceLevel } from 'src/types/progression';

import { advanceFacing, advanceSlidingFacing, createFacing } from './facing';
import { makeKeyboardInput } from './input';
import { drawLevelCompleteScreen, listenForContinue } from './levelComplete';
import { createLocalStorage } from './localStorage';
import { startLoop } from './loop';
import {
  advanceMotion,
  createMotion,
  getDirtBlockDrawPositions,
  getGuyDrawPosition,
} from './motion';
import {
  createGearRows,
  createKeyCountRows,
  createSledgehammerCountRow,
  drawPanel,
  GEARS,
} from './panel';
import { drawPauseButton, listenForPauseButton, makePauseControl } from './pause';
import { drawPausedOverlay, drawSnapshot } from './renderer';
import {
  clearSettingsMessages,
  drawSettingsPanel,
  listenForClearBestTimes,
  listenForLevelCode,
  listenForTimerMode,
  writeSettingsText,
} from './settings';
import type { CompletedRun } from './types';

function levelParamToLevel(progression: Progression, search: string): SequenceLevel | undefined {
  if (!import.meta.env.DEV) {
    return undefined;
  }
  const levelNumber = Number(new URLSearchParams(search).get('level'));
  return progression.levels[levelNumber - 1];
}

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
const pauseButton = document.querySelector<HTMLButtonElement>('#pause-button');
const levelCompleteScreen = document.querySelector<HTMLElement>('#level-complete');
const levelCompleteHeading = document.querySelector<HTMLElement>('#level-complete-heading');
const runTime = document.querySelector<HTMLElement>('#run-time');
const bestTime = document.querySelector<HTMLElement>('#best-time');
const newBestTime = document.querySelector<HTMLElement>('#new-best-time');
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
  '#settings-clear-best-times'
);
const settingsBestTimesMessage = document.querySelector<HTMLElement>(
  '#settings-best-times-message'
);

if (
  canvas !== null &&
  message !== null &&
  levelLabel !== null &&
  collectiblesLabel !== null &&
  timeLabel !== null &&
  inventoryList !== null &&
  hintLabel !== null &&
  pauseButton !== null &&
  levelCompleteScreen !== null &&
  levelCompleteHeading !== null &&
  runTime !== null &&
  bestTime !== null &&
  newBestTime !== null &&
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
    bestTimesMessage: settingsBestTimesMessage,
    clearBestTimesButton: settingsClearBestTimes,
    levelCodeButton,
    levelCodeForm,
    levelCodeInput,
    levelCodeLabel,
    levelCodeMessage,
    panel: settingsPanel,
    timerModeFieldset,
    timerModeLegend,
  };
  writeSettingsText(settingsElements);
  const levelCompleteElements = {
    bestTime,
    continueButton,
    heading: levelCompleteHeading,
    newBestTime,
    nextLevelCode,
    runTime,
    screen: levelCompleteScreen,
  };
  continueButton.textContent = MESSAGES.CONTINUE;
  newBestTime.textContent = MESSAGES.NEW_BEST_TIME;
  const keyCountRows = createKeyCountRows();
  const gearRows = createGearRows();
  const sledgehammerCountRow = createSledgehammerCountRow();
  inventoryList.append(
    ...keyCountRows.rows,
    ...GEARS.map((gear) => gearRows[gear]),
    sledgehammerCountRow.row
  );
  const input = makeKeyboardInput(window);
  const pause = makePauseControl(
    window,
    document,
    () => {
      input.discardPresses();
      clearSettingsMessages(settingsElements);
    },
    () => getSnapshot(game).status === GAME_STATUS.DEAD
  );
  listenForPauseButton(pauseButton, pause);
  const progression = createProgression(LEVEL_SEQUENCE_TEXTS, createLocalStorage(localStorage));
  let level =
    levelParamToLevel(progression, window.location.search) ?? loadStartingLevel(progression);
  let timerMode = loadTimerMode(progression);
  let game = createGame(level.levelText, timerMode);
  let motion = createMotion(getSnapshot(game));
  let facing = createFacing();
  let levelAfter: LevelAfter | undefined;
  let completedRun: CompletedRun | undefined;

  function restartLevel(): void {
    game = createGame(level.levelText, timerMode);
    motion = createMotion(getSnapshot(game));
    facing = createFacing();
    levelAfter = undefined;
    completedRun = undefined;
  }

  function completeLevel(snapshot: Snapshot): void {
    recordLevelCompleted(progression, level.levelNumber);
    levelAfter = getLevelAfter(progression, level.levelNumber);
    const runTicks = getRunTicks(snapshot);
    const { beaten, bestTicks } = recordBestTime(progression, level.levelCode, timerMode, runTicks);
    completedRun = { beaten, bestTicks, runTicks };
  }

  listenForClearBestTimes(settingsElements, () => {
    clearBestTimes(progression);
  });

  listenForContinue(window, levelCompleteElements, () => {
    if (levelAfter?.kind === LEVEL_AFTER.NEXT_LEVEL) {
      level = levelAfter.level;
      restartLevel();
    }
  });

  listenForLevelCode(settingsElements, (enteredCode) => {
    const enteredLevel = enterLevelCode(progression, enteredCode);
    if (enteredLevel !== undefined) {
      level = enteredLevel;
      restartLevel();
    }
    return enteredLevel;
  });

  listenForTimerMode(settingsElements, (chosenMode) => {
    const { status } = getSnapshot(game);
    timerMode = chooseTimerMode(progression, chosenMode, status);
    if (status === GAME_STATUS.NOT_STARTED) {
      restartLevel();
    }
  });

  startLoop({
    isPaused: pause.isPaused,
    onFrame: (tickFraction) => {
      const snapshot = getSnapshot(game);
      if (pause.isPaused()) {
        drawPausedOverlay(canvas, MESSAGES.PAUSED);
      } else {
        const drawPositions = {
          dirtBlocks: getDirtBlockDrawPositions(motion, tickFraction),
          guy: getGuyDrawPosition(motion, tickFraction),
        };
        drawSnapshot(canvas, snapshot, drawPositions, facing.direction);
      }
      drawPanel(
        {
          collectiblesLabel,
          gearRows,
          hintLabel,
          keyCountLabels: keyCountRows.labels,
          levelLabel,
          sledgehammerCountLabel: sledgehammerCountRow.label,
          timeLabel,
        },
        snapshot,
        level.levelNumber
      );
      drawPauseButton(pauseButton, pause);
      message.textContent =
        snapshot.deathReason === undefined ? '' : DEATH_MESSAGE[snapshot.deathReason];
      drawLevelCompleteScreen(levelCompleteElements, levelAfter, completedRun);
      drawSettingsPanel(
        settingsElements,
        pause.isPaused(),
        timerMode,
        isTimerModeLocked(snapshot.status)
      );
    },
    onTick: () => {
      const isAnyKeyPressed = input.takeAnyPress();
      if (getSnapshot(game).status === GAME_STATUS.DEAD) {
        if (isAnyKeyPressed) {
          input.forgetKeys();
          restartLevel();
        } else {
          motion = advanceMotion(motion, getSnapshot(game));
          facing = advanceFacing(facing, null);
        }
        return;
      }
      if (input.takeRestart()) {
        restartLevel();
      }
      const before = getSnapshot(game);
      const direction = input.takeDirection();
      game = advanceGame(game, direction, input.takeUse());
      const snapshot = getSnapshot(game);
      if (snapshot.status === GAME_STATUS.COMPLETE && before.status !== GAME_STATUS.COMPLETE) {
        completeLevel(snapshot);
      }
      motion = advanceMotion(motion, snapshot);
      facing =
        before.slide === undefined
          ? advanceFacing(facing, before.status === GAME_STATUS.COMPLETE ? null : direction)
          : advanceSlidingFacing(facing, before.guy, snapshot.guy);
    },
  });
}
