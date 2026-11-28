# Development

Run from the repository root:

```bash
npm i           # install dependencies
npm run dev     # dev server; (planned) add ?level=N to jump to Level N, development only
npm test        # run every test once
npm run build   # production build into dist/; needs approval
```

Installing also sets up a pre-commit hook (Husky + lint-staged) that runs ESLint and Prettier on
staged files.

## Verification

See [AGENTS.md](../AGENTS.md#verification).
