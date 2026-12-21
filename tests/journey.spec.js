import { test, expect } from '@playwright/test';

const futureYear = new Date().getFullYear() + 1;
const arrival = `${futureYear}-06-12`, departure = `${futureYear}-06-19`;

test('the enquiry renders when HTTP does not provide crypto.randomUUID', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined }));
  await page.goto('/tarifs.html?lang=fr');
  await expect(page.locator('#enquiry-form')).toBeVisible();
  await page.locator('#enquiry-form [name=name]').fill('Test HTTP');
  await expect(page.locator('#enquiry-form [name=name]')).toHaveValue('Test HTTP');
});

test('home planner carries dates, guests, language and demo preview into the enquiry', async ({ page }) => {
  await page.goto('/index.html?lang=fr&preview=demo');
  await expect(page.locator('.site-preview-banner')).toBeVisible();
  await page.locator('#quick-stay [name=arrival]').fill(arrival);
  await page.locator('#quick-stay [name=departure]').fill(departure);
  await page.locator('#quick-stay [name=people]').selectOption('8');
  await page.locator('#language').selectOption('en');
  await expect(page.locator('#quick-stay [name=arrival]')).toHaveValue(arrival);
  await page.locator('#quick-stay button').click();
  await expect(page).toHaveURL(/tarifs\.html\?.*preview=demo.*#demande/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#enquiry-form [name=arrival]')).toHaveValue(arrival);
  await expect(page.locator('#enquiry-form [name=departure]')).toHaveValue(departure);
  await expect(page.locator('#enquiry-form [name=people]')).toHaveValue('8');
  await expect(page.locator('.stay-summary')).toContainText('7 nights · 8 guests');
  await page.locator('#enquiry-form [name=people]').selectOption('5');
  await expect(page.locator('.stay-summary')).toContainText('7 nights · 5 guests');
  await page.locator('.day:not([disabled])').nth(3).click();
  await expect(page.locator('.stay-summary')).toContainText('Choose your dates');
  await page.locator('.day:not([disabled])').nth(6).click();
  await expect(page.locator('.stay-summary')).toContainText('3 nights · 5 guests');
});

test('invalid stay ranges cannot leave the planner and malformed incoming dates are ignored', async ({ page }) => {
  await page.goto('/index.html?lang=fr');
  await page.locator('#quick-stay [name=arrival]').fill(departure);
  await page.locator('#quick-stay [name=departure]').fill(arrival);
  await page.locator('#quick-stay button').click();
  await expect(page).toHaveURL(/index\.html/);
  expect(await page.locator('#quick-stay [name=departure]').evaluate(el => el.checkValidity())).toBe(false);
  await page.goto(`/tarifs.html?lang=fr&arrival=${futureYear}-02-31&departure=${futureYear}-03-10&people=99`);
  await expect(page.locator('#enquiry-form [name=arrival]')).toHaveValue('');
  await expect(page.locator('#enquiry-form [name=departure]')).toHaveValue('');
  await expect(page.locator('#enquiry-form [name=people]')).toHaveValue('2');
});

test('mobile booking shortcut yields to the menu and enquiry form without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html?lang=nl');
  await expect(page.locator('.booking-dock')).toBeHidden();
  await page.locator('.intro').scrollIntoViewIfNeeded();
  await expect(page.locator('.booking-dock')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Click the sticky control at its visible position; locator auto-scrolling can
  // move Chromium back to the header's original position before the click.
  const menu = await page.locator('.menu-toggle').boundingBox();
  await page.mouse.click(menu.x + menu.width / 2, menu.y + menu.height / 2);
  await expect(page.locator('.booking-dock')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.booking-dock')).toBeVisible();
  await page.locator('.booking-dock .button').click();
  await expect(page).toHaveURL(/\/nl\/tarifs\.html/);
  await page.locator('#enquiry-form [name=name]').fill('Test');
  await expect(page.locator('.booking-dock')).toBeHidden();
});

test('reduced motion disables drifting and the planner stays usable at 320px', async ({ page }) => {
  await page.goto('/index.html?lang=fr');
  await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }));
  await expect(page.locator('.hero-image')).not.toHaveCSS('translate', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.hero-image')).toHaveCSS('translate', 'none');
  await page.setViewportSize({ width: 320, height: 740 });
  for (const lang of ['fr', 'en', 'nl']) {
    await page.goto(`/index.html?lang=${lang}`);
    await page.locator('#preparer').scrollIntoViewIfNeeded();
    await expect(page.locator('#quick-stay button')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('the final invitation has localized reassurance and restrained ambient motion', async ({ page }) => {
  await page.goto('/index.html?lang=fr');
  const cta = page.locator('.cta');
  await cta.scrollIntoViewIfNeeded();
  await expect(cta.locator('.cta-ambient span')).toHaveCount(3);
  await expect(cta.locator('.cta-proof')).toContainText('Réponse personnelle');
  await expect(cta.locator('.cta-proof')).toContainText('Demande sans engagement');
  const box = await cta.boundingBox();
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .4);
  await expect(cta).toHaveCSS('--glow-x', '25%');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html?lang=nl');
  await expect(page.locator('.cta-proof')).toContainText('Persoonlijk antwoord');
  await expect(page.locator('.cta-ambient span').first()).toHaveCSS('animation-name', 'none');
});
