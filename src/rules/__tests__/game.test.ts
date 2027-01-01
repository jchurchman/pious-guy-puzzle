import { describe, expect, it } from 'vitest';

import {
  DEATH_REASON,
  DIRECTION,
  GAME_STATUS,
  GEAR,
  KEY_COLOR,
  TICKS_PER_MOVE,
  TICKS_PER_SECOND,
  TILE,
  TIMER_MODE,
  TOOL,
  VISIBILITY,
} from 'src/constants';
import { advanceGame, createGame, type Game, getSnapshot } from 'src/rules/game';
import type { Direction } from 'src/types/direction';
import type { Visibility } from 'src/types/vision';

const { EXIT, STONE_FLOOR, WALL } = TILE;

function levelText(...lines: string[]): string {
  return lines.join('\n');
}

describe('starting a game from Level text', () => {
  const text = levelText('code: TEST', '', '#####', '#.@E#', '#####');

  it('reports the Guy at his start', () => {
    expect(getSnapshot(createGame(text)).guy).toEqual({ x: 2, y: 1 });
  });

  it('reports the Tiles row by row, with Stone Floor under the Guy', () => {
    expect(getSnapshot(createGame(text)).tiles).toEqual([
      [WALL, WALL, WALL, WALL, WALL],
      [WALL, STONE_FLOOR, STONE_FLOOR, EXIT, WALL],
      [WALL, WALL, WALL, WALL, WALL],
    ]);
  });

  it('reads a Level file with a name and a trailing newline', () => {
    const file = levelText('code: TEST', 'name: First Steps', '', '###', '#@#', '###', '');

    expect(getSnapshot(createGame(file)).tiles).toHaveLength(3);
  });

  it('reports the Level name its file sets', () => {
    const file = levelText('code: TEST', 'name: First Steps', '', '###', '#@#', '###');

    expect(getSnapshot(createGame(file)).levelName).toBe('First Steps');
  });

  it('reports no Level name when its file sets none', () => {
    expect(getSnapshot(createGame(text)).levelName).toBeUndefined();
  });

  it('reports no Level name when its file leaves the name blank', () => {
    const file = levelText('code: TEST', 'name:   ', '', '###', '#@#', '###');

    expect(getSnapshot(createGame(file)).levelName).toBeUndefined();
  });
});

/** One held direction (or none) per Tick, in order. */
function advanceTicks(game: Game, inputs: readonly (Direction | null)[]): Game {
  return inputs.reduce((current, direction) => advanceGame(current, direction), game);
}

function holdFor(direction: Direction | null, ticks: number): (Direction | null)[] {
  return Array.from({ length: ticks }, () => direction);
}

const { DOWN, LEFT, RIGHT, UP } = DIRECTION;

describe('before the Level is Started', () => {
  const text = levelText('code: TEST', '', '#####', '#.@E#', '#####');

  it('reports the Level as not Started', () => {
    expect(getSnapshot(createGame(text)).status).toBe(GAME_STATUS.NOT_STARTED);
  });

  it('advances nothing on Ticks with no direction held', () => {
    const game = createGame(text);

    expect(getSnapshot(advanceTicks(game, holdFor(null, 10)))).toEqual(getSnapshot(game));
  });
});

describe('moving the Guy', () => {
  const openText = levelText(
    'code: TEST',
    '',
    '#######',
    '#.....#',
    '#..@..#',
    '#.....#',
    '#######'
  );

  it('Starts the Level on the first Tick with a direction held', () => {
    expect(getSnapshot(advanceGame(createGame(openText), RIGHT)).status).toBe(GAME_STATUS.PLAYING);
  });

  it.each([
    [UP, { x: 3, y: 1 }],
    [DOWN, { x: 3, y: 3 }],
    [LEFT, { x: 2, y: 2 }],
    [RIGHT, { x: 4, y: 2 }],
  ])('moves the Guy one Tile %s on that Tick', (direction, expected) => {
    expect(getSnapshot(advanceGame(createGame(openText), direction)).guy).toEqual(expected);
  });
});

describe('blocking a move', () => {
  it('keeps the Guy in place when a wall is in the way', () => {
    const text = levelText('code: TEST', '', '#####', '#.@##', '#####');

    expect(getSnapshot(advanceGame(createGame(text), RIGHT)).guy).toEqual({ x: 2, y: 1 });
  });

  it.each([UP, DOWN, LEFT, RIGHT])(
    'keeps the Guy in place at the Level edge going %s',
    (direction) => {
      const text = levelText('code: TEST', '', '@');

      expect(getSnapshot(advanceGame(createGame(text), direction)).guy).toEqual({ x: 0, y: 0 });
    }
  );

  it('Starts the Level even though the Guy did not move', () => {
    const text = levelText('code: TEST', '', '#####', '#.@##', '#####');

    expect(getSnapshot(advanceGame(createGame(text), RIGHT)).status).toBe(GAME_STATUS.PLAYING);
  });

  it('makes the Guy wait out TICKS_PER_MOVE before he can try again', () => {
    const text = levelText('code: TEST', '', '#####', '#.@##', '#####');
    const guyAfter = (inputs: readonly (Direction | null)[]) =>
      getSnapshot(advanceTicks(createGame(text), inputs)).guy;

    expect(guyAfter([RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE - 1)])).toEqual({ x: 2, y: 1 });
    expect(guyAfter([RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE)])).toEqual({ x: 1, y: 1 });
  });
});

describe('holding a direction', () => {
  const corridorText = levelText('code: TEST', '', '############', '#@.........#', '############');

  function guyXAfter(inputs: readonly (Direction | null)[]): number {
    return getSnapshot(advanceTicks(createGame(corridorText), inputs)).guy.x;
  }

  it('moves the Guy one Tile every TICKS_PER_MOVE Ticks', () => {
    expect(guyXAfter(holdFor(RIGHT, TICKS_PER_MOVE))).toBe(2);
    expect(guyXAfter(holdFor(RIGHT, TICKS_PER_MOVE + 1))).toBe(3);
    expect(guyXAfter(holdFor(RIGHT, 2 * TICKS_PER_MOVE + 1))).toBe(4);
  });

  it('waits out the rest of TICKS_PER_MOVE after a tap before the next move', () => {
    expect(guyXAfter([RIGHT, ...holdFor(null, TICKS_PER_MOVE - 2), RIGHT])).toBe(2);
    expect(guyXAfter([RIGHT, ...holdFor(null, TICKS_PER_MOVE - 1), RIGHT])).toBe(3);
  });
});

describe('reaching the Exit', () => {
  const text = levelText('code: TEST', '', '######', '#.@E.#', '######');

  it('completes the Level when the Guy steps onto the Exit', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.status).toBe(GAME_STATUS.COMPLETE);
    expect(snapshot.guy).toEqual({ x: 3, y: 1 });
  });

  it('advances nothing once the Level is complete', () => {
    const complete = advanceGame(createGame(text), RIGHT);

    expect(getSnapshot(advanceTicks(complete, holdFor(RIGHT, 10)))).toEqual(getSnapshot(complete));
  });

  it('leaves the Level playing while the Guy is short of the Exit', () => {
    expect(getSnapshot(advanceGame(createGame(text), LEFT)).status).toBe(GAME_STATUS.PLAYING);
  });
});

describe('rejecting a malformed Level file', () => {
  function startFrom(...lines: string[]): () => void {
    return () => createGame(levelText(...lines));
  }

  it('names an unknown Tile character and its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@?E#', '#####')).toThrow(
      'Line 4: unknown Tile character "?"'
    );
  });

  it('rejects a grid with no Guy start, naming its lines', () => {
    expect(startFrom('code: TEST', '', '#####', '#..E#', '#####')).toThrow(
      'Lines 3-5: the grid has no Guy start "@"'
    );
  });

  it('rejects a second Guy start, naming its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@.E#', '#.@.#', '#####')).toThrow(
      'Line 5: a second Guy start "@" (the first is on line 4)'
    );
  });

  it('rejects a grid row of a different length, naming its line', () => {
    expect(startFrom('code: TEST', '', '#####', '#@.E#', '####')).toThrow(
      'Line 5: the grid row is 4 Tiles wide, but line 3 is 5'
    );
  });

  it('rejects a header with no Level Code, naming its lines', () => {
    expect(startFrom('name: No Code', 'name: Still None', '', '###', '#@#', '###')).toThrow(
      'Lines 1-2: the header has no Level Code "code:"'
    );
  });

  it.each(['ABC', 'ABCDE', 'AB1D', ''])('rejects the Level Code "%s", naming its line', (code) => {
    expect(startFrom('name: Bad Code', `code: ${code}`, '', '###', '#@#', '###')).toThrow(
      `Line 2: the Level Code "${code}" is not four letters`
    );
  });

  it('rejects an unknown header key, naming its line', () => {
    expect(startFrom('code: TEST', 'title: Oops', '', '###', '#@#', '###')).toThrow(
      'Line 2: unknown header key "title"'
    );
  });

  it('rejects a Hint Tile whose message the header does not define, naming its line', () => {
    expect(startFrom('code: TEST', 'hint 1: Hello.', '', '#####', '#@12#', '#####')).toThrow(
      'Line 5: the Hint Tile "2" has no message "hint 2:"'
    );
  });

  it('rejects a Hint Tile whose message is blank, naming its line', () => {
    expect(startFrom('code: TEST', 'hint 1:  ', '', '####', '#@1#', '####')).toThrow(
      'Line 5: the Hint Tile "1" has no message "hint 1:"'
    );
  });

  it.each(['0', '-5', '1.5', 'ten', ''])(
    'rejects the Time Limit "%s", naming its line',
    (limit) => {
      expect(startFrom('code: TEST', `time limit: ${limit}`, '', '###', '#@#', '###')).toThrow(
        `Line 2: the Time Limit "${limit}" is not a whole number of seconds above zero`
      );
    }
  );

  it('rejects a file with no blank line between the header and the grid', () => {
    expect(startFrom('code: TEST', '###', '#@#', '###')).toThrow(
      'Lines 1-4: no blank line separates the header from the grid'
    );
  });
});

