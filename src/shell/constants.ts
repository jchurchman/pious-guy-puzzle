import { GEAR, KEY_COLOR } from 'src/constants';
import type { Gear, KeyColor } from 'src/types/keys';

/** Shown on a color's Keys, its Doors and in the panel. */
export interface KeyArt {
  readonly color: string;
  /** A symbol per color, so Keys and Doors match without relying on color alone. */
  readonly symbol: string;
}

/** Shown on the Gear's Tile and in the panel. */
export interface GearArt {
  readonly color: string;
  readonly symbol: string;
}

/** Shown on the Tool's Tile and in the panel. */
export interface ToolArt {
  readonly color: string;
  readonly symbol: string;
}

export const KEY_ART: Readonly<Record<KeyColor, KeyArt>> = {
  [KEY_COLOR.BLUE]: { color: '#1e63c6', symbol: '●' },
  [KEY_COLOR.GREEN]: { color: '#2e8b3a', symbol: '■' },
  [KEY_COLOR.RED]: { color: '#c62828', symbol: '▲' },
  [KEY_COLOR.YELLOW]: { color: '#d6a400', symbol: '★' },
};

export const WATER_COLOR = '#2a9db5';

export const GEAR_ART: Readonly<Record<Gear, GearArt>> = {
  [GEAR.WATER]: { color: WATER_COLOR, symbol: '◎' },
};

export const DYNAMITE_ART: ToolArt = { color: '#c0392b', symbol: '¡' };
