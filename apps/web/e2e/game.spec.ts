import { expect, test } from '@playwright/test';
import { build, clickCell, openGame, probe, startGame } from './helpers';

// Cells next to the first bend of the default map's road.
const NEAR_ROAD = [
  { col: 4, row: 3 },
  { col: 6, row: 3 },
  { col: 6, row: 5 },
];
const ROAD = { col: 2, row: 2 };

test('build, fight a wave, earn gold, upgrade and win', async ({ page }) => {
  // A long countdown, so the second wave waits for the click below.
  await openGame(page, '?waves=short&speed=4&nextWave=600');
  await startGame(page);
  await expect(page.getByTestId('gold')).toContainText('220');

  await build(page, 'Archer', NEAR_ROAD[0]!);
  await build(page, 'Archer', NEAR_ROAD[1]!);
  await expect.poll(() => probe(page, 'towers')).toHaveLength(2);
  await expect(page.getByTestId('gold')).toContainText('120');

  await page.getByRole('button', { name: 'Start first wave' }).click();
  await expect(page.getByTestId('wave')).toContainText('Wave 1/2');
  await expect(page.getByRole('button', { name: 'Next wave' })).toBeDisabled();
  await expect(page.getByRole('status').filter({ hasText: 'Wave 1 cleared' })).toBeVisible();
  // 3 kills × 5 gold + 20 bonus.
  expect(await probe(page, 'gold')).toBe(120 + 15 + 20);
  await expect.poll(() => probe(page, 'state')).toBe('PREPARING');
  await expect(page.getByRole('button', { name: 'Next wave' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Next wave' })).toContainText(/\(\d+\)/);

  await clickCell(page, NEAR_ROAD[0]!);
  const panel = page.getByRole('complementary', { name: 'Selected tower' });
  await expect(panel).toContainText('Level 1/3');
  await panel.getByRole('button', { name: /Upgrade/ }).click();
  await expect(panel).toContainText('Level 2/3');
  expect((await probe(page, 'towers')).find((t) => t.col === 4)?.level).toBe(2);

  await page.getByRole('button', { name: 'Next wave' }).click();
  await expect(page.getByRole('heading', { name: 'Victory!' })).toBeVisible();
  expect(await probe(page, 'baseHealth')).toBe(20);
});

test('an undefended base falls and the game can restart', async ({ page }) => {
  await openGame(page, '?waves=short&baseHealth=1&speed=8');
  await startGame(page);
  await page.getByRole('button', { name: 'Start first wave' }).click();
  await expect(page.getByRole('heading', { name: 'Defeat' })).toBeVisible();

  await page.getByRole('button', { name: 'Play again' }).click();
  await expect.poll(() => probe(page, 'state')).toBe('PREPARING');
  expect(await probe(page, 'baseHealth')).toBe(1);
  expect(await probe(page, 'towers')).toHaveLength(0);
});

test('cannot build on the road or without enough gold', async ({ page }) => {
  await openGame(page, '?waves=short');
  await startGame(page);
  await page.getByRole('button', { name: /^\d\s*Archer/ }).click();
  await clickCell(page, ROAD);
  expect(await probe(page, 'towers')).toHaveLength(0);

  for (const cell of NEAR_ROAD) await clickCell(page, cell);
  await page.keyboard.press('Escape');
  expect(await probe(page, 'towers')).toHaveLength(3);
  expect(await probe(page, 'gold')).toBe(70);
  await expect(page.getByRole('button', { name: /^\d\s*Mage/ })).toBeDisabled();
});

test('pause and resume', async ({ page }) => {
  await openGame(page, '?waves=short');
  await startGame(page);
  await page.getByRole('button', { name: 'Start first wave' }).click();
  await page.keyboard.press('p');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  expect(await probe(page, 'state')).toBe('PAUSED');
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeHidden();
  expect(await probe(page, 'state')).toBe('PLAYING');
});
