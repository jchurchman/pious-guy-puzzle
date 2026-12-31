import type { StoragePort } from 'src/types/storage';

const SAVE_PROBE_KEY = 'saveProbe';

/**
 * Whether the browser lets the game save right now, found by saving a throwaway entry and removing
 * it. openStorage may throw, as reading window.localStorage does where site storage is blocked.
 */
export function tryProbeSave(openStorage: () => Storage): boolean {
  try {
    const storage = openStorage();
    storage.setItem(SAVE_PROBE_KEY, '');
    storage.removeItem(SAVE_PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

function readStored(openStorage: () => Storage, key: string): string | undefined {
  try {
    return openStorage().getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * The storage port over the browser's local storage. It never throws: a value that can't be saved is
 * kept until the page closes, and one that can't be read counts as not saved. openStorage may throw.
 */
export function createLocalStorage(openStorage: () => Storage): StoragePort {
  const unsaved = new Map<string, string>();
  return {
    load: (key) => unsaved.get(key) ?? readStored(openStorage, key),
    save: (key, value) => {
      try {
        openStorage().setItem(key, value);
        unsaved.delete(key);
      } catch {
        unsaved.set(key, value);
      }
    },
  };
}
