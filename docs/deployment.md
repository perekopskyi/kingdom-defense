# Testing and deployment

## Test pyramid

| Layer       | Tool       | Where                                                             | What it covers                                                                                          |
| ----------- | ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest     | `apps/web/src/**`, `packages/shared/src/**`                       | Loop, state machine, systems, damage, waves, economy, effects logic, sound, score rules                 |
| Integration | Vitest     | `apps/web/src/game/core/*.integration.test.ts`, `apps/api/src/**` | Towers vs enemies, full 10-wave games, engine flow; every API endpoint on a real Postgres (PGlite)      |
| End-to-end  | Playwright | `apps/web/e2e`                                                    | Real browser: build, fight, earn, upgrade, win, lose, restart, pause, sign up, saved score, leaderboard |

```bash
pnpm test
```

```bash
pnpm e2e
```

`pnpm e2e` needs Postgres (`pnpm db:up`). It reuses an API on port 3000 and a dev server on port 5180 if they are running, and starts them otherwise.

### Test scenarios in development builds

The dev server accepts URL switches that production builds strip out:

- `?waves=short`: two short waves instead of ten.
- `?speed=4`: simulation speed (1–16).
- `?baseHealth=1`: starting base health.

Development builds also expose read-only probes on `window.__KD__` (game state, gold, towers, cell → screen coordinates), so E2E tests click real canvas cells and assert on game state without reading pixels.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `master`/`main` and on pull requests:

1. **check**: format, lint, typecheck, unit and integration tests, build.
2. **e2e**: Playwright against a Postgres service container; the HTML report is uploaded on failure.
3. **docker**: builds both images (no push) with layer caching.

Actions are referenced by major version tag. For stricter supply-chain control, pin them to commit SHAs.

## Container images

| Image | Dockerfile            | Contents                                                                                                                     |
| ----- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| API   | `apps/api/Dockerfile` | Node 22 Alpine, bundled `dist/server.js`, production dependencies, migrations; runs as `node`, health check on `/api/health` |
| Web   | `apps/web/Dockerfile` | Unprivileged nginx serving the built game, proxying `/api` to `API_UPSTREAM`                                                 |

Both build from the repository root:

```bash
docker build -f apps/api/Dockerfile -t kingdom-defense-api .
```

```bash
docker build -f apps/web/Dockerfile -t kingdom-defense-web .
```

The API applies database migrations on start. nginx sets long-lived caching for hashed assets, `no-cache` for `index.html`, gzip, and security headers including a strict Content-Security-Policy without `unsafe-eval` (PixiJS runs through `pixi.js/unsafe-eval`, its eval-free build).

## Running the full stack locally

```bash
JWT_SECRET="$(openssl rand -base64 48)" docker compose --profile app up --build
```

Open <http://localhost:8080>. Set `WEB_PORT` to use another port, `WEB_BIND=0.0.0.0` to make the game reachable from other machines (it binds to localhost by default), and `POSTGRES_PASSWORD` to change the database password. Compose also reads these from a `.env` file next to `docker-compose.yml`.

## Deploying

The project currently ships as container images only; no hosting target has been chosen. Any host that runs containers works. The minimum production setup:

1. A managed PostgreSQL 17 database; pass its URL as `DATABASE_URL`.
2. The API image with `DATABASE_URL`, `JWT_SECRET` (at least 32 random characters) and `NODE_ENV=production`. It listens on port 3000.
3. The web image with `API_UPSTREAM` pointing at the API's internal address (default `http://api:3000`). It listens on port 8080.
4. TLS at the platform's load balancer in front of the web container.

Only the web container needs to be public. Keep `JWT_SECRET` and the database password in the platform's secret store, never in the repository.

### Self-hosted server over SSH

`scripts/deploy.sh` deploys to any Linux machine with Docker that you can reach over SSH:

```bash
DEPLOY_HOST=user@192.168.0.61 scripts/deploy.sh
```

It refuses to run with uncommitted changes, builds both images on your machine for `linux/amd64` (`DEPLOY_PLATFORM` to change), tagged with the commit hash, streams them to the server with `docker save | ssh docker load`, copies `docker-compose.yml`, and restarts the stack. Images are built locally on purpose: the web build needs a CPU with WebAssembly SIMD (SSE4.1), which older servers such as Intel Atom boards lack.

One-time server setup:

1. Install Docker with the Compose plugin and add the deploy user to the `docker` group (this grants root-equivalent access).
2. Create `~/kingdom-defense/.env`, readable only by its owner (`chmod 600`):

   ```text
   COMPOSE_PROFILES=app
   WEB_BIND=0.0.0.0
   WEB_PORT=8080
   JWT_SECRET=<at least 32 random characters>
   POSTGRES_PASSWORD=<random>
   ```

   Generate values on the server, for example `head -c 48 /dev/urandom | base64`. `POSTGRES_PASSWORD` is applied when the database volume is first created; changing it later requires changing it inside Postgres too.

The database lives in the `postgres-data` volume and survives redeploys. Postgres is only reachable from inside the server.

### Before going public

- Move the auth token from `localStorage` to an httpOnly, `SameSite=Strict` cookie.
- Raise the scrypt cost (N = 2^17) once the host's memory allows it.
- Add monitoring for the API health check and error rate.
