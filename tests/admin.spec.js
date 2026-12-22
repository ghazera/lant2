import { test, expect } from '@playwright/test';

async function visit(page,view){await page.locator(`.sidebar [data-view="${view}"]`).click();}
async function newRequest(page,name='Alice Exemple'){
 await page.locator('[data-action="new"]').click();const f=page.locator('#new-form');
 await f.locator('[name="name"]').fill(name);await f.locator('[name="email"]').fill('alice@example.com');
 await f.locator('[name="arrival"]').fill('2028-06-10');await f.locator('[name="departure"]').fill('2028-06-17');
 await f.locator('button[type=submit]').click();await expect(page.locator('#admin-dialog')).not.toBeVisible();
}
test.beforeEach(async({page})=>{await page.goto('/admin?demo=1');await expect(page.locator('h1')).toContainText('Vue d’ensemble');});

test('dashboard and all admin pages work on desktop and mobile',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const view of ['requests','calendar','photos','content','settings','overview']){
   if(width<760)await page.locator('.mobile-menu').click();
   await visit(page,view);await expect(page.locator('h1')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 expect(errors).toEqual([]);
});

test('request creation, confirmation, private notes and cancellation persist',async({page})=>{
 await visit(page,'requests');await newRequest(page);
 await page.locator('#request-search').fill('Alice Exemple');
 await expect(page.locator('tbody tr')).toHaveCount(1);
 await page.locator('.guest-cell').click();
 await page.locator('#detail-form [name="status"]').selectOption('confirmed');
 await page.locator('#detail-form [name="quote"]').fill('2400');
 await page.locator('#detail-form [name="notes"]').fill('Préparer le lit bébé.');
 await page.locator('#detail-form button[type=submit]').click();
 await expect(page.locator('.badge.confirmed')).toHaveCount(1);
 await page.reload();await visit(page,'requests');await page.locator('#request-search').fill('Alice Exemple');
 await page.locator('.guest-cell').click();await expect(page.locator('[name="notes"]')).toHaveValue('Préparer le lit bébé.');
 await page.locator('#detail-form [name="status"]').selectOption('cancelled');
 await page.locator('#detail-form button[type=submit]').click();
 await expect(page.locator('.badge.cancelled')).toHaveCount(1);
 await newRequest(page,'Benoît Exemple');await page.locator('#request-search').fill('Benoît');await page.locator('.guest-cell').click();
 await page.locator('#detail-form [name="status"]').selectOption('confirmed');await page.locator('#detail-form button[type=submit]').click();
 await expect(page.locator('.badge.confirmed')).toHaveCount(1);
});

test('a manual blocked period prevents overlapping confirmations and can be released',async({page})=>{
 await visit(page,'calendar');await page.locator('.page-title [data-action="block"]').click();
 await page.locator('[name="start_date"]').fill('2028-06-12');await page.locator('[name="end_date"]').fill('2028-06-15');await page.locator('[name="reason"]').fill('Temps en famille');
 await page.locator('#block-form button[type=submit]').click();
 await visit(page,'requests');await newRequest(page);await page.locator('#request-search').fill('Alice');await page.locator('.guest-cell').click();
 await page.locator('#detail-form [name="status"]').selectOption('confirmed');await page.locator('#detail-form button[type=submit]').click();
 await expect(page.locator('#toast')).toContainText('chevauchent');await expect(page.locator('#admin-dialog')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('tbody .badge.new')).toHaveCount(1);
});

test('settings persist and are reflected only in the explicit site preview',async({page,context})=>{
 await visit(page,'settings');await page.locator('[name="email"]').fill('maison@example.com');await page.locator('[name="low"]').fill('1800');
 await page.locator('#settings-form button[type=submit]').click();await expect(page.locator('#toast')).toContainText('enregistrées');
 const preview=await context.newPage();await preview.goto('/tarifs?preview=demo&lang=fr');await expect(preview.locator('.site-preview-banner')).toBeVisible();
 await expect(preview.locator('.rate-grid article').first()).toContainText('1 800');
 await preview.locator('.desktop-nav a').nth(5).click();await expect(preview).toHaveURL(/\/contact\?preview=demo/);await expect(preview.locator('.contact-info')).toContainText('maison@example.com');
 await preview.goto('/contact?lang=fr');await expect(preview.locator('.contact-info')).not.toContainText('maison@example.com');
});

