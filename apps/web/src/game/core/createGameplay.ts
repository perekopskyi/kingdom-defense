import { DEFAULT_MAP, type MapConfig } from '../config/map';
import { ENEMIES } from '../config/enemies';
import { TOWERS } from '../config/towers';
import { MapSystem } from '../systems/MapSystem';
import { EnemySystem } from '../systems/EnemySystem';
import { TowerSystem } from '../systems/TowerSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { ProjectileSystem } from '../systems/ProjectileSystem';
import { HealthSystem } from '../systems/HealthSystem';
import { PrototypeSpawner } from '../systems/PrototypeSpawner';
import type { GameSystem } from './GameSystem';
import { World } from './World';

export interface Gameplay {
  readonly world: World;
  readonly map: MapSystem;
  readonly towers: TowerSystem;
  readonly enemies: EnemySystem;
  readonly projectiles: ProjectileSystem;
  /** Run in this order on every fixed step while a wave is playing. */
  readonly systems: GameSystem[];
}

export interface GameplayOptions {
  map?: MapConfig;
  /** Seconds between prototype spawns; `null` disables the spawner (useful in tests). */
  spawnInterval?: number | null;
}

/** Composition root for the simulation: builds the world and wires the systems together. */
export function createGameplay(options: GameplayOptions = {}): Gameplay {
  const world = new World();
  const map = new MapSystem(options.map ?? DEFAULT_MAP);
  const enemies = new EnemySystem(world, map.path, ENEMIES, map.cellSize);
  const towers = new TowerSystem(world, map, TOWERS);
  const projectiles = new ProjectileSystem(world);
  const combat = new CombatSystem(world, projectiles);
  const health = new HealthSystem(world);

  const spawnInterval = options.spawnInterval === undefined ? 1.2 : options.spawnInterval;
  const systems: GameSystem[] = [];
  if (spawnInterval !== null) systems.push(new PrototypeSpawner(enemies, 'basic', spawnInterval));
  // Order matters: move, then aim and fire, then resolve hits, then remove the dead.
  systems.push(enemies, combat, projectiles, health);

  return { world, map, towers, enemies, projectiles, systems };
}
