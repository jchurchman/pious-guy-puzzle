import type { StoragePort } from 'src/types/storage';

export function createMemoryStorage(): StoragePort {
  const values = new Map<string, string>();
  return {
    load: (key) => values.get(key),
    save: (key, value) => {
      values.set(key, value);
    },
  };
}
