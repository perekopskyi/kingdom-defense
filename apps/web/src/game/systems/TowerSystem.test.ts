import { describe, expect, it, vi } from 'vitest';
import { TOWERS } from '../config/towers';
import { createTestGameplay } from '../testing/fixtures';

describe('TowerSystem', () => {
  it('places a tower on a buildable cell with level 1 stats in pixels', () => {
    const { world, towers, map } = createTestGameplay();
    const onPlaced = vi.fn();
    world.events.on('towerPlaced', onPlaced);

    const result = towers.place('archer', { col: 2, row: 0 });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const stats = TOWERS.archer.levels[0];
    expect(result.tower.position).toEqual({ x: 25, y: 5 });
    expect(result.tower.level).toBe(1);
    expect(result.tower.attack.range).toBe(stats.range * map.cellSize);
    expect(result.tower.attack.damage).toBe(stats.damage);
    expect(map.occupantAt({ col: 2, row: 0 })).toBe(result.tower.id);
    expect(world.towers).toEqual([result.tower]);
    expect(onPlaced).toHaveBeenCalledOnce();
  });

  it.each([
    [{ col: 2, row: 1 }, 'path'],
    [{ col: 10, row: 0 }, 'out-of-bounds'],
    [{ col: -1, row: 0 }, 'out-of-bounds'],
  ] as const)('rejects %o with reason %s', (cell, reason) => {
    const { towers, world } = createTestGameplay();
    expect(towers.place('archer', cell)).toEqual({ ok: false, reason });
    expect(world.towers).toHaveLength(0);
  });

  it('rejects an occupied cell', () => {
    const { towers } = createTestGameplay();
    towers.place('archer', { col: 2, row: 0 });
    expect(towers.place('archer', { col: 2, row: 0 })).toEqual({ ok: false, reason: 'occupied' });
  });
});
