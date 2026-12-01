import { describe, expect, it } from 'vitest';
import {
  mirror,
  overlay,
  patch,
  rotate,
  scale2,
  shift,
  silhouette,
  squash,
  stack,
} from './compose';

describe('compose', () => {
  it('stacks row blocks', () => {
    expect(stack(['ab'], ['cd', 'ef'])).toEqual(['ab', 'cd', 'ef']);
  });

  it('patches text into a row without touching the original', () => {
    const rows = ['....', '....'];
    expect(patch(rows, 1, 1, 'kk')).toEqual(['....', '.kk.']);
    expect(rows).toEqual(['....', '....']);
  });

  it('rejects a patch that does not fit', () => {
    expect(() => patch(['...'], 0, 2, 'kk')).toThrow('does not fit');
    expect(() => patch(['...'], 3, 0, 'k')).toThrow('no row 3');
  });

  it('shifts up and down keeping the size', () => {
    expect(shift(['a.', 'b.', 'c.'], 1)).toEqual(['b.', 'c.', '..']);
    expect(shift(['a.', 'b.', 'c.'], -1)).toEqual(['..', 'a.', 'b.']);
    expect(shift(['a.', 'b.'], 0)).toEqual(['a.', 'b.']);
  });

  it('mirrors left to right', () => {
    expect(mirror(['ab.', 'c..'])).toEqual(['.ba', '..c']);
  });

  it('squashes towards the bottom edge', () => {
    expect(squash(['a', 'b', 'c', 'd'], 2)).toEqual(['.', '.', 'b', 'd']);
    expect(squash(['a', 'b'], 2)).toEqual(['a', 'b']);
    expect(() => squash(['a'], 0)).toThrow('invalid height');
  });

  it('doubles the art', () => {
    expect(scale2(['ab', '.c'])).toEqual(['aabb', 'aabb', '..cc', '..cc']);
  });

  it('overlays art, letting transparent pixels through', () => {
    expect(overlay(['aaa', 'aaa', 'aaa'], ['b.', '.b'], 1, 1)).toEqual(['aaa', 'aba', 'aab']);
    expect(() => overlay(['aa'], ['bbb'])).toThrow('does not fit');
  });

  it('turns art into a white silhouette that keeps its outline', () => {
    expect(silhouette(['.kGk.', 'krrek'])).toEqual(['.kwk.', 'kwwwk']);
  });

  it('rotates a quarter turn clockwise', () => {
    expect(rotate(['ab', 'cd', 'ef'])).toEqual(['eca', 'fdb']);
    expect(rotate(rotate(rotate(rotate(['ab', 'cd']))))).toEqual(['ab', 'cd']);
  });
});
