import type { Health } from '../components/Health';
import type { DamageType } from '../config/towers';

/**
 * Armor reduces physical damage by armor / (100 + armor): 50 armor blocks a third,
 * 100 armor blocks half. Magic ignores armor. Damage never drops to zero.
 */
export function calculateDamage(
  rawDamage: number,
  armor: number,
  type: DamageType = 'physical',
): number {
  if (rawDamage <= 0) return 0;
  if (type === 'magic') return rawDamage;
  return (rawDamage * 100) / (100 + Math.max(0, armor));
}

/** Applies damage to `health` and returns the amount actually dealt. */
export function applyDamage(
  health: Health,
  rawDamage: number,
  type: DamageType = 'physical',
): number {
  if (health.current <= 0) return 0;
  const dealt = Math.min(health.current, calculateDamage(rawDamage, health.armor, type));
  health.current -= dealt;
  return dealt;
}
