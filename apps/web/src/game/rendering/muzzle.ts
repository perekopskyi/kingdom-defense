import type { World } from '../core/World';
import type { ProjectileEntity } from '../entities/Entity';

/**
 * Towers are drawn taller than their cell, with the weapon near the top, while the
 * simulation fires from the cell centre. Projectiles are drawn this many world pixels
 * higher as they leave, fading to nothing over MUZZLE_FADE, so shots come out of the weapon.
 */
const MUZZLE_LIFT = 28;
const MUZZLE_FADE = 96;

/** World pixels to draw `projectile` above its simulated position. */
export function muzzleLift(projectile: ProjectileEntity, world: World): number {
  const tower = world.getTower(projectile.sourceTowerId);
  if (!tower) return 0;
  const travelled = Math.hypot(
    projectile.position.x - tower.position.x,
    projectile.position.y - tower.position.y,
  );
  return Math.round(MUZZLE_LIFT * Math.max(0, 1 - travelled / MUZZLE_FADE));
}
