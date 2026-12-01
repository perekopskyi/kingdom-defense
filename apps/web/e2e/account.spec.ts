import { expect, test } from '@playwright/test';
import { openGame, startGame } from './helpers';

test('a signed-in player’s result is saved and appears on the leaderboard', async ({ page }) => {
  const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  const username = `e2e_${id}`.slice(0, 20);

  await openGame(page, '?waves=short&baseHealth=1&speed=8');
  await page.getByRole('button', { name: 'Sign in' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'No account yet? Create one' }).click();
  await dialog.getByLabel('Email').fill(`${username}@example.test`);
  await dialog.getByLabel('Username').fill(username);
  await dialog.getByLabel('Password').fill('e2e-password-123');
  await dialog.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(`Signed in as ${username}`)).toBeVisible();

  await startGame(page);
  await page.getByRole('button', { name: 'Start first wave' }).click();
  await expect(page.getByRole('heading', { name: 'Defeat' })).toBeVisible();
  await expect(page.getByText('Score saved: 0')).toBeVisible();

  await page.getByRole('button', { name: 'Main menu' }).click();
  await page.getByRole('button', { name: 'Leaderboard' }).click();
  const board = page.getByRole('dialog', { name: 'Leaderboard' });
  await expect(board.getByRole('row', { name: new RegExp(username) })).toBeVisible();
  await expect(board.getByText('Games')).toBeVisible();
});

test('wrong credentials show an error and keep the player signed out', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Email').fill('nobody@example.test');
  await dialog.getByLabel('Password').fill('definitely-wrong');
  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Invalid email or password');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await startGame(page);
});
