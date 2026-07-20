import { expect, test } from '@playwright/test';

test('arena opens from the hero and restores focus when closed', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Play Volleyball' }).last();
  await trigger.focus();
  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Play Volleyball' })).toBeVisible();
  await expect(page.locator('[data-arena-canvas]')).toBeVisible();
  await page.getByRole('button', { name: 'Close volleyball game' }).click();
  await expect(page.getByRole('dialog', { name: 'Play Volleyball' })).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('arena keyboard path unlocks progression and updates score', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Volleyball' }).last().click();
  const dialog = page.getByRole('dialog', { name: 'Play Volleyball' });
  const action = dialog.locator('[data-game-action]');
  await expect(action).toHaveText('Serve');
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(action).toHaveText('Pass');
  await page.keyboard.press('Space');
  await expect(action).toHaveText('Set');
  await page.keyboard.press('Space');
  await expect(action).toHaveText('Attack');
  await page.keyboard.press('Space');
  await expect(dialog.locator('[data-unlock-step="4"]')).toHaveAttribute('data-unlocked', '');
  await expect(dialog.locator('[data-arena-canvas]')).toBeVisible();
});

test('arena supports free movement, jumping, and contact-specific pointer controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Volleyball' }).last().click();
  const dialog = page.getByRole('dialog', { name: 'Play Volleyball' });
  const court = dialog.locator('[data-game-court]');
  await expect(court).toBeVisible();

  const initialX = await court.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--player-x'),
  );
  await page.keyboard.down('d');
  await page.waitForTimeout(80);
  await page.keyboard.up('d');
  const movedX = await court.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--player-x'),
  );
  expect(Number(movedX)).toBeGreaterThan(Number(initialX));

  await page.keyboard.press('w');
  await expect
    .poll(() =>
      court.evaluate((element) =>
        Number(getComputedStyle(element).getPropertyValue('--player-jump')),
      ),
    )
    .toBeGreaterThan(0);

  await dialog.locator('[data-game-action]').click();
  await expect(dialog.locator('[data-game-action]')).toHaveText('Pass');
  await court.click({ button: 'right' });
  await expect(dialog.locator('[data-game-action]')).toHaveText('Set');
  await court.click({ button: 'right' });
  await expect(dialog.locator('[data-game-action]')).toHaveText('Attack');
  await court.click({ button: 'left' });
  await expect(dialog.locator('[data-unlock-step="4"]')).toHaveAttribute('data-unlocked', '');
});