describe('what the Player can see', () => {
  /** A square Level of Stone Floor, `size` Tiles a side, with the Guy starting at `guy`. */
  function openLevelText(size: number, guy: { x: number; y: number }): string {
    const rows = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => (x === guy.x && y === guy.y ? '@' : '.')).join('')
    );
    return levelText('code: TEST', '', ...rows);
  }

  const VISIBILITY_BY_CHAR = { f: VISIBILITY.FOG, o: VISIBILITY.OUTSIDE, v: VISIBILITY.VIEWPORT };

  /** One string per row: v Viewport, f Fog, o outside the Level. */
  function visibilityPicture(...rows: string[]): Visibility[][] {
    return rows.map((row) =>
      [...row].map((char) => VISIBILITY_BY_CHAR[char as keyof typeof VISIBILITY_BY_CHAR])
    );
  }

  function getVisionAt(text: string): Visibility[][] {
    return getSnapshot(createGame(text)).vision.map((row) => [...row]);
  }

  it('reports a Viewport ringed by Fog when the Guy is far from the edges', () => {
    expect(getVisionAt(openLevelText(13, { x: 6, y: 6 }))).toEqual(
      visibilityPicture(
        'fffffffffff',
        'fffffffffff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'ffvvvvvvvff',
        'fffffffffff',
        'fffffffffff'
      )
    );
  });
  const CORNER_PICTURE = visibilityPicture(
    'ooooooooooo',
    'ooooooooooo',
    'ooooooooooo',
    'ooooooooooo',
    'ooooooooooo',
    'ooooovvvvff',
    'ooooovvvvff',
    'ooooovvvvff',
    'ooooovvvvff',
    'oooooffffff',
    'oooooffffff'
  );

  it('reports positions beyond a corner of the Level as outside', () => {
    expect(getVisionAt(openLevelText(13, { x: 0, y: 0 }))).toEqual(CORNER_PICTURE);
  });

  it('reports positions beyond an edge of the Level as outside', () => {
    expect(getVisionAt(openLevelText(13, { x: 12, y: 6 }))).toEqual(
      visibilityPicture(
        'ffffffooooo',
        'ffffffooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffvvvvooooo',
        'ffffffooooo',
        'ffffffooooo'
      )
    );
  });

  it('reports no Fog when the whole Level fits in the Viewport', () => {
    const inside = 'oooovvvoooo';
    const outside = 'ooooooooooo';

    expect(getVisionAt(openLevelText(3, { x: 1, y: 1 }))).toEqual(
      visibilityPicture(
        outside,
        outside,
        outside,
        outside,
        inside,
        inside,
        inside,
        outside,
        outside,
        outside,
        outside
      )
    );
  });

  it('keeps the area centered on the Guy after he moves', () => {
    const moved = advanceGame(createGame(openLevelText(13, { x: 1, y: 0 })), LEFT);

    expect(getSnapshot(moved).vision).toEqual(CORNER_PICTURE);
  });
});

describe('collecting Collectibles', () => {
  const text = levelText('code: TEST', '', '#######', '#.@**.#', '#######');

  it('reports every Collectible in the Level as still needed at the start', () => {
    expect(getSnapshot(createGame(text)).collectiblesRemaining).toBe(2);
  });

  it('collects a Collectible the Guy steps onto, leaving Stone Floor behind', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.guy).toEqual({ x: 3, y: 1 });
    expect(snapshot.tiles[1]?.[3]).toBe(STONE_FLOOR);
    expect(snapshot.collectiblesRemaining).toBe(1);
  });

  it('reports none needed once the Guy has collected them all', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).collectiblesRemaining).toBe(0);
  });
});

describe('passing through the Gate', () => {
  const text = levelText('code: TEST', '', '#######', '#*@=E.#', '#######');

  it('blocks the Guy while a Collectible remains', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
    expect(snapshot.tiles[1]?.[3]).toBe(TILE.GATE);
  });

  it('makes the Guy wait out TICKS_PER_MOVE after the Gate blocks him', () => {
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE - 1)]);

    expect(getSnapshot(game).guy).toEqual({ x: 2, y: 1 });
  });

  it('opens when the Guy enters it with no Collectibles remaining, leaving Stone Floor', () => {
    const inputs = [LEFT, ...holdFor(null, TICKS_PER_MOVE - 1), ...holdFor(RIGHT, TICKS_PER_MOVE)];
    const atGate = advanceTicks(createGame(text), [...inputs, RIGHT]);

    expect(getSnapshot(atGate).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(atGate).tiles[1]?.[3]).toBe(STONE_FLOOR);
  });

  it('lets the Guy on to the Exit through an opened Gate', () => {
    const text = levelText('code: TEST', '', '#####', '#@=E#', '#####');
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
  });
});

describe('picking up Keys', () => {
  const text = levelText('code: TEST', '', '#######', '#.@rr.#', '#######');

  it('starts the Guy with no Keys of any color', () => {
    expect(getSnapshot(createGame(text)).inventory.keys).toEqual({
      [KEY_COLOR.BLUE]: 0,
      [KEY_COLOR.GREEN]: 0,
      [KEY_COLOR.RED]: 0,
      [KEY_COLOR.YELLOW]: 0,
    });
  });

  it('picks up a Key the Guy steps onto, leaving Stone Floor behind', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.tiles[1]?.[3]).toBe(STONE_FLOOR);
    expect(snapshot.inventory.keys[KEY_COLOR.RED]).toBe(1);
  });

  it('carries more than one Key of the same color', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).inventory.keys[KEY_COLOR.RED]).toBe(2);
  });
});

describe('opening Doors', () => {
  it('blocks the Guy at a Door when he carries no Key', () => {
    const text = levelText('code: TEST', '', '#####', '#@RE#', '#####');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.guy).toEqual({ x: 1, y: 1 });
    expect(snapshot.tiles[1]?.[2]).toBe(TILE.DOOR_RED);
  });

  it('blocks the Guy at a Door when he carries only a Key of another color', () => {
    const text = levelText('code: TEST', '', '######', '#@bRE#', '######');
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).guy).toEqual({ x: 2, y: 1 });
    expect(getSnapshot(game).inventory.keys[KEY_COLOR.BLUE]).toBe(1);
  });

  it('makes the Guy wait out TICKS_PER_MOVE after a Door blocks him', () => {
    const text = levelText('code: TEST', '', '#####', '#.@R#', '#####');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE - 1)]);

    expect(getSnapshot(game).guy).toEqual({ x: 2, y: 1 });
  });

  it('opens a Door with a Key of its color, spending the Key and leaving Stone Floor', () => {
    const text = levelText('code: TEST', '', '######', '#@yYE#', '######');
    const snapshot = getSnapshot(
      advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1))
    );

    expect(snapshot.guy).toEqual({ x: 3, y: 1 });
    expect(snapshot.tiles[1]?.[3]).toBe(STONE_FLOOR);
    expect(snapshot.inventory.keys[KEY_COLOR.YELLOW]).toBe(0);
  });

  it("spends only one of several Keys of the Door's color", () => {
    const text = levelText('code: TEST', '', '#######', '#@ggGE#', '#######');
    const game = advanceTicks(createGame(text), holdFor(RIGHT, 2 * TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).guy).toEqual({ x: 4, y: 1 });
    expect(getSnapshot(game).inventory.keys[KEY_COLOR.GREEN]).toBe(1);
  });

  it.each([
    [KEY_COLOR.RED, 'r', 'R'],
    [KEY_COLOR.BLUE, 'b', 'B'],
    [KEY_COLOR.YELLOW, 'y', 'Y'],
    [KEY_COLOR.GREEN, 'g', 'G'],
  ])('opens a %s Door (%s then %s) with a Key of its color', (color, keyChar, doorChar) => {
    const text = levelText('code: TEST', '', '#####', `#@${keyChar}${doorChar}#`, '#####');
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(game).inventory.keys[color]).toBe(0);
  });
});

describe('drowning in Water', () => {
  const text = levelText('code: TEST', '', '#####', '#@~E#', '#####');

  it('is a Death with the reason drowned when the Guy enters Water without Water Gear', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.status).toBe(GAME_STATUS.DEAD);
    expect(snapshot.deathReason).toBe(DEATH_REASON.DROWNED);
    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
  });

  it('reports no Death reason while the Guy is alive', () => {
    expect(getSnapshot(createGame(text)).deathReason).toBeUndefined();
    expect(getSnapshot(advanceGame(createGame(text), LEFT)).deathReason).toBeUndefined();
  });

  it('advances nothing after a Death', () => {
    const dead = advanceGame(createGame(text), RIGHT);

    expect(getSnapshot(advanceTicks(dead, holdFor(RIGHT, 10)))).toEqual(getSnapshot(dead));
  });

  it('restarts from the beginning, frozen until the next move, when the Level is started again', () => {
    const playedThenDead = advanceGame(createGame(text), RIGHT);
    const restarted = createGame(text);

    expect(getSnapshot(playedThenDead).status).toBe(GAME_STATUS.DEAD);
    expect(getSnapshot(restarted).status).toBe(GAME_STATUS.NOT_STARTED);
    expect(getSnapshot(restarted).guy).toEqual({ x: 1, y: 1 });
  });
});

