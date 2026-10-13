import { test, expect } from '@playwright/test';

for (const lang of ['fr', 'en', 'nl']) {
 test(`all six pages render in ${lang} with local images and no client errors`, async ({ page }) => {
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  for(const path of ['index','domaine','histoire','tarifs','alentours','contact']) {
   const response=await page.goto(`/${path}.html?lang=${lang}`);
   expect(response.status()).toBe(200);
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   await expect(page.locator('h1')).toBeVisible();
   await expect(page.locator('#language')).toHaveValue(lang);
   await expect(page.locator('main')).not.toContainText('undefined');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  }
  for (const file of ['manoir.png','ambiance.png']) expect((await page.request.get(`/images/${file}`)).status()).toBe(200);
  expect(errors).toEqual([]);
 });
}

test('language choice is retained by navigation and forms retain typed input', async ({ page }) => {
 await page.goto('/tarifs.html?lang=fr');
 await page.locator('[name="name"]').fill('Marie Dupont');
 await page.locator('#language').selectOption('nl');
 await expect(page.locator('h1')).toHaveText('Laten we je verblijf plannen.');
 await expect(page.locator('[name="name"]')).toHaveValue('Marie Dupont');
 await page.locator('.desktop-nav a').nth(1).click();
 await expect(page).toHaveURL(/domaine.html\?lang=nl/);
 await expect(page.locator('html')).toHaveAttribute('lang','nl');
});

test('calendar selects dates and a complete enquiry can be copied without sending', async ({ page, context }) => {
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/tarifs.html?lang=fr');
 await expect(page.locator('.calendar-disclaimer')).toContainText('non publiées');
 await page.locator('#next-month').click();
 const days=page.locator('.day:not([disabled])');
 await days.nth(3).click(); await days.nth(10).click();
 await expect(page.locator('[name="arrival"]')).not.toHaveValue('');
 await expect(page.locator('[name="departure"]')).not.toHaveValue('');
 await page.locator('[name="people"]').selectOption('15');
 await page.locator('[name="name"]').fill('Marie Dupont');
 await page.locator('[name="email"]').fill('marie@example.com');
 await page.locator('[name="message"]').fill('Un séjour en famille.');
 await page.locator('[name="consent"]').check();
 await page.locator('form button[type="submit"]').click();
 await expect(page.locator('#form-status')).toContainText('Aucun e-mail');
 await expect(page.locator('#summary textarea')).toHaveValue(/Marie Dupont/);
 await expect(page.locator('#summary textarea')).toHaveValue(/Nombre de voyageurs : 15/);
 const clipboard=await page.evaluate(()=>navigator.clipboard.readText()); expect(clipboard).toContain('marie@example.com');
 expect(clipboard).toContain('Un séjour en famille.');
});

test('invalid dates and missing consent prevent a reservation request', async ({ page }) => {
 await page.goto('/tarifs.html?lang=fr');
 await page.locator('[name="arrival"]').fill('2028-05-10');
 await page.locator('[name="departure"]').fill('2028-05-09');
 await page.locator('[name="name"]').fill('Marie');
 await page.locator('[name="email"]').fill('marie@example.com');
 await page.locator('[name="consent"]').check();
 expect(await page.locator('[name="departure"]').evaluate(el=>el.checkValidity())).toBe(false);
 await page.locator('form button[type="submit"]').click();
 await expect(page.locator('#summary')).toBeHidden();
 await page.locator('[name="departure"]').fill('2028-05-17');
 await page.locator('[name="consent"]').uncheck();
 await page.locator('form button[type="submit"]').click();
 await expect(page.locator('#summary')).toBeHidden();
});

test('map is requested only on demand and gallery and privacy dialogs close with Escape', async ({ page }) => {
 await page.route('https://www.openstreetmap.org/**',route=>route.fulfill({status:200,body:'<html><body>Map</body></html>',contentType:'text/html'}));
 await page.goto('/alentours.html?lang=fr');
 await expect(page.locator('iframe')).toHaveCount(0);
 await page.locator('.load-map').click();
 await expect(page.locator('iframe')).toHaveAttribute('src',/openstreetmap.org\/export\/embed/);
 await page.goto('/domaine.html?lang=fr');
 await page.locator('[data-photo]').first().click();
 await expect(page.locator('#photo-dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#photo-dialog')).toBeHidden();
 await page.locator('.privacy-link').click();
 await expect(page.locator('#privacy-dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#privacy-dialog')).toBeHidden();
});

test('mobile navigation works and every page fits a small screen', async ({ page }) => {
 await page.setViewportSize({width:375,height:812});
 await page.goto('/index.html?lang=fr');
 await page.locator('.menu-toggle').click();
 await expect(page.locator('.menu-toggle')).toHaveAttribute('aria-expanded','true');
 await page.locator('#mobile-nav a').nth(3).click();
 await expect(page).toHaveURL(/tarifs/);
 for(const path of ['index','domaine','histoire','tarifs','alentours','contact']) {
  await page.goto(`/${path}.html?lang=nl`);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
});
