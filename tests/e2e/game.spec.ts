import { expect, test } from '@playwright/test';

test('full game route loads without adding Phaser to the homepage', async ({ page }) => {
  await page.goto('/game');
  await expect(page.locator('[data-pixel-game]')).toBeVisible();
  await expect(page.locator('[data-game-mount] canvas')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to portfolio' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('full game starts and accepts desktop rally controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game?seed=7');
  const game = page.locator('[data-pixel-game]');
  await game.getByRole('button', { name: 'Start match' }).click();
  await expect(game.locator('[data-game-phase]')).toHaveText('serve');
  await page.keyboard.press('Space');
  await expect(game.locator('[data-game-phase]')).toHaveText('cpu receive');
  await expect(game.locator('[data-game-player-score]')).toHaveText('0');
  await expect(game.locator('[data-game-meter]')).toBeVisible();
  await expect(game.locator('[data-game-power]')).toContainText('0%');
  await expect(game.locator('.pixel-game__controls')).toContainText('ONE-HAND KEYBOARD');
  await expect(game.locator('.pixel-game__controls')).toContainText('SHIFT');
  await expect(game.locator('.pixel-game__controls')).not.toContainText('RMB');
  await page.keyboard.down('d');
  await page.waitForTimeout(80);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  await expect(game.locator('[data-game-status]')).toContainText('paused');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(game.locator('[data-game-status]')).not.toContainText('paused');
});

test('CPU completes its return sequence and hands the rally back', async ({ page }) => {
  await page.goto('/game');
  const game = page.locator('[data-pixel-game]');
  await game.getByRole('button', { name: 'Start match' }).click();
  await page.keyboard.press('Space');
  await expect(game.locator('[data-game-phase]')).toHaveText('player receive', { timeout: 6000 });
});

test('homepage full-game link points to the dedicated route', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Play Volleyball' }).last()).toHaveAttribute(
    'href',
    '/game',
  );
});