describe('Water Gear', () => {
  const text = levelText('code: TEST', '', '#######', '#@^~~E#', '#######');

  it('starts the Guy without Water Gear', () => {
    expect(getSnapshot(createGame(text)).inventory.gear[GEAR.WATER]).toBe(false);
  });

  it('picks up Water Gear the Guy steps onto, leaving Stone Floor behind', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.tiles[1]?.[2]).toBe(STONE_FLOOR);
    expect(snapshot.inventory.gear[GEAR.WATER]).toBe(true);
  });

  it('lets the Guy walk through Water, which stays Water, for the rest of the Level', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, 2 * TICKS_PER_MOVE + 1));
    const snapshot = getSnapshot(game);

    expect(snapshot.guy).toEqual({ x: 4, y: 1 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
    expect(snapshot.tiles[1]?.[3]).toBe(TILE.WATER);
    expect(snapshot.tiles[1]?.[4]).toBe(TILE.WATER);
    expect(snapshot.inventory.gear[GEAR.WATER]).toBe(true);
  });

  it('carries the Guy across Water to the Exit', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, 3 * TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
  });
});

describe('reading Hint Tiles', () => {
  const text = levelText(
    'code: TEST',
    'hint 1: Walk on.',
    'hint 2: Nearly there.',
    '',
    '#######',
    '#@1.2E#',
    '#######'
  );

  it('reports no Hint while the Guy is not on a Hint Tile', () => {
    expect(getSnapshot(createGame(text)).hint).toBeUndefined();
  });

  it("reports a Hint Tile's message while the Guy stands on it", () => {
    const game = advanceTicks(createGame(text), [RIGHT]);

    expect(getSnapshot(game).hint).toBe('Walk on.');
  });

  it('keeps reporting the message for as long as the Guy stays on the Hint Tile', () => {
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 10)]);

    expect(getSnapshot(game).hint).toBe('Walk on.');
  });

  it('reports no Hint once the Guy steps off the Hint Tile', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).hint).toBeUndefined();
  });

  it('reports each Hint Tile with its own message', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, 2 * TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).hint).toBe('Nearly there.');
  });

  it('treats a Hint Tile as walkable Stone Floor that stays a Hint Tile', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));
    const snapshot = getSnapshot(game);

    expect(snapshot.guy).toEqual({ x: 3, y: 1 });
    expect(snapshot.tiles[1]?.[2]).toBe(TILE.HINT);
  });

  it('shows the same message on every Hint Tile that refers to it', () => {
    const file = levelText('code: TEST', 'hint 3: Again.', '', '#####', '#3@3#', '#####');
    const left = advanceTicks(createGame(file), [LEFT]);
    const right = advanceTicks(createGame(file), [RIGHT]);

    expect(getSnapshot(left).hint).toBe('Again.');
    expect(getSnapshot(right).hint).toBe('Again.');
  });
});

describe('elapsed time', () => {
  const text = levelText('code: TEST', '', '#######', '#.@..E#', '#######');

  it('stays at zero Ticks until the Level is Started', () => {
    const game = advanceTicks(createGame(text), holdFor(null, 10));

    expect(getSnapshot(game).elapsedTicks).toBe(0);
  });

  it('counts every Tick from the one that Started the Level, held direction or not', () => {
    const game = advanceTicks(createGame(text), [LEFT, ...holdFor(null, 6)]);

    expect(getSnapshot(game).elapsedTicks).toBe(7);
  });

  it('stops counting once the Level is complete', () => {
    const game = advanceTicks(createGame(text), holdFor(RIGHT, 30));

    expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
    expect(getSnapshot(game).elapsedTicks).toBe(2 * TICKS_PER_MOVE + 1);
  });
});

describe('Countdown time', () => {
  const text = levelText('code: TEST', 'time limit: 2', '', '#######', '#.@..E#', '#######');

  it('reports the whole Time Limit as remaining until the Level is Started', () => {
    const game = advanceTicks(createGame(text, TIMER_MODE.COUNTDOWN), holdFor(null, 10));

    expect(getSnapshot(game).remainingTicks).toBe(2 * TICKS_PER_SECOND);
  });

  it('counts down every Tick from the one that Started the Level', () => {
    const game = advanceTicks(createGame(text, TIMER_MODE.COUNTDOWN), [LEFT, ...holdFor(null, 6)]);

    expect(getSnapshot(game).remainingTicks).toBe(2 * TICKS_PER_SECOND - 7);
  });

  it('allows 999 seconds when the Level file sets no Time Limit', () => {
    const file = levelText('code: TEST', '', '####', '#@E#', '####');

    expect(getSnapshot(createGame(file, TIMER_MODE.COUNTDOWN)).remainingTicks).toBe(
      999 * TICKS_PER_SECOND
    );
  });

  it('reports no time remaining in Casual mode', () => {
    expect(getSnapshot(createGame(text, TIMER_MODE.CASUAL)).remainingTicks).toBeUndefined();
  });
});

describe('running out of time', () => {
  const text = levelText('code: TEST', 'time limit: 1', '', '#######', '#.@...#', '#######');
  const limitTicks = TICKS_PER_SECOND;

  it('is a Death with the reason out of time on the Tick the time remaining reaches zero', () => {
    const almost = advanceTicks(createGame(text, TIMER_MODE.COUNTDOWN), [
      LEFT,
      ...holdFor(null, limitTicks - 2),
    ]);
    const outOfTime = advanceGame(almost, null);

    expect(getSnapshot(almost).status).toBe(GAME_STATUS.PLAYING);
    expect(getSnapshot(outOfTime).status).toBe(GAME_STATUS.DEAD);
    expect(getSnapshot(outOfTime).deathReason).toBe(DEATH_REASON.OUT_OF_TIME);
    expect(getSnapshot(outOfTime).remainingTicks).toBe(0);
  });

  it('never happens in Casual mode', () => {
    const game = advanceTicks(createGame(text, TIMER_MODE.CASUAL), [
      LEFT,
      ...holdFor(null, limitTicks * 2),
    ]);

    expect(getSnapshot(game).status).toBe(GAME_STATUS.PLAYING);
  });

  it('counts reaching the Exit on the last Tick as completing the Level', () => {
    const file = levelText('code: TEST', 'time limit: 1', '', '#####', '#@.E#', '#####');
    const game = advanceTicks(createGame(file, TIMER_MODE.COUNTDOWN), [
      DOWN,
      ...holdFor(null, limitTicks - TICKS_PER_MOVE - 2),
      ...holdFor(RIGHT, TICKS_PER_MOVE + 1),
    ]);

    expect(getSnapshot(game).remainingTicks).toBe(0);
    expect(getSnapshot(game).status).toBe(GAME_STATUS.COMPLETE);
  });
});

