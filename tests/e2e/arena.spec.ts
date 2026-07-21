import { expect, test } from '@playwright/test';

test('portfolio does not mount the full arena overlay', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-arena-canvas]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Play Volleyball' }).last()).toHaveAttribute(
    'href',
    '/game',
  );
});

test('portfolio route remains free of arena canvas markup', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-game-court]')).toHaveCount(0);
});

test('dedicated game is the only full match surface', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Play Volleyball' }).last().click();
  await expect(page).toHaveURL(/\/game$/);
  await expect(page.locator('[data-pixel-game]')).toBeVisible();
});
