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

1. `WaveSystem` spawns enemies from the wave timeline and detects a cleared wave.
2. `EnemySystem` moves enemies along the path; enemies at the end damage the base.
3. `CombatSystem` validates or picks targets and fires when the cooldown allows.
4. `ProjectileSystem` moves projectiles and applies damage, splash and poison on impact.
5. `StatusEffectSystem` ticks poison.
6. `HealthSystem` removes dead enemies and emits `enemyKilled`.

Removing the dead last means every system in a step sees the same set of enemies. A wave counts as cleared on the step after its last enemy is removed.

## Game flow

`GameEngine` owns the rules that span systems:

- `startGame()` resets the gameplay (world, occupied cells, waves, gold) and enters `PREPARING`. It works from `MENU`, `VICTORY` and `DEFEAT`.
- `startWave()` starts the next wave and enters `PLAYING`. Systems only run in `PLAYING`.
- After each step: base health at zero means `DEFEAT`; a cleared last wave means `VICTORY`; any other cleared wave means `WAVE_COMPLETED`, which returns to `PREPARING` after a short pause.
- Building, upgrading and selling are allowed in `PREPARING`, `PLAYING` and `WAVE_COMPLETED`.

## Economy

`EconomySystem` is the only place gold changes. It earns from `enemyKilled` and `waveCompleted` events; `TowerSystem` spends through it for builds and upgrades and refunds `sellRefundRatio` of everything spent on a sold tower.

## UI bridge

`app/GameController.ts` turns UI intents (buttons, keys, canvas clicks) into engine commands and turns engine events into Zustand updates. React components select single fields from the store, so a gold change re-renders only the gold counter and the tower buttons.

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
- Physical damage is reduced by armor: `armor / (100 + armor)` is blocked, so damage never reaches zero. Magic (Mage) and poison ignore armor.
- Damage is applied when a projectile lands, not when it is fired. A projectile whose target dies keeps flying to the last known position; single-target shots then vanish, splash shells still explode.
- Splash (Cannon) hits every ground enemy in the radius. Multi-target (Mage) fires one projectile at each of the N enemies furthest along.
- Poison refreshes rather than stacks: the stronger dose and the longer duration win.
- Flying enemies can only be targeted by towers with `canTargetFlying` (Archer, Mage) and ignore splash.

## Memory

- Projectiles are pooled in `ProjectileSystem`; a pooled object gets a new id on each shot.
- The renderer keeps a `ViewPool` per entity kind, so sprites are reused instead of created each frame.
- Textures are generated once in `TextureManager` and shared by all sprites.
- Event payloads may reference pooled objects, so listeners must not keep them.

## Events

`World.events` is a typed `EventBus`. Simulation events cover spawning, kills, the base, towers (placed, upgraded, sold), projectiles (fired, hit, exploded), gold, and waves (started, completed). Phase 4 effects (GSAP, particles, sound) will subscribe to the same events.

## Visual effects

Effects only read simulation events; nothing in `game/core` or `game/systems` knows they exist.

- `AnimationManager` owns every in-world GSAP tween on a private, paused root timeline that the renderer advances with real elapsed time. Game pause freezes effects, tests drive time with `update(dt)`, and `killTweensOf` runs whenever a pooled view is released, so no tween outlives its entity.
- `EffectsRenderer` maps events to effects: build bounce and dust, upgrade pulse and sparkles, tower recoil on each shot, hit sparks, floating damage and gold numbers, explosion shockwaves, enemy death (a pooled "ghost" sprite that spins and fades), boss arrival and base hits with screen shake.
- `ParticleSystem` is plain logic over a minimal sprite interface: ballistic particles updated each frame from a capped pool (500). One GSAP tween per particle would cost far more.
- Rings, ghosts and floating texts come from capped `Pool`s; when a pool is empty the effect is skipped rather than allocated.
- Enemies have procedural sprite animation (walk bob, wing flap, boss sway) driven by render time.

## Sound

`SoundManager` decides what to play, how loud and how often (per-sound throttling), and listens to the same events. `WebAudioOutput` synthesises every sound with oscillators and filtered noise, so the game ships with no audio files; its `AudioContext` is created on the first sound after a user gesture. Sound on/off and volume live in `settingsStore` and persist to `localStorage`.

## React animations

UI transitions use GSAP through `useGsap`, which scopes animations to a component with `gsap.context` and reverts them on unmount, so StrictMode re-runs never leave an element half-animated. Animations are skipped when the player prefers reduced motion.
