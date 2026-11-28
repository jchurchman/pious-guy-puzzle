import js from '@eslint/js';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const BROWSER_GLOBALS = Object.keys(globals.browser).filter((name) => !(name in globals.es2022));

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'no-nested-ternary': 'error',
      'simple-import-sort/imports': [
        'error',
        { groups: [['^\\u0000'], ['^node:'], ['^@?\\w'], ['^(src|levels)/'], ['^\\.']] },
      ],
      'simple-import-sort/exports': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\\.\\.(/|$)',
              message: 'Import same-folder (./x) or absolute from the repository root (src/x).',
            },
            {
              regex: '^[@~#]/',
              message: 'No path aliases. Import absolute from the repository root (src/x).',
            },
          ],
        },
      ],
    },
  },
  {
    // ADR-0002: the rules and progression never touch the browser.
    files: ['src/rules/**', 'src/progression/**'],
    rules: {
      'no-restricted-globals': ['error', ...BROWSER_GLOBALS],
    },
  },
);
