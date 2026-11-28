import type { Position } from './position';
import { charToTile, GUY_START_CHAR, type Tile } from './tiles';

export interface Level {
  readonly tiles: readonly (readonly Tile[])[];
  readonly guyStart: Position;
}

/** A Level file is a header of `key: value` lines, one blank line, then the grid. */
function getGridRows(levelText: string): string[] {
  const lines = levelText.trimEnd().split('\n');
  return lines.slice(lines.indexOf('') + 1);
}

function getGuyStart(rows: readonly string[]): Position {
  const y = rows.findIndex((row) => row.includes(GUY_START_CHAR));
  return { x: (rows[y] ?? '').indexOf(GUY_START_CHAR), y };
}

function rowToTiles(row: string): Tile[] {
  return [...row].map(charToTile);
}

export function levelTextToLevel(levelText: string): Level {
  const rows = getGridRows(levelText);
  return { tiles: rows.map(rowToTiles), guyStart: getGuyStart(rows) };
}
