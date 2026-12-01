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
    }
  });
});