describe('Dirt Blocks', () => {
  it('reports each Dirt Block in the Level file, on Stone Floor', () => {
    const text = levelText('code: TEST', '', '######', '#@%.%#', '######');
    const snapshot = getSnapshot(createGame(text));

    expect(snapshot.dirtBlocks).toEqual([
      { x: 2, y: 1 },
      { x: 4, y: 1 },
    ]);
    expect(snapshot.tiles[1]?.[2]).toBe(STONE_FLOOR);
  });

  it('pushes a Dirt Block one Tile when the Guy moves into it, and moves him into its Tile', () => {
    const text = levelText('code: TEST', '', '######', '#@%..#', '######');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([{ x: 3, y: 1 }]);
    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
  });

  it.each([
    ['a wall', '#@%##'],
    ['another Dirt Block', '#@%%.'],
    ['a Door', '#@%R.'],
    ['the Gate', '#@%=*'],
    ['the Exit', '#@%E.'],
    ['Dirt Floor', '#@%:.'],
    ['Gravel', '#@%,.'],
    ["the Level's edge", '#.@%'],
  ])('is stopped by %s, leaving the Guy and the block in place', (_, row) => {
    const text = levelText('code: TEST', '', row);
    const before = getSnapshot(createGame(text));
    const after = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(after.guy).toEqual(before.guy);
    expect(after.dirtBlocks).toEqual(before.dirtBlocks);
  });

  it('is stopped by a Door even when the Guy carries its Key', () => {
    const text = levelText('code: TEST', '', '#r@%R.');
    const game = advanceTicks(createGame(text), holdFor(LEFT, 1));
    const pushed = advanceTicks(game, [
      ...holdFor(null, TICKS_PER_MOVE - 1),
      ...holdFor(RIGHT, TICKS_PER_MOVE + 1),
    ]);

    expect(getSnapshot(pushed).dirtBlocks).toEqual([{ x: 3, y: 0 }]);
  });

  it('is stopped by the Gate even with every Collectible collected', () => {
    const text = levelText('code: TEST', '', '#*@%=.');
    const game = advanceTicks(createGame(text), [
      ...holdFor(LEFT, TICKS_PER_MOVE),
      ...holdFor(RIGHT, TICKS_PER_MOVE * 2 + 1),
    ]);

    expect(getSnapshot(game).collectiblesRemaining).toBe(0);
    expect(getSnapshot(game).dirtBlocks).toEqual([{ x: 3, y: 0 }]);
  });

  it('spends a stopped push: the Guy waits out TICKS_PER_MOVE before he can try again', () => {
    const text = levelText('code: TEST', '', '#.@%#');
    const guyAfter = (inputs: readonly (Direction | null)[]) =>
      getSnapshot(advanceTicks(createGame(text), inputs)).guy;

    expect(guyAfter([RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE - 1)])).toEqual({ x: 2, y: 0 });
    expect(guyAfter([RIGHT, ...holdFor(LEFT, TICKS_PER_MOVE)])).toEqual({ x: 1, y: 0 });
  });

  it.each([
    ['a Collectible', '*'],
    ['a Key', 'r'],
    ['Water Gear', '^'],
    ['a Hint Tile', '1'],
  ])('may be pushed onto %s, which reads as Stone Floor while the block is on it', (_, char) => {
    const text = levelText('code: TEST', 'hint 1: Under.', '', `@%${char}.`);
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([{ x: 2, y: 0 }]);
    expect(snapshot.tiles[0]?.[2]).toBe(STONE_FLOOR);
  });

  describe('pushed off an object', () => {
    const twoPushes = holdFor(RIGHT, TICKS_PER_MOVE + 1);

    it('gives the object back unchanged, for the Guy to enter as usual', () => {
      const text = levelText('code: TEST', '', '@%r..');
      const snapshot = getSnapshot(advanceTicks(createGame(text), twoPushes));

      expect(snapshot.dirtBlocks).toEqual([{ x: 3, y: 0 }]);
      expect(snapshot.guy).toEqual({ x: 2, y: 0 });
      expect(snapshot.inventory.keys[KEY_COLOR.RED]).toBe(1);
    });

    it('keeps a hidden Collectible needed until the Guy collects it', () => {
      const text = levelText('code: TEST', '', '@%*..');
      const covered = advanceTicks(createGame(text), [RIGHT]);
      const collected = advanceTicks(createGame(text), twoPushes);

      expect(getSnapshot(covered).collectiblesRemaining).toBe(1);
      expect(getSnapshot(collected).collectiblesRemaining).toBe(0);
    });

    it("shows a Hint Tile's message again once the block is off it", () => {
      const text = levelText('code: TEST', 'hint 1: Under.', '', '@%1..');
      const snapshot = getSnapshot(advanceTicks(createGame(text), twoPushes));

      expect(snapshot.tiles[0]?.[2]).toBe(TILE.HINT);
      expect(snapshot.hint).toBe('Under.');
    });

    it('shows no Hint while a block covers the Hint Tile, and the Hint once it is uncovered', () => {
      const text = levelText('code: TEST', 'hint 1: Under.', '', '@%1..');
      const covered = getSnapshot(advanceGame(createGame(text), RIGHT));
      const uncovered = getSnapshot(advanceTicks(createGame(text), twoPushes));

      expect(covered.dirtBlocks).toEqual([{ x: 2, y: 0 }]);
      expect(covered.tiles[0]?.[2]).toBe(STONE_FLOOR);
      expect(covered.hint).toBeUndefined();
      expect(uncovered.dirtBlocks).toEqual([{ x: 3, y: 0 }]);
      expect(uncovered.guy).toEqual({ x: 2, y: 0 });
      expect(uncovered.hint).toBe('Under.');
    });
  });
});

describe('Dirt Floor', () => {
  it('turns to Stone Floor on the Tick the Guy enters it', () => {
    const text = levelText('code: TEST', '', '@:.');
    const before = getSnapshot(createGame(text));
    const after = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(before.tiles[0]?.[1]).toBe(TILE.DIRT_FLOOR);
    expect(after.guy).toEqual({ x: 1, y: 0 });
    expect(after.tiles[0]?.[1]).toBe(STONE_FLOOR);
  });
});

describe('Gravel', () => {
  it('lets the Guy walk on it and never changes', () => {
    const text = levelText('code: TEST', '', '@,.');
    const snapshot = getSnapshot(
      advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1))
    );

    expect(snapshot.guy).toEqual({ x: 2, y: 0 });
    expect(snapshot.tiles[0]?.[1]).toBe(TILE.GRAVEL);
  });
});

describe('filling Water with a Dirt Block', () => {
  it('sinks the block and leaves Dirt Floor, and moves the Guy into the Tile it left', () => {
    const text = levelText('code: TEST', '', '@%~.');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([]);
    expect(snapshot.tiles[0]?.[2]).toBe(TILE.DIRT_FLOOR);
    expect(snapshot.guy).toEqual({ x: 1, y: 0 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
  });

  it('leaves the other Dirt Blocks where they are', () => {
    const text = levelText('code: TEST', '', '%.@%~', '.....');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([{ x: 0, y: 0 }]);
  });

  it('lets the Guy walk on over the filled Water without Water Gear', () => {
    const text = levelText('code: TEST', '', '@%~.');
    const snapshot = getSnapshot(
      advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1))
    );

    expect(snapshot.guy).toEqual({ x: 2, y: 0 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
    expect(snapshot.tiles[0]?.[2]).toBe(STONE_FLOOR);
  });
});

describe('Fractured Walls', () => {
  it('block the Guy like a wall', () => {
    const text = levelText('code: TEST', '', '@X.');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.guy).toEqual({ x: 0, y: 0 });
    expect(snapshot.tiles[0]?.[1]).toBe(TILE.FRACTURED_WALL);
  });

  it('stop a pushed Dirt Block', () => {
    const text = levelText('code: TEST', '', '@%X.');
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.guy).toEqual({ x: 0, y: 0 });
    expect(snapshot.dirtBlocks).toEqual([{ x: 1, y: 0 }]);
  });
});

