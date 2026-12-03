import js from '@eslint/js';
import perfectionist from 'eslint-plugin-perfectionist';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const ALPHABETICAL = { ignoreCase: true, order: 'asc', type: 'alphabetical' };

const BROWSER_GLOBALS = Object.keys(globals.browser).filter((name) => !(name in globals.es2022));

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { perfectionist },
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'no-nested-ternary': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              message: 'Import same-folder (./x) or absolute from the repository root (src/x).',
              regex: '^\\.\\.(/|$)',
            },
            {
              message: 'No path aliases. Import absolute from the repository root (src/x).',
              regex: '^[@~#]/',
            },
          ],
        },
      ],
      'perfectionist/sort-imports': [
        'error',
        {
          ...ALPHABETICAL,
          groups: [
            'side-effect',
            'value-builtin',
            { newlinesBetween: 0 },
            'type-builtin',
            'value-external',
            { newlinesBetween: 0 },
            'type-external',
            'value-internal',
            { newlinesBetween: 0 },
            'type-internal',
            'value-sibling',
            { newlinesBetween: 0 },
            'type-sibling',
            'unknown',
          ],
          internalPattern: ['^(src|levels)/'],
        },
      ],
      'perfectionist/sort-interfaces': ['error', ALPHABETICAL],
      'perfectionist/sort-named-imports': ['error', ALPHABETICAL],
      'perfectionist/sort-object-types': ['error', ALPHABETICAL],
      'perfectionist/sort-objects': ['error', ALPHABETICAL],
    },
  },
  {
    // ADR-0002: the rules and progression never touch the browser.
    files: ['src/rules/**', 'src/progression/**'],
    rules: {
      'no-restricted-globals': ['error', ...BROWSER_GLOBALS],
    },
  }
);
