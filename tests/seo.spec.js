import { test, expect } from '@playwright/test';
import { stat } from 'node:fs/promises';

const pages = ['index', 'domaine', 'histoire', 'tarifs', 'alentours', 'contact'];
const paths = {
  fr: page => page === 'index' ? '/' : `/${page}`,
  en: page => page === 'index' ? '/en/' : `/en/${page}`,
  nl: page => page === 'index' ? '/nl/' : `/nl/${page}`,
};

test('every localized page ships indexable content and complete discovery metadata', async ({ request }) => {
  const titles = new Set(), canonicals = new Set();
  for (const lang of ['fr', 'en', 'nl']) for (const pageName of pages) {
    const response = await request.get(paths[lang](pageName));
    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    expect(title?.length).toBeGreaterThan(25);
    expect(title?.length).toBeLessThan(66);
    expect(canonical).toContain('https://domainedelantuejouls.fr/');
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toMatch(/<meta name="description" content=".{90,}/s);
    expect(html).toContain('max-image-preview:large');
    expect(html).toContain('hreflang="fr-FR"');
    expect(html).toContain('hreflang="en-GB"');
    expect(html).toContain('hreflang="nl-NL"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('data-static-content');
    expect(html).toMatch(/<h1>[^<]{15,}<\/h1>/);
    const json = html.match(/<script type="application\/ld\+json" id="structured-data">(.*?)<\/script>/s)?.[1];
    const structured = JSON.parse(json);
    expect(structured['@context']).toBe('https://schema.org');
    expect(structured['@graph'].some(item => item['@type'] === 'LodgingBusiness')).toBe(true);
    expect(structured['@graph'].some(item => item['@type'] === 'WebPage')).toBe(true);
    expect(structured['@graph'].filter(item => item['@type'] === 'FAQPage')).toHaveLength(pageName === 'tarifs' ? 1 : 0);
    titles.add(title); canonicals.add(canonical);
  }
  expect(titles.size).toBe(18);
  expect(canonicals.size).toBe(18);
});

test('localized URLs remain localized through navigation and update runtime metadata', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://domainedelantuejouls.fr/en/');
  await page.locator('.desktop-nav a').nth(1).click();
  await expect(page).toHaveURL(/\/en\/domaine$/);
  await expect(page).toHaveTitle(/Manor with pool in the Lot/);
  await page.locator('#language').selectOption('nl');
  await expect(page).toHaveURL(/\/nl\/domaine$/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://domainedelantuejouls.fr/nl/domaine');
  expect(await page.locator('#structured-data').evaluate(node => node.textContent)).toContain('nl-NL');
});

test('crawler files, noindex administration and optimized images are present', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const llms = await (await request.get('/llms.txt')).text();
  expect(robots).toContain('Sitemap: https://domainedelantuejouls.fr/sitemap.xml');
  expect(robots).toContain('Disallow: /admin.html');
  expect((sitemap.match(/<url>/g) || []).length).toBe(18);
  expect(llms).toContain('Booking process');
  expect(llms).toContain('Accuracy notes');
  const admin = await (await request.get('/admin')).text();
  expect(admin).toContain('noindex,nofollow');
  const png = await stat('public/images/manoir.png'), webp = await stat('public/images/manoir.webp');
  expect(webp.size).toBeLessThan(png.size / 4);
});

test('below-the-fold ambience imagery is deferred on the home page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ambiance-url').trim())).toBe('none');
  await page.locator('.experiences').scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ambiance-url'))).toContain('ambiance.webp');
});