describe('picking up Sledgehammers', () => {
  const text = levelText('code: TEST', '', '@!!.');

  it('starts the Guy with no Sledgehammers', () => {
    expect(getSnapshot(createGame(text)).inventory.tools[TOOL.SLEDGEHAMMER]).toBe(0);
  });

  it('counts each Sledgehammer the Guy steps onto, leaving Stone Floor behind', () => {
    const one = getSnapshot(advanceGame(createGame(text), RIGHT));
    const two = getSnapshot(advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1)));

    expect(one.tiles[0]?.[1]).toBe(STONE_FLOOR);
    expect(one.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(1);
    expect(two.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(2);
  });

  it('may have a Dirt Block pushed onto it, hiding it', () => {
    const pushText = levelText('code: TEST', '', '@%!.');
    const snapshot = getSnapshot(advanceGame(createGame(pushText), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([{ x: 2, y: 0 }]);
    expect(snapshot.tiles[0]?.[2]).toBe(STONE_FLOOR);
  });
});

describe('selecting a Tool with the Use key', () => {
  const carrying = advanceGame(createGame(levelText('code: TEST', '', '@!.')), RIGHT);

  it('starts with no Tool selected', () => {
    expect(getSnapshot(carrying).selectedTool).toBeUndefined();
  });

  it('selects a carried Tool, spending nothing', () => {
    const snapshot = getSnapshot(advanceGame(carrying, null, true));

    expect(snapshot.selectedTool).toBe(TOOL.SLEDGEHAMMER);
    expect(snapshot.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(1);
  });

  it('goes back to none after the last kind carried', () => {
    const twice = advanceGame(advanceGame(carrying, null, true), null, true);

    expect(getSnapshot(twice).selectedTool).toBeUndefined();
  });

  it('selects nothing when the Guy carries no Tool', () => {
    const walked = advanceGame(createGame(levelText('code: TEST', '', '@..')), RIGHT);

    expect(getSnapshot(advanceGame(walked, null, true)).selectedTool).toBeUndefined();
  });

  it('does not start the move cooldown, or reset a running one', () => {
    const walkText = levelText('code: TEST', '', '@...');
    const walked = advanceGame(createGame(walkText), RIGHT);
    const selected = advanceGame(advanceGame(walked, null, true), null, true);
    const ready = advanceTicks(selected, holdFor(null, TICKS_PER_MOVE - 3));

    expect(getSnapshot(advanceGame(ready, RIGHT)).guy).toEqual({ x: 2, y: 0 });
  });

  it('does nothing before the Level is Started, and does not Start it', () => {
    const game = createGame(levelText('code: TEST', '', '@X'));

    expect(getSnapshot(advanceGame(game, null, true)).status).toBe(GAME_STATUS.NOT_STARTED);
    expect(getSnapshot(advanceGame(game, null, true))).toEqual(getSnapshot(game));
  });
});

describe('aiming the Sledgehammer', () => {
  const text = levelText('code: TEST', '', '.X..', '@!X.', '.X..');
  const carrying = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, TICKS_PER_MOVE)]);
  const selected = advanceGame(carrying, null, true);

  it('turns only the Fractured Wall aimed at into Gravel, spending one', () => {
    const snapshot = getSnapshot(advanceGame(selected, UP));

    expect(snapshot.tiles[0]?.[1]).toBe(TILE.GRAVEL);
    expect(snapshot.tiles[1]?.[2]).toBe(TILE.FRACTURED_WALL);
    expect(snapshot.tiles[2]?.[1]).toBe(TILE.FRACTURED_WALL);
    expect(snapshot.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(0);
  });

  it('leaves no Tool selected', () => {
    expect(getSnapshot(advanceGame(selected, UP)).selectedTool).toBeUndefined();
  });

  it('spends only one when the Guy carries more', () => {
    const twoText = levelText('code: TEST', '', '@!!X');
    const two = advanceTicks(createGame(twoText), holdFor(RIGHT, TICKS_PER_MOVE + 1));
    const ready = advanceTicks(two, holdFor(null, TICKS_PER_MOVE));
    const snapshot = getSnapshot(advanceGame(advanceGame(ready, null, true), RIGHT));

    expect(snapshot.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(1);
    expect(snapshot.tiles[0]?.[3]).toBe(TILE.GRAVEL);
  });

  it('can be selected and aimed on the same Tick', () => {
    const snapshot = getSnapshot(advanceGame(carrying, UP, true));

    expect(snapshot.tiles[0]?.[1]).toBe(TILE.GRAVEL);
    expect(snapshot.guy).toEqual({ x: 1, y: 1 });
  });

  it('spends nothing and stays selected when aimed at something it cannot affect', () => {
    const snapshot = getSnapshot(advanceGame(selected, LEFT));

    expect(snapshot.selectedTool).toBe(TOOL.SLEDGEHAMMER);
    expect(snapshot.inventory.tools[TOOL.SLEDGEHAMMER]).toBe(1);
    expect(snapshot.guy).toEqual({ x: 1, y: 1 });
  });

  it('reports the way it was aimed, even at nothing', () => {
    expect(getSnapshot(advanceGame(selected, LEFT)).aim).toBe(LEFT);
    expect(getSnapshot(advanceGame(selected, UP)).aim).toBe(UP);
  });

  it('lets the direction move the Guy again once the Tool is put away', () => {
    const missed = advanceGame(selected, LEFT);
    const snapshot = getSnapshot(advanceGame(missed, LEFT, true));

    expect(snapshot.guy).toEqual({ x: 0, y: 1 });
    expect(snapshot.aim).toBeUndefined();
  });

  it('keeps the Guy put while the direction that used it stays held', () => {
    const held = advanceTicks(selected, holdFor(UP, 3 * TICKS_PER_MOVE));

    expect(getSnapshot(held).guy).toEqual({ x: 1, y: 1 });
    expect(getSnapshot(held).aim).toBe(UP);
  });

  it('moves him that way once the direction is released and pressed again', () => {
    const released = advanceTicks(selected, [UP, null]);
    const snapshot = getSnapshot(advanceGame(released, UP));

    expect(snapshot.guy).toEqual({ x: 1, y: 0 });
    expect(snapshot.aim).toBeUndefined();
  });

  it('moves him when a different direction is pressed, and then back the first way', () => {
    const left = advanceTicks(selected, [UP, ...holdFor(LEFT, TICKS_PER_MOVE)]);
    const back = advanceTicks(left, holdFor(RIGHT, TICKS_PER_MOVE));

    expect(getSnapshot(left).guy).toEqual({ x: 0, y: 1 });
    expect(getSnapshot(back).guy).toEqual({ x: 1, y: 1 });
    expect(getSnapshot(advanceGame(back, UP)).guy).toEqual({ x: 1, y: 0 });
  });

  it('works while the move cooldown runs, without resetting it', () => {
    const walkText = levelText('code: TEST', '', '.X..', '@!..');
    const walked = advanceGame(createGame(walkText), RIGHT);
    const used = advanceGame(walked, UP, true);
    const ready = advanceTicks(used, holdFor(null, TICKS_PER_MOVE - 2));

    expect(getSnapshot(used).tiles[0]?.[1]).toBe(TILE.GRAVEL);
    expect(getSnapshot(advanceGame(ready, RIGHT)).guy).toEqual({ x: 2, y: 1 });
  });

  it('uses up the last Sledgehammer: there is nothing left to select', () => {
    const used = advanceTicks(selected, [UP, null]);

    expect(getSnapshot(advanceGame(used, null, true)).selectedTool).toBeUndefined();
  });

  it('does not stop a slide on Ice', () => {
    const iceText = levelText('code: TEST', '', '..X..', '@!--.');
    const sliding = advanceTicks(createGame(iceText), [
      RIGHT,
      ...holdFor(null, TICKS_PER_MOVE - 1),
      RIGHT,
    ]);
    const snapshot = getSnapshot(advanceTicks(advanceGame(sliding, UP, true), [null, null]));

    expect(snapshot.tiles[0]?.[2]).toBe(TILE.GRAVEL);
    expect(snapshot.guy).toEqual({ x: 3, y: 1 });
  });
});

describe('sliding on Ice', () => {
  const text = levelText('code: TEST', '', '########', '#@---..#', '########');

  /** The Guy after entering the Ice and then running this many more Ticks with this input. */
  function guyAfterEntering(ticks: number, direction: Direction | null = null) {
    const entered = advanceGame(createGame(text), RIGHT);
    return getSnapshot(advanceTicks(entered, holdFor(direction, ticks))).guy;
  }

  it('reports the Ice in the Level file', () => {
    expect(getSnapshot(createGame(text)).tiles[1]?.[2]).toBe(TILE.ICE);
  });

  it('slides the Guy on, one Tile every 2 Ticks, with no direction held', () => {
    expect(guyAfterEntering(1)).toEqual({ x: 2, y: 1 });
    expect(guyAfterEntering(2)).toEqual({ x: 3, y: 1 });
    expect(guyAfterEntering(4)).toEqual({ x: 4, y: 1 });
  });

  it('ends the slide on the first ordinary Tile', () => {
    expect(guyAfterEntering(6)).toEqual({ x: 5, y: 1 });
    expect(guyAfterEntering(20)).toEqual({ x: 5, y: 1 });
  });

  it('ignores a held direction until the slide ends', () => {
    expect(guyAfterEntering(2, LEFT)).toEqual({ x: 3, y: 1 });
    expect(guyAfterEntering(6, LEFT)).toEqual({ x: 5, y: 1 });
  });

  it('lets the Guy walk again 2 Ticks after the slide ends', () => {
    expect(guyAfterEntering(7, LEFT)).toEqual({ x: 5, y: 1 });
    expect(guyAfterEntering(8, LEFT)).toEqual({ x: 4, y: 1 });
  });

  it('reports the way the Guy is sliding, only while he slides', () => {
    const entered = advanceGame(createGame(text), RIGHT);

    expect(getSnapshot(entered).slide).toBe(RIGHT);
    expect(getSnapshot(advanceTicks(entered, holdFor(null, 6))).slide).toBeUndefined();
  });
});

describe('bouncing on Ice', () => {
  /** A game one move into the Level, then run this many Ticks with no input. */
  function afterMovingRight(row: string, ticks: number) {
    const wall = '#'.repeat(row.length);
    const game = advanceGame(createGame(levelText('code: TEST', '', wall, row, wall)), RIGHT);
    return getSnapshot(advanceTicks(game, holdFor(null, ticks)));
  }

  it.each([
    ['a Wall', '#@--#.#'],
    ['a Fractured Wall', '#@--X.#'],
    ['a locked Door', '#@--R.#'],
    ['the closed Gate', '#@--=*#'],
    ["the Level's edge", '#@--'],
    ['a stopped Dirt Block', '#@--%#'],
  ])('sends the Guy back the way he came off %s, at the same pace', (_, row) => {
    expect(afterMovingRight(row, 2).guy).toEqual({ x: 3, y: 1 });
    expect(afterMovingRight(row, 4).guy).toEqual({ x: 2, y: 1 });
    expect(afterMovingRight(row, 4).slide).toBe(LEFT);
    expect(afterMovingRight(row, 6).guy).toEqual({ x: 1, y: 1 });
    expect(afterMovingRight(row, 6).slide).toBeUndefined();
  });

  it('opens a Door the Guy carries the Key to, ending the slide there', () => {
    const text = levelText('code: TEST', '', '#######', '#r@--R#', '#######');
    const atKey = advanceGame(createGame(text), LEFT);
    const onIce = advanceTicks(atKey, holdFor(RIGHT, 2 * TICKS_PER_MOVE));

    const snapshot = getSnapshot(advanceTicks(onIce, holdFor(null, 4)));

    expect(snapshot.guy).toEqual({ x: 5, y: 1 });
    expect(snapshot.inventory.keys.red).toBe(0);
  });

  it('pushes a Dirt Block the sliding Guy reaches', () => {
    const snapshot = afterMovingRight('#@--%.#', 4);

    expect(snapshot.guy).toEqual({ x: 4, y: 1 });
    expect(snapshot.dirtBlocks).toEqual([{ x: 5, y: 1 }]);
    expect(snapshot.slide).toBeUndefined();
  });

  it("can't push a Dirt Block onto Ice", () => {
    const snapshot = afterMovingRight('#@%-.#', 0);

    expect(snapshot.guy).toEqual({ x: 1, y: 1 });
    expect(snapshot.dirtBlocks).toEqual([{ x: 2, y: 1 }]);
  });

  it('drowns a Guy who slides into Water', () => {
    expect(afterMovingRight('#@-~#', 2).deathReason).toBe(DEATH_REASON.DROWNED);
  });

  it('collects what lies on the Tile the slide ends on', () => {
    expect(afterMovingRight('#@-*#', 2).collectiblesRemaining).toBe(0);
  });
});

describe('Ice Gear', () => {
  const text = levelText('code: TEST', '', '########', '#@$--#.#', '########');

  function atGear(): Game {
    return advanceGame(createGame(text), RIGHT);
  }

  it('is picked up, leaving Stone Floor', () => {
    const snapshot = getSnapshot(atGear());

    expect(snapshot.inventory.gear[GEAR.ICE]).toBe(true);
    expect(snapshot.tiles[1]?.[2]).toBe(STONE_FLOOR);
  });

  it('lets the Guy walk on Ice at his usual pace, stopping when he likes', () => {
    const onIce = advanceTicks(atGear(), holdFor(RIGHT, TICKS_PER_MOVE));

    expect(getSnapshot(onIce).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(onIce).slide).toBeUndefined();
    expect(getSnapshot(advanceTicks(onIce, holdFor(null, 20))).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(advanceTicks(onIce, holdFor(RIGHT, 3))).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(advanceTicks(onIce, holdFor(RIGHT, 4))).guy).toEqual({ x: 4, y: 1 });
  });
});

/** Each Ice Corner's Level-file character and the two directions its open sides face. */
const ICE_CORNERS = [
  { char: '[', corner: TILE.ICE_CORNER_TOP_LEFT, open: [DOWN, RIGHT] },
  { char: ']', corner: TILE.ICE_CORNER_TOP_RIGHT, open: [DOWN, LEFT] },
  { char: '{', corner: TILE.ICE_CORNER_BOTTOM_LEFT, open: [UP, RIGHT] },
  { char: '}', corner: TILE.ICE_CORNER_BOTTOM_RIGHT, open: [UP, LEFT] },
];

const OFFSET = {
  [DOWN]: { x: 0, y: 1 },
  [LEFT]: { x: -1, y: 0 },
  [RIGHT]: { x: 1, y: 0 },
  [UP]: { x: 0, y: -1 },
};

const BACK = { [DOWN]: UP, [LEFT]: RIGHT, [RIGHT]: LEFT, [UP]: DOWN };

const CORNER_AT = { x: 3, y: 3 };

/** The position this many Tiles from the Corner toward one of its sides. */
function beside(side: Direction, distance: number) {
  return {
    x: CORNER_AT.x + distance * OFFSET[side].x,
    y: CORNER_AT.y + distance * OFFSET[side].y,
  };
}

/** A walled 5×5 floor with the Corner in its middle and the other characters placed around it. */
function cornerLevel(char: string, placed: readonly [{ x: number; y: number }, string][]): string {
  const grid = ['#######', ...Array<string>(5).fill('#.....#'), '#######'].map((row) => [...row]);
  for (const [{ x, y }, placedChar] of [[CORNER_AT, char] as const, ...placed]) {
    grid[y]?.splice(x, 1, placedChar);
  }
  return levelText('code: TEST', '', ...grid.map((row) => row.join('')));
}

describe.each(ICE_CORNERS)('the Ice Corner $corner', ({ char, corner, open }) => {
  const [first, second] = open as [Direction, Direction];
  const braced = [BACK[first], BACK[second]];

  it('is read from the Level file', () => {
    const game = createGame(cornerLevel(char, [[beside(first, 1), '@']]));

    expect(getSnapshot(game).tiles[CORNER_AT.y]?.[CORNER_AT.x]).toBe(corner);
  });

  it.each([
    { from: first, to: second },
    { from: second, to: first },
  ])('turns a slide entering from its $from side toward $to', ({ from, to }) => {
    const entered = advanceGame(
      createGame(cornerLevel(char, [[beside(from, 1), '@']])),
      BACK[from]
    );

    expect(getSnapshot(entered).guy).toEqual(CORNER_AT);
    expect(getSnapshot(entered).slide).toBe(to);
    expect(getSnapshot(advanceTicks(entered, holdFor(null, 2))).guy).toEqual(beside(to, 1));
    expect(getSnapshot(advanceTicks(entered, holdFor(null, 2))).slide).toBeUndefined();
  });

  it.each([
    { from: first, out: second },
    { from: second, out: first },
  ])('sends the Guy back out its $from side if the way out is blocked', ({ from, out }) => {
    const text = cornerLevel(char, [
      [beside(from, 1), '@'],
      [beside(out, 1), '#'],
    ]);
    const entered = advanceGame(createGame(text), BACK[from]);

    expect(getSnapshot(advanceTicks(entered, holdFor(null, 1))).guy).toEqual(CORNER_AT);
    const left = getSnapshot(advanceTicks(entered, holdFor(null, 2)));
    expect(left.guy).toEqual(beside(from, 1));
    expect(left.slide).toBeUndefined();
  });

  it.each(braced)('blocks a Guy walking into its %s side', (side) => {
    const game = createGame(cornerLevel(char, [[beside(side, 1), '@']]));

    expect(getSnapshot(advanceGame(game, BACK[side])).guy).toEqual(beside(side, 1));
  });

  it.each(braced)('sends a slide back off its %s side', (side) => {
    const text = cornerLevel(char, [
      [beside(side, 2), '@'],
      [beside(side, 1), '-'],
    ]);
    const entered = advanceGame(createGame(text), BACK[side]);

    expect(getSnapshot(advanceTicks(entered, holdFor(null, 2))).guy).toEqual(beside(side, 2));
  });

  it.each(braced)('stops a Guy in Ice Gear leaving by its %s side', (side) => {
    const text = cornerLevel(char, [
      [beside(first, 2), '@'],
      [beside(first, 1), '$'],
    ]);
    const inCorner = advanceTicks(createGame(text), holdFor(BACK[first], 2 * TICKS_PER_MOVE));

    expect(getSnapshot(inCorner).guy).toEqual(CORNER_AT);
    expect(getSnapshot(inCorner).slide).toBeUndefined();
    const tried = advanceTicks(inCorner, holdFor(side, TICKS_PER_MOVE));
    expect(getSnapshot(tried).guy).toEqual(CORNER_AT);
  });

  it("can't have a Dirt Block pushed onto it", () => {
    const text = cornerLevel(char, [
      [beside(first, 2), '@'],
      [beside(first, 1), '%'],
    ]);
    const snapshot = getSnapshot(advanceGame(createGame(text), BACK[first]));

    expect(snapshot.dirtBlocks).toEqual([beside(first, 1)]);
  });
});

describe('Conveyors', () => {
  const text = levelText('code: TEST', '', '########', '#@>>>.E#', '########');

  function onBelt(): Game {
    return advanceGame(createGame(text), RIGHT);
  }

  it('carries the Guy one Tile its own way every 2 Ticks, until he is off it', () => {
    const guyAfter = (ticks: number) =>
      getSnapshot(advanceTicks(onBelt(), holdFor(null, ticks))).guy;

    expect(guyAfter(1)).toEqual({ x: 2, y: 1 });
    expect(guyAfter(2)).toEqual({ x: 3, y: 1 });
    expect(guyAfter(4)).toEqual({ x: 4, y: 1 });
    expect(guyAfter(6)).toEqual({ x: 5, y: 1 });
    expect(guyAfter(20)).toEqual({ x: 5, y: 1 });
  });

  it.each([
    ['up', ['###', '#.#', '#A#', '#@#', '###'], UP, { x: 1, y: 1 }],
    ['down', ['###', '#@#', '#v#', '#.#', '###'], DOWN, { x: 1, y: 3 }],
    ['left', ['#####', '#.<@#', '#####'], LEFT, { x: 1, y: 1 }],
  ])('carries him %s', (_, grid, direction, end) => {
    const game = advanceGame(createGame(levelText('code: TEST', '', ...grid)), direction);

    expect(getSnapshot(advanceTicks(game, holdFor(null, 2))).guy).toEqual(end);
  });

  describe('while on one', () => {
    const open = levelText('code: TEST', '', '#######', '#.....#', '#@>>>.#', '#.....#', '#######');
    const guyAfter = (held: Direction, ticks: number) =>
      getSnapshot(advanceTicks(advanceGame(createGame(open), RIGHT), holdFor(held, ticks))).guy;

    it.each([
      [UP, { x: 2, y: 1 }],
      [DOWN, { x: 2, y: 3 }],
    ])('lets the Guy step off sideways, %s', (held, end) => {
      expect(guyAfter(held, 2)).toEqual(end);
    });

    it('takes him at walking pace once he has stepped off', () => {
      const tall = levelText('code: TEST', '', '######', '#..#.#', '#..#.#', '#@>>.#', '######');
      const offAt = advanceTicks(createGame(tall), [RIGHT, ...holdFor(UP, 2)]);
      const guyLater = (ticks: number) => getSnapshot(advanceTicks(offAt, holdFor(UP, ticks))).guy;

      expect(guyLater(TICKS_PER_MOVE - 1)).toEqual({ x: 2, y: 2 });
      expect(guyLater(TICKS_PER_MOVE)).toEqual({ x: 2, y: 1 });
    });

    it('does not let him walk against it', () => {
      expect(guyAfter(LEFT, 2)).toEqual({ x: 3, y: 2 });
      expect(guyAfter(LEFT, 6)).toEqual({ x: 5, y: 2 });
    });

    it('goes no faster when he walks along it', () => {
      expect(guyAfter(RIGHT, 1)).toEqual({ x: 2, y: 2 });
      expect(guyAfter(RIGHT, 2)).toEqual({ x: 3, y: 2 });
    });

    it('carries him on when the way to the side is blocked', () => {
      const corridor = levelText('code: TEST', '', '######', '#@>>.#', '######');
      const game = advanceGame(createGame(corridor), RIGHT);

      expect(getSnapshot(advanceTicks(game, holdFor(UP, 2))).guy).toEqual({ x: 3, y: 1 });
    });

    it('reports the way it is carrying him', () => {
      expect(getSnapshot(createGame(open)).conveyor).toBeUndefined();
      expect(getSnapshot(advanceGame(createGame(open), RIGHT)).conveyor).toBe(RIGHT);
    });
  });

  describe('with the way ahead blocked', () => {
    const text = levelText('code: TEST', '', '#####', '#...#', '#@>##', '#####');
    const stopped = () => advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 20)]);

    it('keeps the Guy on it, carrying him nowhere', () => {
      expect(getSnapshot(stopped()).guy).toEqual({ x: 2, y: 2 });
      expect(getSnapshot(stopped()).conveyor).toBeUndefined();
    });

    it('still lets him step off sideways at once', () => {
      expect(getSnapshot(advanceGame(stopped(), UP)).guy).toEqual({ x: 2, y: 1 });
    });

    it('still does not let him walk against it', () => {
      expect(getSnapshot(advanceTicks(stopped(), holdFor(LEFT, 8))).guy).toEqual({ x: 2, y: 2 });
    });
  });

  it('carries the Guy from one Conveyor onto the next, turning with it', () => {
    const text = levelText('code: TEST', '', '#####', '#.###', '#A###', '#A<@#', '#####');
    const game = advanceTicks(createGame(text), [LEFT, ...holdFor(null, 6)]);

    expect(getSnapshot(game).guy).toEqual({ x: 1, y: 1 });
  });

  it('carries the Guy onto Ice, which slides him on', () => {
    const text = levelText('code: TEST', '', '#######', '#@>--.#', '#######');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).slide).toBe(RIGHT);
    expect(getSnapshot(advanceTicks(game, holdFor(null, 4))).guy).toEqual({ x: 5, y: 1 });
  });

  it('keeps the Guy on it against the braced side of an Ice Corner', () => {
    const text = levelText('code: TEST', '', '#####', '#@>[#', '###.#', '#####');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 20)]);

    expect(getSnapshot(game).guy).toEqual({ x: 2, y: 1 });
  });

  it('carries the Guy into the open side of an Ice Corner, which turns him', () => {
    const text = levelText('code: TEST', '', '#####', '#@>]#', '###.#', '#####');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).slide).toBe(DOWN);
    expect(getSnapshot(advanceTicks(game, holdFor(null, 2))).guy).toEqual({ x: 3, y: 2 });
  });

  it('takes over from a slide that ends on it', () => {
    const text = levelText('code: TEST', '', '######', '#...##', '#@-v##', '###.##', '######');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).slide).toBeUndefined();
    expect(getSnapshot(game).conveyor).toBe(DOWN);
    expect(getSnapshot(advanceTicks(game, holdFor(null, 2))).guy).toEqual({ x: 3, y: 3 });
  });

  it('drowns a Guy without Water Gear that it carries into Water', () => {
    const text = levelText('code: TEST', '', '#####', '#@>~#', '#####');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).deathReason).toBe(DEATH_REASON.DROWNED);
  });

  it('has the Guy push a Dirt Block ahead of him, as walking into it would', () => {
    const text = levelText('code: TEST', '', '######', '#@>%.#', '######');
    const game = advanceTicks(createGame(text), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(game).dirtBlocks).toEqual([{ x: 4, y: 1 }]);
  });

  it('stops a Dirt Block pushed at it', () => {
    const text = levelText('code: TEST', '', '######', '#@%>.#', '######');
    const game = advanceGame(createGame(text), RIGHT);

    expect(getSnapshot(game).guy).toEqual({ x: 1, y: 1 });
    expect(getSnapshot(game).dirtBlocks).toEqual([{ x: 2, y: 1 }]);
  });
});

