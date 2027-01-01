const LEVEL_TEXT_BY_PATH = import.meta.glob<string>(['/levels/*.txt', '!/levels/*.moves.txt'], {
  eager: true,
  import: 'default',
  query: '?raw',
});

/**
 * The Level Sequence: every Level file, in play order. The numbers that start their names are all
 * two digits, so path order is number order.
 */
export const LEVEL_SEQUENCE_TEXTS: readonly string[] = Object.entries(LEVEL_TEXT_BY_PATH)
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([, levelText]) => levelText);
