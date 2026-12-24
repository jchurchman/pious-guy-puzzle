#!/usr/bin/env bash
# PostToolUse hook: after Claude edits or writes a file, fix its lint and formatting in place, so
# problems never pile up for the pre-commit check. It only fixes: whatever eslint can't fix is left
# for Claude to see at commit time. Never blocks the edit.
cd "$CLAUDE_PROJECT_DIR" || exit 0
file=$(jq -r '.tool_input.file_path // empty')
[ -f "$file" ] || exit 0

case "$file" in
  */node_modules/* | */dist/*) exit 0 ;;
  *.ts | *.js)
    npx --no-install eslint --fix --no-warn-ignored "$file" >/dev/null 2>&1
    npx --no-install prettier --write --ignore-unknown "$file" >/dev/null 2>&1
    ;;
  *.json | *.md | *.html | *.css)
    npx --no-install prettier --write --ignore-unknown "$file" >/dev/null 2>&1
    ;;
esac
exit 0
