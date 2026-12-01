import { DEFAULT_MAP, type MapConfig } from '../config/map';
import { ENEMIES } from '../config/enemies';
import { TOWERS } from '../config/towers';
import { WAVES, type WaveConfig } from '../config/waves';
import { ECONOMY, type EconomyConfig } from '../config/economy';
import { MapSystem } from '../systems/MapSystem';
import { EnemySystem } from '../systems/EnemySystem';
import { TowerSystem } from '../systems/TowerSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { ProjectileSystem } from '../systems/ProjectileSystem';
import { StatusEffectSystem } from '../systems/StatusEffectSystem';
import { HealthSystem } from '../systems/HealthSystem';
import { WaveSystem } from '../systems/WaveSystem';
import { EconomySystem } from '../systems/EconomySystem';
import type { GameSystem } from './GameSystem';
import { World } from './World';

export interface Gameplay {
  readonly world: World;
  readonly map: MapSystem;
  readonly economy: EconomySystem;
  readonly waves: WaveSystem;
  readonly towers: TowerSystem;
  readonly enemies: EnemySystem;
  readonly projectiles: ProjectileSystem;
  /** Run in this order on every fixed step while a wave is playing. */
  readonly systems: GameSystem[];
  /** Restores the state of a brand-new game. */
  reset(): void;
}

export interface GameplayOptions {
  map?: MapConfig;
  waves?: readonly WaveConfig[];
  economy?: Partial<EconomyConfig>;
}

/** Composition root for the simulation: builds the world and wires the systems together. */
export function createGameplay(options: GameplayOptions = {}): Gameplay {
  const economyConfig: EconomyConfig = { ...ECONOMY, ...options.economy };
  const world = new World(economyConfig.baseHealth);
  const map = new MapSystem(options.map ?? DEFAULT_MAP);
  const economy = new EconomySystem(world, economyConfig);
  const enemies = new EnemySystem(world, map.path, ENEMIES, map.cellSize);
  const waves = new WaveSystem(world, enemies, options.waves ?? WAVES, ENEMIES);
  const towers = new TowerSystem(world, map, economy, TOWERS);
  const projectiles = new ProjectileSystem(world);
  const combat = new CombatSystem(world, projectiles);
  const statusEffects = new StatusEffectSystem(world);
  const health = new HealthSystem(world);

  // Order matters: spawn, move, aim and fire, resolve hits, tick poison, remove the dead.
  // WaveSystem runs first and checks for a cleared wave on the following step,
  // after the dead have been removed.
  const systems: GameSystem[] = [waves, enemies, combat, projectiles, statusEffects, health];

  return {
    world,
    map,
    economy,
    waves,
    towers,
    enemies,
    projectiles,
    systems,
    reset() {
      world.reset();
      map.clearOccupied();
      waves.reset();
      economy.reset();
    },
  };
}
