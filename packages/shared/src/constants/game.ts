export const TOTAL_WAVES = 10;

/** Base health at the start of a game. */
export const MAX_BASE_HEALTH = 20;

/**
 * Enemies spawned in each wave, in order. Mirrors the client wave config; a test in the web app
 * fails if they drift apart. The server uses it to bound kill counts.
 */
export const ENEMIES_PER_WAVE: readonly number[] = [8, 15, 20, 15, 18, 20, 14, 32, 30, 23];

export const TOTAL_ENEMIES = ENEMIES_PER_WAVE.reduce((sum, count) => sum + count, 0);

/** The shortest a wave can realistically take, in seconds; used to reject impossible results. */
export const MIN_SECONDS_PER_WAVE = 8;

/** Maps the server accepts sessions for. */
export const MAP_IDS = ['meadow'] as const;
export type MapId = (typeof MAP_IDS)[number];
export const DEFAULT_MAP_ID: MapId = 'meadow';