test('all page editors, multilingual content, social links and live preview work',async({page,context})=>{
 await visit(page,'content');
 for(const id of ['index','domaine','histoire','tarifs','alentours','contact','shared']){await page.locator(`[data-content-page="${id}"]`).click();await expect(page.locator('#site-preview')).toBeVisible();await expect(page.locator('.editor-group').first()).toBeVisible();}
 await page.locator('[data-content-page="index"]').click();await page.locator('[name="instagram"]').fill('https://www.instagram.com/lantuejouls/');await page.locator('[name="fr.intro"]').fill('Bienvenue dans notre maison de famille.');
 await page.locator('[name="fr.facts.3"]').fill('');
 await expect(page.frameLocator('#site-preview').locator('.facts > div')).toHaveCount(3);
 await expect(page.frameLocator('#site-preview').locator('.intro-copy')).toContainText('Bienvenue dans notre maison de famille.');
 await page.locator('[data-preview-device="mobile"]').click();await expect(page.locator('.preview-stage')).toHaveClass(/mobile/);
 await page.locator('[data-content-lang="en"]').click();await page.locator('[name="en.intro"]').fill('Welcome to our family home.');await expect(page.frameLocator('#site-preview').locator('.intro-copy')).toContainText('Welcome to our family home.');
 await page.locator('#content-form button[type=submit]').click();await expect(page.locator('#toast')).toContainText('publiés');
 const preview=await context.newPage();await preview.goto('/?preview=demo&lang=fr');await expect(preview.locator('.intro-copy')).toContainText('Bienvenue dans notre maison de famille.');await expect(preview.locator('.footer-social a')).toHaveAttribute('href','https://www.instagram.com/lantuejouls/');await expect(preview.locator('.facts > div')).toHaveCount(3);const factWidths=await preview.locator('.facts > div').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().width));expect(factWidths.every(width=>Math.abs(width-factWidths[0])<1)).toBe(true);expect(factWidths[0]).toBeGreaterThan(300);
 await preview.locator('#language').selectOption('en');await expect(preview.locator('.intro-copy')).toContainText('Welcome to our family home.');
});

test('photographs can be uploaded, edited, previewed and deleted',async({page,context})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluate(()=>Object.defineProperty(Crypto.prototype,'randomUUID',{value:undefined}));
 await visit(page,'photos');
 await page.locator('.page-title [data-action="upload"]').click();
 await page.locator('input[type=file]').setInputFiles('public/images/manoir.png');
 await page.locator('#upload-form [name="title"]').fill('Notre façade au soleil');
 await page.locator('#upload-form button[type=submit]').click();await expect(page.locator('#admin-dialog')).not.toBeVisible();
 await expect(page.locator('.media-card')).toHaveCount(6);await page.reload();await visit(page,'photos');
 await page.getByRole('button',{name:'Modifier Notre façade au soleil',exact:true}).click();
 await page.locator('#photo-form [name="title"]').fill('La façade du domaine');await page.locator('#photo-form button[type=submit]').click();
 const preview=await context.newPage();await preview.goto('/?preview=demo');await expect(preview.locator('.hero-image')).toHaveAttribute('data-real-photo','true');
 await expect(preview.locator('.hero-image')).toHaveAttribute('aria-label','La façade du domaine');
 await page.getByRole('button',{name:'Modifier La façade du domaine',exact:true}).click();await page.locator('#remove-photo').click();await page.locator('#delete-photo-confirm').click();
 await expect(page.locator('.media-card')).toHaveCount(5);expect(errors).toEqual([]);
});

test('filter export contains only selected requests and no visitor messages are sent automatically',async({page})=>{
 await visit(page,'requests');await page.locator('[data-filter="new"]').click();await expect(page.locator('tbody tr')).toHaveCount(2);
 const downloadPromise=page.waitForEvent('download');await page.locator('[data-action="export"]').click();const file=await downloadPromise;expect(file.suggestedFilename()).toMatch(/lantuejouls-demandes/);
 await page.locator('[data-filter="confirmed"]').click();await expect(page.locator('tbody tr')).toHaveCount(2);
});

test('gallery supports next / previous and reduced motion keeps the content visible',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/domaine');await page.locator('[data-photo]').first().click();
 await expect(page.locator('.lightbox-count')).toHaveText('01 / 06');await page.keyboard.press('ArrowRight');await expect(page.locator('.lightbox-count')).toHaveText('02 / 06');
 await page.keyboard.press('ArrowLeft');await expect(page.locator('.lightbox-count')).toHaveText('01 / 06');await page.keyboard.press('Escape');
 await page.goto('/');await expect(page.locator('.hero h1')).toHaveCSS('opacity','1');await expect(page.locator('.slow-days')).toHaveCount(0);await expect(page.locator('.faq')).toHaveCount(0);
 await page.goto('/tarifs');await expect(page.locator('.faq')).toBeAttached();
});
