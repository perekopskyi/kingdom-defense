import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';
import type { WaveConfig } from '../config/waves';
import type { EnemyConfig, EnemyType } from '../config/enemies';
import type { EnemySystem } from './EnemySystem';

interface ScheduledSpawn {
  readonly time: number;
  readonly enemy: EnemyType;
}

export type WavePhase = 'idle' | 'spawning' | 'clearing' | 'cleared';

/**
 * Turns wave configs into a spawn timeline and detects when a wave is cleared:
 * every enemy has spawned and none are left alive.
 */
export class WaveSystem implements GameSystem {
  private index = -1;
  private schedule: ScheduledSpawn[] = [];
  private cursor = 0;
  private elapsed = 0;
  private wavePhase: WavePhase = 'idle';

  constructor(
    private readonly world: World,
    private readonly enemies: EnemySystem,
    private readonly waves: readonly WaveConfig[],
    private readonly enemyConfigs: Readonly<Record<EnemyType, EnemyConfig>>,
  ) {
    if (waves.length === 0) throw new Error('At least one wave is required');
  }

  get totalWaves(): number {
    return this.waves.length;
  }

  /** 1-based number of the current (or last finished) wave; 0 before the first. */
  get currentWave(): number {
    return this.index + 1;
  }

  get phase(): WavePhase {
    return this.wavePhase;
  }

  get isLastWave(): boolean {
    return this.index === this.waves.length - 1;
  }

  get hasNextWave(): boolean {
    return this.index < this.waves.length - 1;
  }

  /** Enemies still to spawn in the current wave. */
  get remainingSpawns(): number {
    return this.schedule.length - this.cursor;
  }

  startNextWave(): void {
    if (this.wavePhase === 'spawning' || this.wavePhase === 'clearing') {
      throw new Error('Current wave is still running');
    }
    if (!this.hasNextWave) throw new Error('No waves left');
    this.index += 1;
    const wave = this.waves[this.index]!;
    this.schedule = buildSchedule(wave);
    this.cursor = 0;
    this.elapsed = 0;
    this.wavePhase = 'spawning';
    this.world.events.emit('waveStarted', {
      wave: this.currentWave,
      totalWaves: this.totalWaves,
      boss: wave.groups.some((group) => this.enemyConfigs[group.enemy].boss),
    });
  }

  update(dt: number): void {
    if (this.wavePhase !== 'spawning' && this.wavePhase !== 'clearing') return;
    const wave = this.waves[this.index]!;
    this.elapsed += dt;

    while (this.cursor < this.schedule.length && this.schedule[this.cursor]!.time <= this.elapsed) {
      const spawn = this.schedule[this.cursor]!;
      this.enemies.spawn(spawn.enemy, wave.healthMultiplier);
      this.cursor += 1;
    }
    if (this.cursor === this.schedule.length) this.wavePhase = 'clearing';

    if (this.wavePhase === 'clearing' && this.world.enemies.length === 0) {
      this.wavePhase = 'cleared';
      this.world.events.emit('waveCompleted', {
        wave: this.currentWave,
        totalWaves: this.totalWaves,
        bonusGold: wave.bonusGold,
      });
    }
  }

  reset(): void {
    this.index = -1;
    this.schedule = [];
    this.cursor = 0;
    this.elapsed = 0;
    this.wavePhase = 'idle';
  }
}

export function buildSchedule(wave: WaveConfig): ScheduledSpawn[] {
  const schedule: ScheduledSpawn[] = [];
  for (const group of wave.groups) {
    const start = group.delay ?? 0;
    for (let i = 0; i < group.count; i++) {
      schedule.push({ time: start + i * group.interval, enemy: group.enemy });
    }
  }
  // Stable sort keeps group order for spawns at the same instant.
  return schedule.sort((a, b) => a.time - b.time);
}
