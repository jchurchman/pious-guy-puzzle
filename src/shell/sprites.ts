import { TILE_SIZE_PX } from './constants';
import spriteSheetUrl from './sprites.png';
import type { Sprite } from './constants';

const spriteSheet = new Image();
spriteSheet.src = spriteSheetUrl;

/** Draws nothing until the sprite sheet has loaded. */
export function drawSprite(
  context: CanvasRenderingContext2D,
  sprite: Sprite,
  left: number,
  top: number
): void {
  context.drawImage(
    spriteSheet,
    sprite.column * TILE_SIZE_PX,
    sprite.row * TILE_SIZE_PX,
    TILE_SIZE_PX,
    TILE_SIZE_PX,
    left,
    top,
    TILE_SIZE_PX,
    TILE_SIZE_PX
  );
}

export function createSpriteElement(sprite: Sprite): HTMLElement {
  const element = document.createElement('span');
  element.style.display = 'inline-block';
  element.style.width = `${TILE_SIZE_PX}px`;
  element.style.height = `${TILE_SIZE_PX}px`;
  element.style.verticalAlign = 'middle';
  element.style.backgroundImage = `url("${spriteSheetUrl}")`;
  element.style.backgroundPosition = `${-sprite.column * TILE_SIZE_PX}px ${-sprite.row * TILE_SIZE_PX}px`;
  return element;
}
