import placeholderLevelText from 'levels/placeholder.txt?raw';
import { advanceGame, createGame, GAME_STATUS, getSnapshot } from 'src/rules/game';
import { MESSAGES } from 'src/strings/messages';

import { makeDirectionInput } from './input';
import { startLoop } from './loop';
import { advanceGuyMotion, createGuyMotion, getGuyDrawPosition } from './motion';
import { drawSnapshot } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const message = document.querySelector<HTMLElement>('#message');

if (canvas !== null && message !== null) {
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
      message.textContent = snapshot.status === GAME_STATUS.COMPLETE ? MESSAGES.LEVEL_COMPLETE : '';
    },
  });
}
