/** Damage over time. Re-applying refreshes the duration and keeps the stronger dose. */
export interface PoisonEffect {
  damagePerSecond: number;
  /** Seconds left; 0 means not poisoned. */
  remaining: number;
}
