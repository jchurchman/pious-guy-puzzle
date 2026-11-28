import { describe, expect, it } from 'vitest';

import { createGame, getSnapshot } from 'src/rules/game';
import { TILE } from 'src/rules/tiles';

const { WALL, FLOOR, EXIT } = TILE;

function levelText(...lines: string[]): string {
  return lines.join('\n');
}

describe('starting a game from Level text', () => {
  const text = levelText('code: TEST', '', '#####', '#.@E#', '#####');

  it('reports the Guy at his start', () => {
    expect(getSnapshot(createGame(text)).guy).toEqual({ x: 2, y: 1 });
  });

  it('reports the Tiles row by row, with floor under the Guy', () => {
    expect(getSnapshot(createGame(text)).tiles).toEqual([
      [WALL, WALL, WALL, WALL, WALL],
      [WALL, FLOOR, FLOOR, EXIT, WALL],
      [WALL, WALL, WALL, WALL, WALL],
    ]);
  });

  it('reads a Level file with a name and a trailing newline', () => {
    const file = levelText('code: TEST', 'name: First Steps', '', '###', '#@#', '###', '');

    expect(getSnapshot(createGame(file)).tiles).toHaveLength(3);
  });
});
