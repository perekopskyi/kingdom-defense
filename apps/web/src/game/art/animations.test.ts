import { describe, expect, it } from 'vitest';
import { ANIMATIONS, ENEMY_ART } from './animations';
import { PIXEL_SCALE } from './palette';
import { packAtlas } from './pixelArt';

describe('game animations', () => {
  it('decode and fit in one atlas', () => {
    const atlas = packAtlas(ANIMATIONS, PIXEL_SCALE);
    expect(atlas.width).toBeLessThanOrEqual(2048);
    expect(atlas.height).toBeLessThanOrEqual(2048);
  });

  it('give every pixel-art enemy a walk cycle and a death', () => {
    for (const art of Object.values(ENEMY_ART)) {
      expect(ANIMATIONS[art.walk].frames.length).toBeGreaterThanOrEqual(2);
      expect(ANIMATIONS[art.death].frames.length).toBeGreaterThanOrEqual(2);
      expect(ANIMATIONS[art.death].width).toBe(ANIMATIONS[art.walk].width);
      expect(art.stride).toBeGreaterThan(0);
      expect(art.deathFrameSeconds).toBeGreaterThan(0);
      expect(art.hover ?? 0).toBeGreaterThanOrEqual(0);
      expect(art.shadowScale ?? 1).toBeGreaterThan(0);
    }
  });

  it('flash each walk frame with a silhouette of the same size', () => {
    for (const art of Object.values(ENEMY_ART)) {
      const walk = ANIMATIONS[art.walk];
      const flash = ANIMATIONS[art.flash];
      expect(flash.frames.length).toBe(walk.frames.length);
      expect([flash.width, flash.height]).toEqual([walk.width, walk.height]);
    }
  });

  it('give castle strikes the walk size and a lift per frame', () => {
    for (const art of Object.values(ENEMY_ART)) {
      if (!art.strike) continue;
      const strike = ANIMATIONS[art.strike];
      expect([strike.width, strike.height]).toEqual([
        ANIMATIONS[art.walk].width,
        ANIMATIONS[art.walk].height,
      ]);
      expect(art.strikeLift ?? []).toHaveLength(strike.frames.length);
    }
  });
});
