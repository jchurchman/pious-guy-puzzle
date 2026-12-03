import type { StoragePort } from 'src/types/storage';

export function createLocalStorage(storage: Storage): StoragePort {
  return {
    load: (key) => storage.getItem(key) ?? undefined,
    save: (key, value) => {
      storage.setItem(key, value);
    },
  };
}
