# Game engine architecture

## Layers

| Layer      | Folder                           | Knows about                       |
| ---------- | -------------------------------- | --------------------------------- |
| Simulation | `game/core`, `game/systems`      | Plain TypeScript only             |
| Data       | `game/config`, `game/components` | Plain TypeScript only             |
| Rendering  | `game/rendering`                 | Simulation (read-only) and PixiJS |
| UI         | `components`, `stores`, `app`    | Engine commands, Zustand, React   |

ESLint enforces that simulation and data folders never import PixiJS, GSAP, React, Zustand or the rendering layer.

## Composition

`createGameplay()` is the composition root. It builds the `World`, the `MapSystem` and every system, and returns them as a `Gameplay` bundle. `GameEngine` receives the bundle, a `FrameScheduler` and a `Renderer`, so tests replace the browser with `ManualScheduler` and a mock renderer.

## Fixed step order

While the state is `PLAYING`, each 1/60 s step runs:

1. `PrototypeSpawner` (replaced by `WaveSystem` in Phase 3) spawns enemies.
2. `EnemySystem` moves enemies along the path; enemies at the end damage the base.
3. `CombatSystem` validates or picks targets and fires when the cooldown allows.
4. `ProjectileSystem` moves projectiles and applies damage on impact.
5. `HealthSystem` removes dead enemies and emits `enemyKilled`.

Removing the dead last means every system in a step sees the same set of enemies.

## Entities and components

The specification allows either a minimal ECS or a simple component architecture. With hundreds of entities at most, the engine uses the simpler option:

- Entities are typed objects (`EnemyEntity`, `TowerEntity`, `ProjectileEntity`) composed of component objects (`Position`, `Health`, `Movement`, `Attack`).
- `World` stores them in per-kind arrays with an id index for O(1) lookup and swap-remove deletion.
- Systems iterate the arrays they need. No archetypes, queries or bitmasks.

If profiling later shows a need, the component interfaces can move into struct-of-arrays storage without changing system logic much.

## Movement

Enemies store only `distance` along a precomputed `Path`. Each step adds `speed × dt` and samples the position, so movement is exact, frame-rate independent and cheap. `pathIndex` is the current segment and doubles as a search hint.

## Combat

- Targeting is "first": the enemy in range that has travelled furthest. It is a linear scan; a spatial grid can replace it if enemy counts grow.
- Armor reduces damage by `armor / (100 + armor)`, so damage never reaches zero.
- Damage is applied when a projectile lands, not when it is fired. A projectile whose target dies keeps flying to the last known position and disappears without dealing damage.

## Memory

- Projectiles are pooled in `ProjectileSystem`; a pooled object gets a new id on each shot.
- The renderer keeps a `ViewPool` per entity kind, so sprites are reused instead of created each frame.
- Textures are generated once in `TextureManager` and shared by all sprites.
- Event payloads may reference pooled objects, so listeners must not keep them.

## Events

`World.events` is a typed `EventBus` with `enemySpawned`, `enemyKilled`, `enemyReachedBase`, `towerPlaced`, `projectileFired` and `projectileHit`. The UI bridge subscribes to the few events it needs and writes coarse values (game state, base health) into Zustand.
