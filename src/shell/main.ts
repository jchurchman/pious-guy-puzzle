import placeholderLevelText from 'levels/placeholder.txt?raw';
import { createGame, getSnapshot } from 'src/rules/game';

import { drawSnapshot } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (canvas !== null) {
  drawSnapshot(canvas, getSnapshot(createGame(placeholderLevelText)));
}
