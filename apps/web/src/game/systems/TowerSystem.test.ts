import { describe, expect, it, vi } from 'vitest';
import { TOWERS } from '../config/towers';
import { createTestGameplay } from '../testing/fixtures';

describe('TowerSystem', () => {
  it('places a tower, charges its cost and converts stats to pixels', () => {
    const { world, towers, map, economy } = createTestGameplay();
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
    expect(economy.gold).toBe(1000 - stats.cost);
    expect(map.occupantAt({ col: 2, row: 0 })).toBe(result.tower.id);
    expect(onPlaced).toHaveBeenCalledOnce();
  });

  it.each([
    [{ col: 2, row: 1 }, 'path'],
    [{ col: 10, row: 0 }, 'out-of-bounds'],
    [{ col: -1, row: 0 }, 'out-of-bounds'],
  ] as const)('rejects %o with reason %s', (cell, reason) => {
    const { towers, world, economy } = createTestGameplay();
    expect(towers.place('archer', cell)).toEqual({ ok: false, reason });
    expect(world.towers).toHaveLength(0);
    expect(economy.gold).toBe(1000);
  });

  it('rejects an occupied cell and a tower the player cannot afford', () => {
    const { towers } = createTestGameplay({ economy: { startingGold: 60 } });
    towers.place('archer', { col: 2, row: 0 });
    expect(towers.place('archer', { col: 2, row: 0 })).toEqual({ ok: false, reason: 'occupied' });
    expect(towers.place('archer', { col: 3, row: 0 })).toEqual({
      ok: false,
      reason: 'insufficient-gold',
    });
  });

  it('upgrades through every level and then stops', () => {
    const { towers, economy } = createTestGameplay();
    const placed = towers.place('cannon', { col: 2, row: 0 });
    if (!placed.ok) throw new Error('placement failed');
    const tower = placed.tower;
    const level2 = TOWERS.cannon.levels[1];

    expect(towers.upgradeCost(tower)).toBe(level2!.cost);
    expect(towers.upgrade(tower.id).ok).toBe(true);
    expect(tower.level).toBe(2);
    expect(tower.attack.damage).toBe(level2!.damage);
    expect(tower.attack.splashRadius).toBe(level2!.splashRadius! * 10);

    towers.upgrade(tower.id);
    expect(tower.level).toBe(3);
    expect(towers.upgradeCost(tower)).toBeNull();
    expect(towers.upgrade(tower.id)).toEqual({ ok: false, reason: 'max-level' });
    expect(tower.totalSpent).toBe(TOWERS.cannon.levels.reduce((sum, l) => sum + l.cost, 0));
    expect(economy.gold).toBe(1000 - tower.totalSpent);
  });

  it('refuses an upgrade the player cannot afford', () => {
    const { towers } = createTestGameplay({ economy: { startingGold: 60 } });
    const placed = towers.place('archer', { col: 2, row: 0 });
    if (!placed.ok) throw new Error('placement failed');
    expect(towers.upgrade(placed.tower.id)).toEqual({ ok: false, reason: 'insufficient-gold' });
    expect(placed.tower.level).toBe(1);
  });

  it('sells a tower for a share of everything spent and frees the cell', () => {
    const { towers, economy, map, world } = createTestGameplay();
    const placed = towers.place('archer', { col: 2, row: 0 });
    if (!placed.ok) throw new Error('placement failed');
    towers.upgrade(placed.tower.id);
    const spent = placed.tower.totalSpent;
    const goldBefore = economy.gold;

    const result = towers.sell(placed.tower.id);

    expect(result).toEqual({ ok: true, refund: Math.floor(spent * 0.7) });
    expect(economy.gold).toBe(goldBefore + Math.floor(spent * 0.7));
    expect(map.isBuildable({ col: 2, row: 0 })).toBe(true);
    expect(world.towers).toHaveLength(0);
    expect(towers.sell(placed.tower.id)).toEqual({ ok: false, reason: 'not-found' });
  });

  it('describes a tower for the UI', () => {
    const { towers } = createTestGameplay();
    const placed = towers.place('mage', { col: 2, row: 0 });
    if (!placed.ok) throw new Error('placement failed');
    expect(towers.info(placed.tower.id)).toEqual({
      id: placed.tower.id,
      type: 'mage',
      name: TOWERS.mage.name,
      level: 1,
      maxLevel: 3,
      damage: TOWERS.mage.levels[0].damage,
      range: TOWERS.mage.levels[0].range,
      attacksPerSecond: TOWERS.mage.levels[0].attacksPerSecond,
      upgradeCost: TOWERS.mage.levels[1]!.cost,
      sellValue: Math.floor(TOWERS.mage.levels[0].cost * 0.7),
    });
    expect(towers.info(-1)).toBeNull();
  });
});