describe('Conveyor Gear', () => {
  const text = levelText('code: TEST', '', '########', '#@w>>.##', '########');
  const onBelt = () => advanceTicks(createGame(text), holdFor(RIGHT, TICKS_PER_MOVE + 1));

  it('is picked up, leaving Stone Floor', () => {
    const snapshot = getSnapshot(onBelt());

    expect(snapshot.inventory.gear[GEAR.CONVEYOR]).toBe(true);
    expect(snapshot.tiles[1]?.[2]).toBe(STONE_FLOOR);
  });

  it('keeps the Guy where he is on a Conveyor', () => {
    const waited = advanceTicks(onBelt(), holdFor(null, 20));

    expect(getSnapshot(waited).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(waited).conveyor).toBeUndefined();
  });

  it.each([
    [RIGHT, { x: 4, y: 1 }],
    [LEFT, { x: 2, y: 1 }],
  ])('lets him walk %s on it at his usual pace', (held, end) => {
    const ready = advanceTicks(onBelt(), holdFor(null, TICKS_PER_MOVE));
    const walked = advanceTicks(ready, holdFor(held, TICKS_PER_MOVE));

    expect(getSnapshot(walked).guy).toEqual(end);
  });
});

describe('falling into the Void', () => {
  const text = levelText('code: TEST', '', '#####', '#@_E#', '#####');

  it('is a Death with the reason fell when the Guy enters it', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.status).toBe(GAME_STATUS.DEAD);
    expect(snapshot.deathReason).toBe(DEATH_REASON.FELL);
    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
  });

  it.each([
    ['Water Gear', '^'],
    ['Lava Gear', 'h'],
  ])('is a Death even with %s', (_, gear) => {
    const geared = levelText('code: TEST', '', '######', `#@${gear}_E#`, '######');
    const game = advanceTicks(createGame(geared), holdFor(RIGHT, TICKS_PER_MOVE + 1));

    expect(getSnapshot(game).deathReason).toBe(DEATH_REASON.FELL);
  });

  it('is a Death when a Conveyor carries the Guy into it', () => {
    const belt = levelText('code: TEST', '', '#####', '#@>_#', '#####');
    const game = advanceTicks(createGame(belt), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).deathReason).toBe(DEATH_REASON.FELL);
  });
});

