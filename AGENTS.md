# AGENTS.md: guide for AI assistants in this repo

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first: setup, folder map, rules, and pull requests.

## Names are English (required)

Owner decision, 28 December 2026. It is the same rule as in the Fibidy client and server repos. Do not go back to
Indonesian names, even when copying nearby code.

- **English**: folders, files, variables, functions, types, props, JSON keys, CLI flags, and all UI text.
- **Indonesian is fine**: code comments and internal documentation.
- When a word is missing from `scripts/glossary.json`, add it there first. One meaning uses one English word. The file is
  a copy of `tools/naming/glossary.json` in the Fibidy client repo, which is always changed first.
- Run `npm run check:language` before every commit. The pre-commit hook and CI run it too. Never skip it.
