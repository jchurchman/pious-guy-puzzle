import type { StoragePort } from 'src/progression/storage';

/** Progression's storage port over the browser's local storage. */
export function createLocalStorage(storage: Storage): StoragePort {
  return {
    load: (key) => storage.getItem(key) ?? undefined,
    save: (key, value) => {
      storage.setItem(key, value);
    },
  };
}
