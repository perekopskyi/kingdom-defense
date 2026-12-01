export interface Attack {
  damage: number;
  /** Pixels. */
  range: number;
  attacksPerSecond: number;
  /** Seconds until the next shot is allowed. */
  cooldown: number;
  /** Pixels per second. */
  projectileSpeed: number;
  canTargetFlying: boolean;
}
