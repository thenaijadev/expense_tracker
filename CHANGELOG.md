# Changelog

Versions follow [Semantic Versioning](https://semver.org/).

## 1.1.0 - 2026-12-03

### Added

- Logs with levels, for storage and workspace events. Choose the level with `?log=<level>` or `LOG_LEVEL`. Logs never contain descriptions, notes or amounts.
- Static analysis with ESLint, run on staged files by a pre-commit hook.
- Unit tests for money limits, month boundaries, sorting, backup merges and logging.
- Reference documentation, generated with `npm run docs`.
- A tutorial for new users, and a VS Code configuration to debug the tests.
- The MIT license.

### Changed

- Development now needs Node.js 22.22.1 or newer.
- Errors raised when saving fails now carry the original error in `cause`.

## 1.0.1 - 2026-11-11

- First complete version: transactions, budgets, charts, CSV export, and JSON backup and restore.
