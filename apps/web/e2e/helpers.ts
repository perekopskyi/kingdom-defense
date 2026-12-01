import { expect, type Page } from '@playwright/test';
import type { DevHooks } from '../src/app/devHooks';

type Cell = { col: number; row: number };

/** Calls a read-only probe exposed by the dev build on `window.__KD__`. */
export async function probe<K extends keyof DevHooks>(
  page: Page,
  key: K,
  ...args: Parameters<DevHooks[K]>
): Promise<ReturnType<DevHooks[K]>> {
  return page.evaluate(
    ([k, a]) => {
      const hooks = window.__KD__;
      if (!hooks) throw new Error('Dev hooks are not installed');
      return (hooks[k as keyof DevHooks] as (...p: unknown[]) => unknown)(...(a as unknown[]));
    },
    [key, args] as const,
  ) as Promise<ReturnType<DevHooks[K]>>;
}

export async function openGame(page: Page, query = ''): Promise<void> {
  await page.goto(`/${query}`);
  await expect(page.getByRole('heading', { name: 'Kingdom Defense' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!window.__KD__)).toBe(true);
}

export async function startGame(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect.poll(() => probe(page, 'state')).toBe('PREPARING');
}

/** A real mouse click on the canvas at the centre of a grid cell. */
export async function clickCell(page: Page, cell: Cell): Promise<void> {
  const point = await probe(page, 'cellToClient', cell);
  await page.mouse.click(point.x, point.y);
}

export async function build(page: Page, tower: string, cell: Cell): Promise<void> {
  await page.getByRole('button', { name: new RegExp(`^\\d\\s*${tower}`) }).click();
  await clickCell(page, cell);
  await page.keyboard.press('Escape');
}
