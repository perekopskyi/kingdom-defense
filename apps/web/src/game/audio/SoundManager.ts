import type { World } from '../core/World';
import type { ProjectileVisual } from '../config/towers';

export type SoundName =
  | 'arrow'
  | 'cannonball'
  | 'bolt'
  | 'venom'
  | 'explosion'
  | 'hit'
  | 'death'
  | 'bossDeath'
  | 'baseHit'
  | 'build'
  | 'upgrade'
  | 'sell'
  | 'waveStart'
  | 'bossWave'
  | 'waveComplete'
  | 'victory'
  | 'defeat'
  | 'denied';

/** Where sounds are actually produced; WebAudio in the browser, a spy in tests. */
export interface SoundOutput {
  play(name: SoundName, volume: number): void;
}

/** Minimum milliseconds between two plays of the same sound, to avoid a wall of noise. */
const MIN_INTERVAL_MS: Partial<Record<SoundName, number>> = {
  arrow: 70,
  cannonball: 120,
  bolt: 90,
  venom: 90,
  hit: 60,
  explosion: 90,
  death: 50,
  baseHit: 120,
};

const SHOT: Readonly<Record<ProjectileVisual, SoundName>> = {
  arrow: 'arrow',
  cannonball: 'cannonball',
  bolt: 'bolt',
  venom: 'venom',
};

/** Decides which sound to play, how loud and how often. Knows nothing about WebAudio. */
export class SoundManager {
  private readonly lastPlayed = new Map<SoundName, number>();
  enabled = true;
  /** 0..1 master volume. */
  volume = 0.6;

  constructor(
    private readonly output: SoundOutput,
    private readonly now: () => number = () => performance.now(),
  ) {}

  play(name: SoundName, gain = 1): boolean {
    if (!this.enabled || this.volume <= 0) return false;
    const time = this.now();
    const minInterval = MIN_INTERVAL_MS[name] ?? 0;
    const last = this.lastPlayed.get(name);
    if (last !== undefined && time - last < minInterval) return false;
    this.lastPlayed.set(name, time);
    this.output.play(name, this.volume * gain);
    return true;
  }

  /** Plays sounds for simulation events. Returns an unsubscribe function. */
  attach(world: World): () => void {
    const { events } = world;
    const offs = [
      events.on('projectileFired', ({ projectile }) => this.play(SHOT[projectile.visual], 0.5)),
      events.on('projectileHit', ({ projectile }) => {
        if (projectile.splashRadius === 0) this.play('hit', 0.35);
      }),
      events.on('projectileExploded', () => this.play('explosion', 0.7)),
      events.on('enemyKilled', ({ enemy }) =>
        enemy.boss ? this.play('bossDeath') : this.play('death', 0.45),
      ),
      events.on('enemyReachedBase', () => this.play('baseHit', 0.9)),
      events.on('towerPlaced', () => this.play('build', 0.8)),
      events.on('towerUpgraded', () => this.play('upgrade', 0.8)),
      events.on('towerSold', () => this.play('sell', 0.8)),
      events.on('waveStarted', ({ boss }) => this.play(boss ? 'bossWave' : 'waveStart', 0.8)),
      events.on('waveCompleted', () => this.play('waveComplete', 0.8)),
    ];
    return () => offs.forEach((off) => off());
  }
}
