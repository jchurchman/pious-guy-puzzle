import { GAME_STATUS, LEVEL_AFTER, TOOL } from 'src/constants';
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
import type { Direction } from 'src/types/direction';
import type { Snapshot } from 'src/types/game';
import type { LevelAfter, Progression, SequenceLevel } from 'src/types/progression';

import {
  advanceAimingFacing,
  advanceFacing,
  advanceFacingAfterTick,
  createFacing,
  type Facing,
} from './facing';
import { listenForActionButton, listenForPointer, makePlayerInput } from './input';
import { drawLevelCompleteScreen, listenForContinue } from './levelComplete';
import { createLocalStorage, tryProbeSave } from './localStorage';
import { startLoop } from './loop';
import {
  advanceMotion,
  createMotion,
  getDirtBlockDrawPositions,
  getGuyDrawPosition,
} from './motion';
import { createPanel, drawPanel } from './panel';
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
import { createTitleScreen, showTitleScreen } from './title';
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

function isToolSpent(before: Snapshot, after: Snapshot): boolean {
  return Object.values(TOOL).some(
    (tool) => after.inventory.tools[tool] < before.inventory.tools[tool]
  );
}

/** Which way to draw the Guy after a Tick. Being carried wins over aiming a Tool. */
function getNextFacing(
  facing: Facing,
  before: Snapshot,
  after: Snapshot,
  direction: Direction | null
): Facing {
  const isCarried = before.slide !== undefined || before.conveyor !== undefined;
  if (isCarried || after.aim === undefined) {
    return advanceFacingAfterTick(facing, before, after, direction);
  }
  return advanceAimingFacing(facing, after.aim);
}

const titleScreen = createTitleScreen(document);
const play = document.querySelector<HTMLElement>('#play');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');
const panel = createPanel(document);
const pauseButton = document.querySelector<HTMLButtonElement>('#pause-button');
const useButton = document.querySelector<HTMLButtonElement>('#use-button');
const restartButton = document.querySelector<HTMLButtonElement>('#restart-button');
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
  titleScreen !== undefined &&
  play !== null &&
  canvas !== null &&
  message !== null &&
  panel !== undefined &&
  pauseButton !== null &&
  useButton !== null &&
  restartButton !== null &&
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
  const openStorage = (): Storage => localStorage;
  const progression = createProgression(LEVEL_SEQUENCE_TEXTS, createLocalStorage(openStorage));

  /** Wires up the controls and runs the game; nothing listens to the Player before this. */
  const startGame = (startingLevel: SequenceLevel): void => {
    play.hidden = false;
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
    const input = makePlayerInput(window);
    listenForPointer(canvas, input);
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
    useButton.textContent = MESSAGES.USE;
    listenForActionButton(useButton, input.pressUse);
    restartButton.textContent = MESSAGES.RESTART;
    listenForActionButton(restartButton, input.pressRestart);
    let level = startingLevel;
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
      const { beaten, bestTicks } = recordBestTime(
        progression,
        level.levelCode,
        timerMode,
        runTicks
      );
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
          drawSnapshot(canvas, snapshot, drawPositions, facing.direction, performance.now());
        }
        drawPanel(panel, snapshot, level.levelNumber);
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
        const isAnyPressed = input.takeAnyPress();
        if (getSnapshot(game).status === GAME_STATUS.DEAD) {
          if (isAnyPressed) {
            input.forgetInput();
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
        if (snapshot.aim !== undefined && isToolSpent(before, snapshot)) {
          input.fixPointer(snapshot.aim);
        }
        if (snapshot.status === GAME_STATUS.COMPLETE && before.status !== GAME_STATUS.COMPLETE) {
          completeLevel(snapshot);
        }
        motion = advanceMotion(motion, snapshot);
        facing = getNextFacing(facing, before, snapshot, direction);
      },
    });
  };

  const levelFromUrl = levelParamToLevel(progression, window.location.search);
  if (levelFromUrl === undefined) {
    showTitleScreen(titleScreen, tryProbeSave(openStorage), () => {
      startGame(loadStartingLevel(progression));
    });
  } else {
    startGame(levelFromUrl);
  }
}
