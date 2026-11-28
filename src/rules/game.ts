import { levelTextToLevel } from './level';
import type { Position } from './position';
import type { Tile } from './tiles';

export interface Game {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
}

/** A read-only view of a game, for the shell to draw and tests to assert on. */
export interface Snapshot {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guy: Position;
}

export function createGame(levelText: string): Game {
  const level = levelTextToLevel(levelText);
  return { tiles: level.tiles, guy: level.guyStart };
}

export function getSnapshot(game: Game): Snapshot {
  return { tiles: game.tiles, guy: game.guy };
}
