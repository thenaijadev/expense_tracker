# Penny, an expense tracker

Track your income, expenses and monthly budgets in the browser. Your records stay on your device: there is no account and no server.

Built with JavaScript, [Vite](https://vite.dev/), [Chart.js](https://www.chartjs.org/), [date-fns](https://date-fns.org/) and [loglevel](https://github.com/pimterry/loglevel).

## Install

You need [Node.js](https://nodejs.org/) 22.22.1 or newer.

```bash
git clone https://github.com/thenaijadev/expense_tracker.git
cd expense_tracker
npm ci
```

## Use

```bash
npm run dev
```

Open the address that Vite prints. If you are new to Penny, follow the tutorial: [Track your first month](docs/tutorials/tutorial.md).

Your data is in the local storage of one browser, at one address. Download a backup from **Settings** before you clear the browser data or change device.

## Develop

| Command | What it does |
|---|---|
| `npm test` | Run the unit tests |
| `npm run test:coverage` | Run them and measure coverage |
| `npm run lint` | Run the static analysis (ESLint) |
| `npm run docs` | Generate the reference documentation in `docs/api/` |
| `npm run build` | Build the production version in `dist/` |

`npm ci` also installs a pre-commit hook, which runs ESLint on the staged files and refuses the commit if it finds an error.

To see more logs, add `?log=debug` to the address of the page, or run `LOG_LEVEL=debug npm test`. The levels are `trace`, `debug`, `info`, `warn`, `error` and `silent`.

To debug in VS Code, open a file of `tests/`, set a breakpoint, and start **Debug the open test file**.

## Contribute

Report a bug or suggest a change in the [issues](https://github.com/thenaijadev/expense_tracker/issues). To change the code, open a pull request with a test for the new behaviour; `npm run lint` and `npm test` must pass. Changes between versions are in the [changelog](CHANGELOG.md).

## Contact

Maintained by Chukwuemeka Okwor. Ask questions in the [issues](https://github.com/thenaijadev/expense_tracker/issues).

## License

[MIT](LICENSE) © 2026 Chukwuemeka Okwor
