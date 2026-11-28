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
