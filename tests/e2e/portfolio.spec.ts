import { expect, test } from '@playwright/test';

test('home page is recruiter-readable and free of console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('complicated work');
  await expect(page.getByRole('link', { name: 'Explore selected work' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'PULSE' }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('selected-work CTA and case-study route work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore selected work' }).click();
  await expect(page.locator('#work')).toBeInViewport();

  await page.getByRole('link', { name: 'Read the PULSE case study' }).first().click();
  await expect(page).toHaveURL(/\/projects\/pulse\/?$/);
  await expect(page.getByRole('heading', { level: 1, name: 'PULSE' })).toBeVisible();
  await expect(page.getByText('Public-safe case study.')).toBeVisible();
});

test('Scout Mode is shareable, filterable, and comparable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Scout Mode' }).first().click();
  await expect(page).toHaveURL(/\/scout\/?$/);
  await expect(page.locator('.scout-page')).toHaveAttribute('data-scout-ready', 'true');
  await expect(page.getByRole('heading', { name: 'A quick read on how I build.' })).toBeVisible();

  const python = page.getByRole('button', { name: 'Python', exact: true });
  const machineLearning = page.getByRole('button', { name: 'Machine learning', exact: true });
  await python.click();
  await expect(page).toHaveURL(/skills=python/);
  await machineLearning.click();
  await expect(page).toHaveURL(/skills=machine-learning%2Cpython|skills=python%2Cmachine-learning/);
  await expect(page.locator('[data-filter-status]')).toContainText('projects shown');

  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page).not.toHaveURL(/skills=/);
  await page.goBack();
  await expect(python).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await expect(python).toHaveAttribute('aria-pressed', 'false');

  const compare = page.locator('[data-compare-toggle]');
  await compare.nth(0).click();
  await compare.nth(1).click();
  await compare.nth(2).click();
  await expect(page.locator('[data-comparison-status]')).toContainText('up to two');
  await expect(page.locator('[data-comparison-grid] .comparison-card')).toHaveCount(2);
});

test('Scout Mode works directly and remains usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/scout?skills=tauri-rust');
  await expect(page.getByRole('heading', { name: 'A quick read on how I build.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rust / Tauri', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('link', { name: 'View résumé' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'LinkedIn' }).first()).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  const menu = page.locator('.menu-toggle');
  await menu.click();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Scout Mode' })).toBeVisible();
});

test('mobile menu is keyboard-operable and the page has no horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');

  const menu = page.locator('.menu-toggle');
  await expect(menu).toHaveAccessibleName('Open navigation');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveAccessibleName('Close navigation');
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAccessibleName('Open navigation');
  await expect(menu).toBeFocused();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test('resume PDF is present and linked gracefully', async ({ page, request }) => {
  await page.goto('/');
  const resume = page.getByRole('link', { name: /View résumé/i }).first();
  const href = await resume.getAttribute('href');
  expect(href).toMatch(/\/resume\/Vraj-Patel-Resume\.pdf$/);
  const response = await request.get(href!);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('application/pdf');
});

test('reduced-motion mode exposes content without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Products built from the problem out.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Play Volleyball' }).last().click();
  await expect(page.locator('[data-volleyball-dialog]')).toBeVisible();
  await expect(page.locator('[data-game-action]')).toHaveText('Serve');
});

test('the overlay supports a complete rally and score changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Volleyball' }).last().click();
  const game = page.locator('[data-volleyball-dialog]');
  const action = game.locator('[data-game-action]');
  await action.click();
  await expect(action).toHaveText('Pass');
  await action.click();
  await expect(action).toHaveText('Set');
  await action.click();
  await expect(action).toHaveText('Attack');
  await action.click();
  await expect(action).toHaveText('Pass');
  await action.click();
  await expect(game.locator('[data-game-phase]')).toContainText('Point to machine');
  await expect(game.locator('[data-machine-score]')).toHaveText('1');
  await action.click();
  await expect(action).toHaveText('Serve');
  await action.click();
  await expect(action).toHaveText('Pass');
  await action.click();
  await expect(action).toHaveText('Set');
  await action.click();
  await expect(action).toHaveText('Attack');
  await action.click();
  await expect(game.locator('[data-game-phase]')).toContainText('Point won');
  await expect(game.locator('[data-player-score]')).toHaveText('1');
});

test('the game traps background interaction and restores focus on close', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Play Volleyball' }).last();
  await trigger.focus();
  await trigger.click();
  await expect(page.locator('[data-volleyball-dialog]')).toBeVisible();
  await expect(page.locator('#main-content')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-volleyball-dialog]')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('the volleyball overlay fits a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Volleyball' }).last().click();
  await expect(page.locator('[data-volleyball-dialog]')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.locator('[data-game-action]')).toBeVisible();
  await expect(page.locator('[data-game-ball] img:not([hidden])')).toHaveAttribute(
    'src',
    /transparent/,
  );
});
