import placeholderLevelText from 'levels/placeholder.txt?raw';
import { advanceGame, createGame, GAME_STATUS, getSnapshot } from 'src/rules/game';
import { MESSAGES } from 'src/strings/messages';

import { makeDirectionInput } from './input';
import { startLoop } from './loop';
import { advanceGuyMotion, createGuyMotion, getGuyDrawPosition } from './motion';
import { createKeyCountLabels, drawPanel } from './panel';
import { drawSnapshot } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');
const levelLabel = document.querySelector<HTMLElement>('#level-label');
const collectiblesLabel = document.querySelector<HTMLElement>('#collectibles-label');
const inventoryList = document.querySelector<HTMLElement>('#inventory');

if (
  canvas !== null &&
  message !== null &&
  levelLabel !== null &&
  collectiblesLabel !== null &&
  inventoryList !== null
) {
  const keyCountLabels = createKeyCountLabels(inventoryList);
  const input = makeDirectionInput(window);
  let game = createGame(placeholderLevelText);
  let motion = createGuyMotion(getSnapshot(game).guy);

  startLoop({
    onTick: () => {
      game = advanceGame(game, input.takeDirection());
      motion = advanceGuyMotion(motion, getSnapshot(game).guy);
    },
    onFrame: (tickFraction) => {
      const snapshot = getSnapshot(game);
      drawSnapshot(canvas, snapshot, getGuyDrawPosition(motion, tickFraction));
      drawPanel({ levelLabel, collectiblesLabel, keyCountLabels }, snapshot);
      message.textContent = snapshot.status === GAME_STATUS.COMPLETE ? MESSAGES.LEVEL_COMPLETE : '';
    },
  });
}
