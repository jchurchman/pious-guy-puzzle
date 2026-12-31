# Git workflow

## Branches and pull requests

- Branch off `main`. Name branches `<your initials>/<short-description>`, e.g.
  `jc/hint-tiles`.
- Keep pull requests to one logical change.
- A PR changes at most ~300 hand-written lines. Tests, generated code (including formatter and lint
  autofix output), Level files and data fixtures, lockfiles, documentation, comments, and
  whitespace don't count.
- If planned work is bigger, propose a split before writing code: the PRs in merge order, each
  with one sentence on what it does and a rough size. Each PR must leave `main` working.
- Before opening a PR, run the [verification commands](../../AGENTS.md#verification) on
  everything you changed.
- Merge with a merge commit or rebase, never squash. Squashing erases commit authorship.

## Authorship

Agent-written and human-written code must stay distinguishable in `git blame`.

- Agents commit with `--author="Claude <noreply@anthropic.com>"` and keep the
  `Co-Authored-By` trailer.
- Never mix agent and human edits in one commit. Commit agent work before a human edits on top
  of it; the human's changes go in their own commit.
- Agents' `gh` is logged in as the bot account `jc-claude-bot`, so agent-opened PRs come from the
  bot. In a local session, the login is in the folder `GH_CONFIG_DIR` names, outside the repository.
- The bot can't push changes to `.github/workflows/`. An agent commits them locally, and a human
  pushes the branch.
