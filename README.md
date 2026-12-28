# Penny, an expense tracker

Track your income, expenses and monthly budgets in the browser. Your records stay on your device, and there is no account. If you run Penny with Docker, you can also keep a copy on your own server.

Built with JavaScript, [Vite](https://vite.dev/), [Chart.js](https://www.chartjs.org/), [date-fns](https://date-fns.org/) and [loglevel](https://github.com/pimterry/loglevel).

## Run with Docker

You need [Docker](https://docs.docker.com/get-started/get-docker/) with Compose.

1. Get the code:

   ```bash
   git clone https://github.com/thenaijadev/expense_tracker.git
   cd expense_tracker
   ```

2. Create the configuration, then open `.env` and choose a password for the database:

   ```bash
   cp .env.example .env
   ```

3. Start Penny:

   ```bash
   docker compose up
   ```

4. Open <http://localhost:8088>. To save a copy of your records on the server, go to **Settings**, then **Save a copy**.

If port 8088 is taken, set `WEB_PORT` in `.env`. `docker compose down` stops Penny and keeps the copies; `docker compose down --volumes` also deletes them.

| Container | Role |
|---|---|
| `web` | nginx: serves the page and forwards `/api` to `api` |
| `api` | Node.js: checks the copies and stores them |
| `db` | PostgreSQL: keeps the last 20 copies in a volume |

The API has no authentication, so Compose publishes the page on your computer only.

## Install without Docker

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

Open the address that Vite prints. If you are new to Penny, follow the tutorial: [Track your first month](https://github.com/thenaijadev/expense_tracker/blob/main/docs/tutorials/tutorial.md).

Your data is in the local storage of one browser, at one address. Download a backup from **Settings** before you clear the browser data or change device.

## Develop

| Command | What it does |
|---|---|
| `npm test` | Run the unit tests |
| `npm run test:coverage` | Run them and measure coverage |
| `npm run lint` | Run the static analysis (ESLint) |
| `npm run docs` | Generate the reference documentation in `docs/api/` |
| `npm run build` | Build the production version in `dist/` |
| `npm run server` | Run the API alone; it needs a PostgreSQL database |

`npm ci` also installs a pre-commit hook, which runs ESLint on the staged files and refuses the commit if it finds an error.

To see more logs, add `?log=debug` to the address of the page, or run `LOG_LEVEL=debug npm test`. The levels are `trace`, `debug`, `info`, `warn`, `error` and `silent`.

To debug in VS Code, open a file of `tests/`, set a breakpoint, and start **Debug the open test file**.

## Automation

GitHub Actions runs three [workflows](https://github.com/thenaijadev/expense_tracker/actions):

| Workflow | When | What it does |
|---|---|---|
| CI | Every push | Builds and tests on Node.js 22, 24 and 26, runs ESLint, looks for secrets with Gitleaks, and starts the containers |
| Release | A `v*` tag | Runs CI, then publishes a release with the build, the reports and a changelog made from the Git history |
| Documentation | A push to `main` | Publishes the [reference documentation](https://thenaijadev.github.io/expense_tracker/) |

To release a version, update `package.json` and `CHANGELOG.md`, then push a tag such as `v1.2.0`.

## Contribute

Report a bug or suggest a change in the [issues](https://github.com/thenaijadev/expense_tracker/issues). To change the code, open a pull request with a test for the new behaviour; `npm run lint` and `npm test` must pass. Changes between versions are in the [changelog](https://github.com/thenaijadev/expense_tracker/blob/main/CHANGELOG.md).

## Contact

Maintained by Chukwuemeka Okwor. Ask questions in the [issues](https://github.com/thenaijadev/expense_tracker/issues).

## License

[MIT](https://github.com/thenaijadev/expense_tracker/blob/main/LICENSE) © 2026 Chukwuemeka Okwor
