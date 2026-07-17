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

  const ball = page.getByRole('button', { name: /Interactive volleyball/i });
  const firstVariant = await ball.getAttribute('data-ball-index');
  await ball.click();
  await expect(page.locator('#work')).toBeInViewport();
  await expect(ball).not.toHaveAttribute('data-ball-index', firstVariant!);
  await expect(page.locator('[data-rally-label]')).toContainText('Rally received');
});

test('a circular gesture launches a spin serve deeper into the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const ball = page.getByRole('button', { name: /Interactive volleyball/i });
  const bounds = await ball.boundingBox();
  expect(bounds).not.toBeNull();
  const centerX = bounds!.x + bounds!.width / 2;
  const centerY = bounds!.y + bounds!.height / 2;
  const radius = bounds!.width * 0.36;

  await page.mouse.move(centerX + radius, centerY);
  await page.mouse.down();
  for (let step = 1; step <= 96; step += 1) {
    const angle = (step / 48) * Math.PI * 2;
    await page.mouse.move(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
  }
  await page.mouse.up();

  await expect(page.locator('[data-serve-status]')).toContainText('Spin serve');
  const workTop = await page
    .locator('#work')
    .evaluate((element) => (element as HTMLElement).offsetTop);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(workTop + 200);
});
