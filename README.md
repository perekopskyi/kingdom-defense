# Kingdom Defense

Browser 2D tower defense game: TypeScript, PixiJS, GSAP, React and Zustand on the client; Fastify, PostgreSQL and Drizzle on the server.

## Requirements

- Node.js 22+
- pnpm 11
- Docker (for PostgreSQL)

## Getting started

The game is playable without the backend; accounts, saved scores and the leaderboard need it.

```bash
pnpm install
```

```bash
cp apps/api/.env.example apps/api/.env
```

Set `JWT_SECRET` in `apps/api/.env` to a random string of at least 32 characters, then:

```bash
pnpm db:up
```

```bash
pnpm dev:api
```

```bash
pnpm dev
```

The web app proxies `/api` to the API on port 3000. PostgreSQL listens on host port 5433.

## Commands

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `pnpm install`   | Install all workspace dependencies        |
| `pnpm dev`       | Start the game at <http://localhost:5180> |
| `pnpm dev:api`   | Start the API at <http://localhost:3000>  |
| `pnpm db:up`     | Start PostgreSQL in Docker                |
| `pnpm db:down`   | Stop PostgreSQL                           |
| `pnpm e2e`       | Run Playwright end-to-end tests           |
| `pnpm test`      | Run Vitest across all workspaces          |
| `pnpm typecheck` | Type-check every workspace                |
| `pnpm lint`      | Run ESLint                                |
| `pnpm format`    | Format with Prettier                      |
| `pnpm build`     | Production build                          |

## Controls

| Input                    | Action                                    |
| ------------------------ | ----------------------------------------- |
| `1`–`4` or tower buttons | Choose Archer, Cannon, Mage or Poison     |
| Click a grass cell       | Build the chosen tower                    |
| Click a tower            | Select it to upgrade (`U`) or sell (`S`)  |
| `Enter` / `Space`        | Start the next wave (pause during a wave) |
| `P`                      | Pause or resume                           |
| `Esc`                    | Clear the selection, or pause             |
| `M`                      | Mute or unmute sound                      |
| `F`                      | Game speed ×1 / ×2 / ×3                   |

## Layout

```text
apps/web/src/
  app/            React root, GameController (engine ↔ UI), auth, SessionReporter
  api/            Typed API client
  components/     React UI (menus, HUD)
  stores/         Zustand UI state
  game/
    core/         GameEngine, GameLoop, GameStateMachine, World, Path (no PixiJS, React or GSAP)
    components/   Position, Health, Movement, Attack
    entities/     Enemy, Tower, Projectile entity types
    systems/      Map, Enemy, Tower, Combat, Projectile, Health systems
    config/       Map, towers, enemies, waves as data
    rendering/    PixiJS implementation of the Renderer port
    animations/   AnimationManager (GSAP, driven by the render loop)
    effects/      Particles, pools and event-driven visual effects
    audio/        SoundManager and WebAudio synthesiser
    testing/      Test helpers (manual frame scheduler, fixtures)
apps/api/src/
  modules/        auth, players, games, leaderboard, statistics (routes + services)
  database/       Drizzle schema, connection, migrations runner
  plugins/        Error handler, JWT auth
packages/shared/  Types, constants, zod API schemas and score rules shared by client and server
docs/             Architecture and game design notes
```

ESLint forbids imports of PixiJS, GSAP, React, Zustand and the rendering layer inside `game/core`, `game/systems`, `game/config`, `game/components` and `game/entities`, so the simulation stays testable without a browser.

## Status

All six phases are done: a complete, polished level with four tower types, five enemy types, ten waves, gold, upgrades, selling, victory and defeat, plus GSAP animations, particles, synthesised sound, a responsive layout, and a backend with accounts, server-validated scores, statistics and a leaderboard ([backend architecture](docs/architecture/backend.md)). It is covered by unit, integration and Playwright tests, ships as two container images, and runs in GitHub Actions CI ([testing and deployment](docs/deployment.md)). Tower, enemy and wave numbers are in [the game design notes](docs/game-design/balance.md). See [engine architecture](docs/architecture/engine.md). See [the implementation plan](docs/architecture/implementation-plan.md) for the next phases.
