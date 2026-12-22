import { test, expect } from '@playwright/test';

test('editorial navigation exposes breadcrumbs and localized internal links', async ({ page }) => {
  for (const [lang, path, current] of [['fr', '/domaine', 'Le domaine'], ['en', '/en/histoire', 'Our story'], ['nl', '/nl/contact', 'Contact & route']]) {
    await page.goto(path);
    await expect(page.locator('.breadcrumb')).toBeVisible();
    await expect(page.locator('.breadcrumb [aria-current="page"]')).toHaveText(current);
    await expect(page.locator('.footer-nav a')).toHaveCount(6);
    await expect(page.locator('.desktop-nav')).toHaveAttribute('aria-label', lang === 'fr' ? 'Navigation principale' : lang === 'en' ? 'Main navigation' : 'Hoofdnavigatie');
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', lang === 'fr' ? /Manoir familial/ : lang === 'en' ? /family manor/ : /Familiehuis/);
  }
});

test('animation control persists and reveals content without movement', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('.motion-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.facts').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.facts .motion-icon path').first().evaluate(el => getComputedStyle(el).animationName)).toBe('interface-icon-draw');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await expect.poll(() => page.locator('.facts .motion-icon path').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await page.reload();
  await expect(page.locator('.motion-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await expect(page.locator('.hero-image')).toHaveCSS('translate', 'none');
  await page.locator('.motion-toggle').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'reduce');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.motion-toggle')).toBeHidden();
});

test('photo motion follows the pointer only when animation is allowed', async ({ page }) => {
  await page.goto('/');
  const photo = page.locator('.card-photo').first();
  await photo.scrollIntoViewIfNeeded();
  await photo.hover({ position: { x: 40, y: 50 } });
  expect(await photo.evaluate(el => el.style.getPropertyValue('--photo-x'))).not.toBe('');
  await page.locator('.motion-toggle').click();
  await expect(photo.locator('.photo')).toHaveCSS('transform', 'none');
});

test('mobile menu supports keyboard use and accessible touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const button = page.locator('.menu-toggle');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-nav a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-nav')).toBeHidden();
  await expect(button).toBeFocused();
  const box = await button.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(43);
  expect(box.height).toBeGreaterThanOrEqual(43);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
