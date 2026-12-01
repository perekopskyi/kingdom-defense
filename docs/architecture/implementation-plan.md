# Implementation plan

This plan turns the Kingdom Defense technical specification into small, verifiable steps. Each phase ends with `pnpm typecheck`, `pnpm lint` and `pnpm test` passing.

## Guiding decisions

- **Monorepo with pnpm workspaces.** `apps/web` (game + UI), `apps/api` (added in Phase 5), `packages/shared` (types, constants, schemas shared by client and server).
- **Engine is framework-free.** Everything under `apps/web/src/game/core` and `game/systems` is plain TypeScript with no PixiJS, React or GSAP imports, so it runs in Vitest without a DOM.
- **Rendering is a port.** The engine talks to a `Renderer` interface. The PixiJS implementation lives in `game/rendering` and only reads simulation state.
- **UI reads a snapshot.** React subscribes to a Zustand store that the engine updates through a narrow bridge, at most a few times per second for values that change often.
- **Lightweight ECS.** Entity counts stay in the hundreds, so entities are plain objects with typed components held in per-type arrays. No archetype framework.
- **Fixed timestep.** Simulation steps at 60 Hz with an accumulator; rendering runs once per animation frame and may interpolate.
- **Config as data.** Towers, enemies, waves and map layout live in `game/config` and are validated by tests.

## Phase 1 — Project setup (done)

Scope: monorepo, TypeScript, Vite, React, PixiJS, GSAP, Zustand, ESLint, Prettier, Vitest, initial `GameEngine`.

Acceptance criteria:

- `pnpm dev` opens a page with a PixiJS canvas showing the 20 × 12 grid.
- `GameLoop` runs a fixed timestep independent of frame rate (unit tested).
- `GameStateMachine` allows only the transitions defined in the spec (unit tested).
- `GameEngine` starts, pauses, resumes and stops the loop (unit tested).

## Phase 2 — Core engine (done)

1. `MapSystem`: grid, path cells, buildable validation, path waypoints in world space.
2. Entity store and components (`Position`, `Health`, `Movement`, `Attack`, `Target`).
3. `EnemySystem`: spawn and follow path; reaching the base damages it.
4. `TowerSystem`: place tower on a buildable cell.
5. `CombatSystem`: target selection ("first" strategy), armor, damage.
6. `ProjectileSystem`: pooled projectiles, homing movement, hit detection.
7. Pixi renderer for map, towers, enemies, projectiles with sprite pools.

Deliverable: one tower type kills one enemy type. See [engine architecture](engine.md).

## Phase 3 — MVP gameplay (done)

1. Tower configs: Archer, Cannon (AoE), Mage (multi-target), Poison (DoT).
2. Enemy configs: Basic, Fast, Tank, Flying (only some towers can hit it), Boss.
3. `WaveSystem` with 10 configured waves, spawn intervals and wave completion.
4. `EconomySystem`: start gold, rewards, build, upgrade, sell refund.
5. Victory and defeat; full state machine wiring.
6. React HUD: gold, base health, wave, tower selection, upgrade panel, pause menu, result screens.

## Phase 4 — Visual polish (done)

GSAP effects (build, upgrade, hit, death, damage numbers, boss intro, UI transitions), particle pools, sound, responsive layout.

## Phase 5 — Backend (done)

Fastify + Drizzle + PostgreSQL: auth (JWT), player profile, game sessions, completion with basic validation, leaderboard, statistics. Docker Compose for Postgres. See [backend architecture](backend.md).

## Phase 6 — Testing and delivery (done)

Integration tests for engine scenarios, Playwright E2E, Dockerfiles, GitHub Actions CI. Delivery stops at container images for now: no hosting target is chosen yet. See [testing and deployment](../deployment.md).
