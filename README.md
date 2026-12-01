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

## Layout

```text
apps/web/src/
  app/            React root and GameController (engine ↔ UI bridge)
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
packages/shared/  Types and constants shared by client and server
docs/             Architecture and game design notes
```

ESLint forbids imports of PixiJS, GSAP, React, Zustand and the rendering layer inside `game/core`, `game/systems`, `game/config`, `game/components` and `game/entities`, so the simulation stays testable without a browser.

## Status

Phases 1–4 are done: a complete, polished level with four tower types, five enemy types, ten waves, gold, upgrades, selling, victory and defeat, plus GSAP animations, particles, synthesised sound and a responsive layout. Tower, enemy and wave numbers are in [the game design notes](docs/game-design/balance.md). See [engine architecture](docs/architecture/engine.md). See [the implementation plan](docs/architecture/implementation-plan.md) for the next phases.
