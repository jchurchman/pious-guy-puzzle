import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

/** Repository-root folders that `src/…` and `levels/…` imports resolve against. */
const ROOT_FOLDERS = ['src', 'levels'];

export default defineConfig({
  /** Relative asset paths, so the build works under GitHub Pages' /pious-guy-puzzle/ path. */
  base: './',
  resolve: {
    alias: ROOT_FOLDERS.map((folder) => ({
      find: new RegExp(`^${folder}/`),
      replacement: fileURLToPath(new URL(`./${folder}/`, import.meta.url)),
    })),
  },
});
