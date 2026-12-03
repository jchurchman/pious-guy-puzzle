/** Where Progression saves its data: local storage in the browser, memory in tests. */
export interface StoragePort {
  /** The value saved under the key, or undefined when nothing is. */
  readonly load: (key: string) => string | undefined;
  readonly save: (key: string, value: string) => void;
}

export function createMemoryStorage(): StoragePort {
  const values = new Map<string, string>();
  return {
    load: (key) => values.get(key),
    save: (key, value) => {
      values.set(key, value);
    },
  };
}
