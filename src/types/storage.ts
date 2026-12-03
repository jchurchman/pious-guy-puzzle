/** Where Progression saves its data: local storage in the browser, memory in tests. */
export interface StoragePort {
  readonly load: (key: string) => string | undefined;
  readonly save: (key: string, value: string) => void;
}
