export interface Health {
  current: number;
  max: number;
  /** Flat armor value; see `calculateDamage` for how it reduces damage. */
  armor: number;
}

export function isAlive(health: Health): boolean {
  return health.current > 0;
}