describe('pushing a Dirt Block into the Void', () => {
  const text = levelText('code: TEST', '', '@%_.');

  it('loses the block, leaves the Void open and moves the Guy into the Tile it left', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.dirtBlocks).toEqual([]);
    expect(snapshot.tiles[0]?.[2]).toBe(TILE.VOID);
    expect(snapshot.guy).toEqual({ x: 1, y: 0 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
  });
});

describe('Lava', () => {
  const text = levelText('code: TEST', '', '#####', '#@&E#', '#####');

  it('is a Death with the reason burned when the Guy enters it without Lava Gear', () => {
    const snapshot = getSnapshot(advanceGame(createGame(text), RIGHT));

    expect(snapshot.status).toBe(GAME_STATUS.DEAD);
    expect(snapshot.deathReason).toBe(DEATH_REASON.BURNED);
    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
  });

  it('picks up Lava Gear, leaving Stone Floor, and walks Lava, which stays Lava', () => {
    const game = createGame(levelText('code: TEST', '', '@h&&.'));
    const snapshot = getSnapshot(advanceTicks(game, holdFor(RIGHT, 3 * TICKS_PER_MOVE + 1)));

    expect(snapshot.guy).toEqual({ x: 4, y: 0 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
    expect(snapshot.inventory.gear[GEAR.LAVA]).toBe(true);
    expect(snapshot.tiles[0]).toEqual([
      STONE_FLOOR,
      STONE_FLOOR,
      TILE.LAVA,
      TILE.LAVA,
      STONE_FLOOR,
    ]);
  });

  it.each([
    ['Water Gear does nothing on Lava', '@^&.', DEATH_REASON.BURNED],
    ['Lava Gear does nothing on Water', '@h~.', DEATH_REASON.DROWNED],
  ])('%s', (_, row, reason) => {
    const game = createGame(levelText('code: TEST', '', row));
    const snapshot = getSnapshot(advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE + 1)));

    expect(snapshot.status).toBe(GAME_STATUS.DEAD);
    expect(snapshot.deathReason).toBe(reason);
  });

  it('burns up a Dirt Block pushed into it, and stays Lava', () => {
    const snapshot = getSnapshot(
      advanceGame(createGame(levelText('code: TEST', '', '@%&.')), RIGHT)
    );

    expect(snapshot.dirtBlocks).toEqual([]);
    expect(snapshot.tiles[0]?.[2]).toBe(TILE.LAVA);
    expect(snapshot.guy).toEqual({ x: 1, y: 0 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
  });

  it('lets a Dirt Block be pushed onto Lava Gear, as onto any object', () => {
    const snapshot = getSnapshot(
      advanceGame(createGame(levelText('code: TEST', '', '@%h.')), RIGHT)
    );

    expect(snapshot.dirtBlocks).toEqual([{ x: 2, y: 0 }]);
  });

  it('is a Death when a Conveyor carries the Guy into it', () => {
    const belt = levelText('code: TEST', '', '#####', '#@>&#', '#####');
    const game = advanceTicks(createGame(belt), [RIGHT, ...holdFor(null, 2)]);

    expect(getSnapshot(game).deathReason).toBe(DEATH_REASON.BURNED);
  });
});

describe('picking up Grappling Hooks', () => {
  it('counts each one and leaves Stone Floor behind', () => {
    const game = createGame(levelText('code: TEST', '', '######', '#@JJ.#', '######'));
    const snapshot = getSnapshot(advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 2)));

    expect(snapshot.inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(2);
    expect(snapshot.tiles[1]).toEqual([WALL, ...Array(4).fill(STONE_FLOOR), WALL]);
  });

  it('is selected by the Use key after the Sledgehammer', () => {
    const game = createGame(levelText('code: TEST', '', '######', '#@!J.#', '######'));
    const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 2));
    const first = advanceGame(carrying, null, true);
    const second = advanceGame(first, null, true);

    expect(getSnapshot(first).selectedTool).toBe(TOOL.SLEDGEHAMMER);
    expect(getSnapshot(second).selectedTool).toBe(TOOL.GRAPPLING_HOOK);
  });
});

