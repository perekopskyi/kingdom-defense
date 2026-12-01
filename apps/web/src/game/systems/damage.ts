import type { Health } from '../components/Health';

/**
 * Armor reduces damage by armor / (100 + armor): 50 armor blocks a third,
 * 100 armor blocks half. Damage never drops to zero.
 */
export function calculateDamage(rawDamage: number, armor: number): number {
  if (rawDamage <= 0) return 0;
  return (rawDamage * 100) / (100 + Math.max(0, armor));
}

/** Applies damage to `health` and returns the amount actually dealt. */
export function applyDamage(health: Health, rawDamage: number): number {
  if (health.current <= 0) return 0;
  const dealt = Math.min(health.current, calculateDamage(rawDamage, health.armor));
  health.current -= dealt;
  return dealt;
}
