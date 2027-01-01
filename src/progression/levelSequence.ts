const LEVEL_TEXT_BY_PATH = import.meta.glob<string>(['/levels/*.txt', '!/levels/*.moves.txt'], {
  eager: true,
  import: 'default',
  query: '?raw',
});

/** The Level Sequence: every Level file, in order of the number that starts its name. */
export const LEVEL_SEQUENCE_TEXTS: readonly string[] = Object.entries(LEVEL_TEXT_BY_PATH)
  .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
  .map(([, levelText]) => levelText);
