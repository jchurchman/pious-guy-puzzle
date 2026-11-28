import placeholderLevelText from 'levels/placeholder.txt?raw';
import { advanceGame, createGame, GAME_STATUS, getSnapshot } from 'src/rules/game';
import { DEATH_MESSAGE, MESSAGES } from 'src/strings/messages';

import { makeKeyboardInput } from './input';
import { startLoop } from './loop';
import { advanceGuyMotion, createGuyMotion, getGuyDrawPosition } from './motion';
import { createGearRows, createKeyCountLabels, drawPanel } from './panel';
import { drawSnapshot } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');
const levelLabel = document.querySelector<HTMLElement>('#level-label');
const collectiblesLabel = document.querySelector<HTMLElement>('#collectibles-label');
const inventoryList = document.querySelector<HTMLElement>('#inventory');
const hintLabel = document.querySelector<HTMLElement>('#hint');

if (
  canvas !== null &&
  message !== null &&
  levelLabel !== null &&
  collectiblesLabel !== null &&
  inventoryList !== null &&
  hintLabel !== null
) {
  const keyCountLabels = createKeyCountLabels(inventoryList);
  const gearRows = createGearRows(inventoryList);
  const input = makeKeyboardInput(window);
  let game = createGame(placeholderLevelText);
  let motion = createGuyMotion(getSnapshot(game).guy);
  /** Shown after a Death, over the restarted Level, until the Player Starts it. */
  let deathMessage = '';

  function restartLevel(): void {
    game = createGame(placeholderLevelText);
    motion = createGuyMotion(getSnapshot(game).guy);
  }

  startLoop({
    onTick: () => {
      if (input.takeRestart()) {
        restartLevel();
      }
      game = advanceGame(game, input.takeDirection());
      const { status, deathReason } = getSnapshot(game);
      if (status === GAME_STATUS.DEAD && deathReason !== undefined) {
        deathMessage = DEATH_MESSAGE[deathReason];
        restartLevel();
        return;
      }
      if (status !== GAME_STATUS.NOT_STARTED) {
        deathMessage = '';
      }
      motion = advanceGuyMotion(motion, getSnapshot(game).guy);
    },
    onFrame: (tickFraction) => {
      const snapshot = getSnapshot(game);
      drawSnapshot(canvas, snapshot, getGuyDrawPosition(motion, tickFraction));
      drawPanel({ levelLabel, collectiblesLabel, keyCountLabels, gearRows, hintLabel }, snapshot);
      message.textContent =
        snapshot.status === GAME_STATUS.COMPLETE ? MESSAGES.LEVEL_COMPLETE : deathMessage;
    },
  });
}
