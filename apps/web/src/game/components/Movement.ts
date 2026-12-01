/** Movement along the map path. Position is derived from `distance`. */
export interface Movement {
  /** Pixels per second. */
  speed: number;
  /** Pixels travelled from the spawn point. */
  distance: number;
  /** Index of the path segment the entity is on. */
  pathIndex: number;
}
