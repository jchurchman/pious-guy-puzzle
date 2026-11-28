import { describe, expect, it } from 'vitest';

import placeholderLevelText from 'levels/placeholder.txt?raw';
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

  it('loads the placeholder Level the shell draws', () => {
    expect(getSnapshot(createGame(placeholderLevelText)).guy).toEqual({ x: 2, y: 2 });
  });
});

describe('rejecting a malformed Level file', () => {
  function startFrom(...lines: string[]): () => void {
    return () => createGame(levelText(...lines));
  }

  it('names an unknown Tile character and its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@?E#', '#####')).toThrow(
      'Line 4: unknown Tile character "?"',
    );
  });

  it('rejects a grid with no Guy start, naming its lines', () => {
    expect(startFrom('code: TEST', '', '#####', '#..E#', '#####')).toThrow(
      'Lines 3-5: the grid has no Guy start "@"',
    );
  });

  it('rejects a second Guy start, naming its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@.E#', '#.@.#', '#####')).toThrow(
      'Line 5: a second Guy start "@" (the first is on line 4)',
    );
  });

  it('rejects a grid row of a different length, naming its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@.E#', '####')).toThrow(
      'Line 5: the grid row is 4 Tiles wide, but line 3 is 5',
    );
  });

  it('rejects a header with no Level Code, naming its lines', () => {
    expect(startFrom('name: No Code', 'name: Still None', '', '###', '#@#', '###')).toThrow(
      'Lines 1-2: the header has no Level Code "code:"',
    );
  });

  it.each(['ABC', 'ABCDE', 'AB1D', ''])('rejects the Level Code "%s", naming its line', (code) => {
    expect(startFrom('name: Bad Code', `code: ${code}`, '', '###', '#@#', '###')).toThrow(
      `Line 2: the Level Code "${code}" is not four letters`,
    );
  });

  it('rejects an unknown header key, naming its line', () => {
    expect(startFrom('code: TEST', 'title: Oops', '', '###', '#@#', '###')).toThrow(
      'Line 2: unknown header key "title"',
    );
  });

  it('rejects a file with no blank line between the header and the grid', () => {
    expect(startFrom('code: TEST', '###', '#@#', '###')).toThrow(
      'Lines 1-4: no blank line separates the header from the grid',
    );
  });
});