/** The Guy picks up a Grappling Hook by walking right, selects it, and aims it. */
function afterHooking(rows: readonly string[], aim: Direction, ticks: number = 20): Game {
  const game = createGame(levelText('code: TEST', '', ...rows));
  const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE));
  const ready = advanceTicks(carrying, holdFor(null, TICKS_PER_MOVE));
  const used = advanceGame(ready, aim, true);
  return advanceTicks(used, holdFor(null, ticks));
}

describe('the Grappling Hook', () => {
  it('pulls the Guy one Tile every Tick, starting on the Tick it is used', () => {
    const rows = ['########', '#@J...##', '########'];

    expect(getSnapshot(afterHooking(rows, RIGHT, 0)).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(afterHooking(rows, RIGHT, 1)).guy).toEqual({ x: 4, y: 1 });
    expect(getSnapshot(afterHooking(rows, RIGHT)).guy).toEqual({ x: 5, y: 1 });
  });

  it('spends one and selects no Tool', () => {
    const snapshot = getSnapshot(afterHooking(['########', '#@J...##', '########'], RIGHT));

    expect(snapshot.inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(0);
    expect(snapshot.selectedTool).toBeUndefined();
  });

  it.each([
    ['a Wall', '#@J..#.#'],
    ['a Fractured Wall', '#@J..X.#'],
    ['a Door', '#@J..R.#'],
    ['the Gate', '#@J..=*#'],
    ['the Exit', '#@J..E.#'],
    ['a Dirt Block', '#@J..%.#'],
    ["the Level's edge", '#@J..'],
  ])('is stopped by %s, and lands the Guy beside it', (_, row) => {
    const wall = '#'.repeat(row.length);
    const snapshot = getSnapshot(afterHooking([wall, row, wall], RIGHT));

    expect(snapshot.guy).toEqual({ x: 4, y: 1 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
  });

  it('is stopped by a Door he has the Key to, which stays shut', () => {
    const game = createGame(levelText('code: TEST', '', '########', '#@rJ.R.#', '########'));
    const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 2));
    const used = advanceGame(advanceTicks(carrying, holdFor(null, TICKS_PER_MOVE)), RIGHT, true);

    expect(getSnapshot(used).guy).toEqual({ x: 4, y: 1 });
    expect(getSnapshot(used).tiles[1]?.[5]).toBe(TILE.DOOR_RED);
  });

  it.each([
    ['a Wall', '#@J#..#'],
    ['a Dirt Block', '#@J%..#'],
  ])('spends nothing beside %s, and stays selected', (_, row) => {
    const wall = '#'.repeat(row.length);
    const snapshot = getSnapshot(afterHooking([wall, row, wall], RIGHT));

    expect(snapshot.guy).toEqual({ x: 2, y: 1 });
    expect(snapshot.inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(1);
    expect(snapshot.selectedTool).toBe(TOOL.GRAPPLING_HOOK);
  });

  it.each([
    ['Water', '~'],
    ['Lava', '&'],
    ['the Void', '_'],
    ['Ice', '-'],
  ])('carries him over %s', (_, char) => {
    const row = `#@J${char}${char}.#`;
    const snapshot = getSnapshot(afterHooking(['#######', row, '#######'], RIGHT));

    expect(snapshot.guy).toEqual({ x: 5, y: 1 });
    expect(snapshot.status).toBe(GAME_STATUS.PLAYING);
  });

  it('collects nothing he is pulled over, and passes over Dirt Floor without changing it', () => {
    const rows = ['########', '#@J*r:.#', '########'];
    const snapshot = getSnapshot(afterHooking(rows, RIGHT));

    expect(snapshot.tiles[1]?.slice(3, 6)).toEqual([
      TILE.COLLECTIBLE,
      TILE.KEY_RED,
      TILE.DIRT_FLOOR,
    ]);
    expect(snapshot.collectiblesRemaining).toBe(1);
  });

  it('shows no Hint while passing over a Hint Tile', () => {
    const rows = ['hint 1: Hello.', '', '#######', '#@J1..#', '#######'];
    const game = createGame(levelText('code: TEST', ...rows));
    const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE));
    const used = advanceGame(advanceTicks(carrying, holdFor(null, 4)), RIGHT, true);

    expect(getSnapshot(used).guy).toEqual({ x: 3, y: 1 });
    expect(getSnapshot(used).hint).toBeUndefined();
  });

  it('acts on the object he lands on', () => {
    const snapshot = getSnapshot(afterHooking(['######', '#@J.*#', '######'], RIGHT));

    expect(snapshot.collectiblesRemaining).toBe(0);
  });

  it.each([
    ['Water', '~', DEATH_REASON.DROWNED],
    ['Lava', '&', DEATH_REASON.BURNED],
    ['the Void', '_', DEATH_REASON.FELL],
  ])('is a Death if he lands on %s', (_, char, reason) => {
    const snapshot = getSnapshot(afterHooking(['######', `#@J.${char}#`, '######'], RIGHT));

    expect(snapshot.deathReason).toBe(reason);
  });

  it("can't be interrupted, even by another Grappling Hook", () => {
    const game = createGame(levelText('code: TEST', '', '#########', '#@JJ...##', '#########'));
    const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 2));
    const used = advanceGame(advanceTicks(carrying, holdFor(null, 4)), RIGHT, true);
    const interrupted = advanceGame(used, LEFT, true);

    expect(getSnapshot(interrupted).guy).toEqual({ x: 5, y: 1 });
    expect(getSnapshot(interrupted).inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(1);
  });

  it('does not walk him on while the direction that used it is held', () => {
    const rows = ['########', '#@J...##', '#....###', '########'];
    const landed = afterHooking(rows, RIGHT, 0);
    const held = advanceTicks(landed, holdFor(RIGHT, 20));

    expect(getSnapshot(held).guy).toEqual({ x: 5, y: 1 });
  });

  it('lets him move a move after landing', () => {
    const rows = ['########', '#@J...##', '########'];

    expect(getSnapshot(advanceTicks(afterHooking(rows, RIGHT, 2), holdFor(LEFT, 3))).guy.x).toBe(5);
    expect(getSnapshot(advanceTicks(afterHooking(rows, RIGHT, 2), holdFor(LEFT, 4))).guy.x).toBe(4);
  });

  it('reports where it is pulling him while it does', () => {
    const rows = ['########', '#@J...##', '########'];

    expect(getSnapshot(afterHooking(rows, RIGHT, 0)).pull).toEqual({
      direction: RIGHT,
      to: { x: 5, y: 1 },
    });
    expect(getSnapshot(afterHooking(rows, RIGHT, 2)).pull).toBeUndefined();
  });

  it('starts sliding him if he lands on Ice', () => {
    const rows = ['#######', '#@J.-##', '#....##', '#######'];
    const snapshot = getSnapshot(afterHooking(rows, RIGHT, 1));

    expect(snapshot.slide).toBe(RIGHT);
  });

  it.each([
    ['the braced side from outside', '#@J..[.#', 4],
    ['the brace across, landing on the Corner', '#@J..].#', 5],
  ])('meets %s', (_, row, x) => {
    const snapshot = getSnapshot(afterHooking(['########', row, '#....#.#'], RIGHT, 2));

    expect(snapshot.guy).toEqual({ x, y: 1 });
  });

  it('spends nothing when the Guy stands on a Corner with its brace that way', () => {
    const game = createGame(levelText('code: TEST', '', '#######', '#@$J].#', '#######'));
    const onCorner = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 3));
    const ready = advanceTicks(onCorner, holdFor(null, TICKS_PER_MOVE));
    const snapshot = getSnapshot(advanceGame(ready, RIGHT, true));

    expect(snapshot.guy).toEqual({ x: 4, y: 1 });
    expect(snapshot.inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(1);
  });
});

describe('a direction still held after using a Tool', () => {
  it('does not aim the next Tool selected', () => {
    const game = createGame(levelText('code: TEST', '', '#########', '#@!JX..##', '#########'));
    const carrying = advanceTicks(game, holdFor(RIGHT, TICKS_PER_MOVE * 2));
    const ready = advanceTicks(carrying, holdFor(null, TICKS_PER_MOVE));
    const swung = advanceGame(ready, RIGHT, true);
    const held = getSnapshot(advanceGame(swung, RIGHT, true));

    expect(held.selectedTool).toBe(TOOL.GRAPPLING_HOOK);
    expect(held.guy).toEqual({ x: 3, y: 1 });
    expect(held.inventory.tools[TOOL.GRAPPLING_HOOK]).toBe(1);
  });
});
