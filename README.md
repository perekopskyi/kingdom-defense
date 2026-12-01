# Kingdom Defense

Browser 2D tower defense game: TypeScript, PixiJS, GSAP, React and Zustand on the client; Fastify, PostgreSQL and Drizzle on the server (Phase 5).

## Requirements

- Node.js 22+
- pnpm 11

## Commands

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `pnpm install`   | Install all workspace dependencies        |
| `pnpm dev`       | Start the game at <http://localhost:5180> |
| `pnpm test`      | Run Vitest across all workspaces          |
| `pnpm typecheck` | Type-check every workspace                |
| `pnpm lint`      | Run ESLint                                |
| `pnpm format`    | Format with Prettier                      |
| `pnpm build`     | Production build                          |

Controls: click a free grass cell to build a tower; `Space` or `Esc` pauses and resumes.

## Layout

```text
apps/web/src/
  app/            React root
  components/     React UI (menus, HUD)
  stores/         Zustand UI state
  game/
    core/         GameEngine, GameLoop, GameStateMachine, World, Path (no PixiJS, React or GSAP)
    components/   Position, Health, Movement, Attack
    entities/     Enemy, Tower, Projectile entity types
    systems/      Map, Enemy, Tower, Combat, Projectile, Health systems
    config/       Map, towers, enemies, waves as data
    rendering/    PixiJS implementation of the Renderer port
    testing/      Test helpers (manual frame scheduler)
packages/shared/  Types and constants shared by client and server
docs/             Architecture and game design notes
```

ESLint forbids imports of PixiJS, GSAP, React, Zustand and the rendering layer inside `game/core`, `game/systems`, `game/config`, `game/components` and `game/entities`, so the simulation stays testable without a browser.

## Status

Phases 1 (project setup) and 2 (core engine) are done: you can build Archer Towers that shoot the enemies walking the path. See [engine architecture](docs/architecture/engine.md). See [the implementation plan](docs/architecture/implementation-plan.md) for the next phases.
