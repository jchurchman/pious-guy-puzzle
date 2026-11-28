import { KEY_COLOR, type KeyColor } from 'src/rules/keys';

/** Text the Player reads on screen. */
export const MESSAGES = {
  LEVEL_COMPLETE: 'Level complete',
} as const;

/** The side panel's heading: "Level 1", or "Level 1: <name>" when the Level has a name. */
export function levelNumberToLabel(levelNumber: number, levelName: string | undefined): string {
  const label = `Level ${levelNumber}`;
  return levelName === undefined ? label : `${label}: ${levelName}`;
}

/** The side panel's Collectible count: how many the Guy still has to collect. */
export function collectiblesNeededToLabel(collectiblesNeeded: number): string {
  return `Collectibles needed: ${collectiblesNeeded}`;
}

const KEY_COLOR_NAME: Readonly<Record<KeyColor, string>> = {
  [KEY_COLOR.RED]: 'Red',
  [KEY_COLOR.BLUE]: 'Blue',
  [KEY_COLOR.YELLOW]: 'Yellow',
  [KEY_COLOR.GREEN]: 'Green',
};

/** One line of the side panel's Inventory: how many Keys of a color the Guy carries. */
export function keyCountToLabel(color: KeyColor, keyCount: number): string {
  return `${KEY_COLOR_NAME[color]} Keys: ${keyCount}`;
}
