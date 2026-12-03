import { KEY_COLOR, type KeyColor } from 'src/rules/keys';

/** Placeholder art for one Key color: shown on its Keys, its Doors and in the panel (ADR-0001). */
export interface KeyArt {
  readonly color: string;
  /** A symbol per color, so Keys and Doors match without relying on color alone. */
  readonly symbol: string;
}

export const KEY_ART: Readonly<Record<KeyColor, KeyArt>> = {
  [KEY_COLOR.BLUE]: { color: '#1e63c6', symbol: '●' },
  [KEY_COLOR.GREEN]: { color: '#2e8b3a', symbol: '■' },
  [KEY_COLOR.RED]: { color: '#c62828', symbol: '▲' },
  [KEY_COLOR.YELLOW]: { color: '#d6a400', symbol: '★' },
};

/** Key colors in the order the panel lists them. */
export const KEY_COLORS: readonly KeyColor[] = Object.values(KEY_COLOR);
