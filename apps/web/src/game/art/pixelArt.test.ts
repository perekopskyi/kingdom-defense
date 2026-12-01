import { describe, expect, it } from 'vitest';
import { decodeAnimation, decodeFrame, packAtlas } from './pixelArt';

const PALETTE = { r: 0xff0000, g: 0x00ff00 };

function pixel(data: Uint8ClampedArray, width: number, x: number, y: number): number[] {
  const i = (y * width + x) * 4;
  return [...data.subarray(i, i + 4)];
}

describe('decodeFrame', () => {
  it('decodes palette characters to RGBA and leaves dots transparent', () => {
    const { width, height, frames } = decodeFrame(['r.', '.g'], PALETTE);
    expect([width, height]).toEqual([2, 2]);
    expect(pixel(frames[0]!, 2, 0, 0)).toEqual([255, 0, 0, 255]);
    expect(pixel(frames[0]!, 2, 1, 0)).toEqual([0, 0, 0, 0]);
    expect(pixel(frames[0]!, 2, 1, 1)).toEqual([0, 255, 0, 255]);
  });

  it('rejects rows of different length', () => {
    expect(() => decodeFrame(['rr', 'r'], PALETTE, 'goblin')).toThrow(
      'goblin: row 1 is 1 wide, expected 2',
    );
  });

  it('rejects characters missing from the palette', () => {
    expect(() => decodeFrame(['rx'], PALETTE)).toThrow(
      "unknown palette character 'x' at row 0, column 1",
    );
  });

  it('finds the first opaque row', () => {
    expect(decodeFrame(['..', '.r', 'g.'], PALETTE).opaqueTop).toBe(1);
    expect(decodeFrame(['..'], PALETTE).opaqueTop).toBe(1);
    expect(
      decodeAnimation(
        [
          ['..', 'r.'],
          ['g.', '..'],
        ],
        PALETTE,
      ).opaqueTop,
    ).toBe(0);
  });

  it('rejects empty frames', () => {
    expect(() => decodeFrame([], PALETTE)).toThrow('no rows');
  });
});

describe('decodeAnimation', () => {
  it('rejects frames of different size', () => {
    expect(() => decodeAnimation([['rr'], ['r']], PALETTE, 'walk')).toThrow(
      'walk: frame 1 is 1x1, expected 2x1',
    );
  });

  it('rejects an animation without frames', () => {
    expect(() => decodeAnimation([], PALETTE)).toThrow('no frames');
  });
});

describe('packAtlas', () => {
  it('upscales every art pixel to a scale x scale block', () => {
    const atlas = packAtlas({ dot: decodeAnimation([['r.']], PALETTE) }, 3);
    const [rect] = atlas.frames.dot;
    expect(rect).toMatchObject({ width: 6, height: 3 });
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        expect(pixel(atlas.pixels, atlas.width, rect!.x + dx, rect!.y + dy)).toEqual([
          255, 0, 0, 255,
        ]);
        expect(pixel(atlas.pixels, atlas.width, rect!.x + 3 + dx, rect!.y + dy)[3]).toBe(0);
      }
    }
  });

  it('lists frames in order and never overlaps them', () => {
    const atlas = packAtlas(
      {
        walk: decodeAnimation(
          [
            ['rr', 'rr'],
            ['gg', 'gg'],
            ['rg', 'gr'],
          ],
          PALETTE,
        ),
        idle: decodeAnimation([['g']], PALETTE),
      },
      4,
      24,
    );
    expect(atlas.frames.walk).toHaveLength(3);
    expect(atlas.frames.idle).toHaveLength(1);
    const rects = [...atlas.frames.walk, ...atlas.frames.idle];
    for (const [i, a] of rects.entries()) {
      expect(a.x + a.width).toBeLessThanOrEqual(atlas.width);
      expect(a.y + a.height).toBeLessThanOrEqual(atlas.height);
      for (const b of rects.slice(i + 1)) {
        const apart =
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y;
        expect(apart).toBe(true);
      }
    }
    const second = atlas.frames.walk[1]!;
    expect(pixel(atlas.pixels, atlas.width, second.x, second.y)).toEqual([0, 255, 0, 255]);
  });

  it('rejects a frame wider than the atlas', () => {
    expect(() => packAtlas({ wide: decodeAnimation([['rrrr']], PALETTE) }, 4, 8)).toThrow(
      'wider than the atlas',
    );
  });
});
