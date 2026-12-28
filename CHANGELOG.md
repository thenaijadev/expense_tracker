# Changelog

Versions follow [Semantic Versioning](https://semver.org/).

## 1.3.0 - 2026-12-28

### Added

- Metrics of the API for Prometheus, at `/metrics`: requests, durations, and copies saved or restored.
- Prometheus and Grafana in the Compose file, with a ready-made dashboard.

### Changed

- The API writes its logs in JSON, and all the lines of a request share a `trace_id`.
- `.env` needs a new value, `GRAFANA_PASSWORD`.

### Fixed

- Building the images downloads the packages once instead of twice at the same time, which could fail with `ECONNRESET`.

## 1.2.0 - 2026-12-28

### Added

- Optional copy of the workspace on your own server, from **Settings**. The server keeps the last 20 copies.
- Docker images and a Compose file that starts the page, the API and the database.
- Automatic tests, static analysis, secret scan, releases and documentation with GitHub Actions.

### Security

- Vite is updated to fix a critical vulnerability of its development server ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)).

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
