import type { DamageType, PoisonStats, ProjectileVisual } from '../config/towers';

export interface Attack {
  damage: number;
  damageType: DamageType;
  /** Pixels. */
  range: number;
  attacksPerSecond: number;
  /** Seconds until the next shot is allowed. */
  cooldown: number;
  /** Pixels per second. */
  projectileSpeed: number;
  projectile: ProjectileVisual;
  canTargetFlying: boolean;
  /** Pixels; 0 means single target. */
  splashRadius: number;
  /** Enemies hit per attack. */
  targets: number;
  poison: PoisonStats | null;
}
