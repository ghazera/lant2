import {test,expect} from '@playwright/test';
test.use({baseURL:'http://127.0.0.1:5181'});
const id='11111111-1111-4111-8111-111111111111';
const user={id,email:'owner@example.com',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email'},user_metadata:{}};
const settings={email:'owner@example.com',phone:'',address:'Saint-Cirgues',capacity:15,prices:{low:1800,mid:2200,high:2800},availabilityPublished:true,coordinates:null};

async function backendRoutes(page,{admin=true,submitFails=false}={}){
 const received=[];
 await page.route('http://127.0.0.1:54321/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const respond=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
  if(path==='/auth/v1/token'){
   const token=`${Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')}.${Buffer.from(JSON.stringify({sub:id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')}.test-signature`;
   return respond({access_token:token,refresh_token:'fake-refresh-for-browser-test',expires_in:3600,token_type:'bearer',user});
  }
  if(path==='/auth/v1/user')return respond(user);
  if(path==='/auth/v1/logout')return respond({});
  if(path==='/rest/v1/admin_users')return respond(admin?[{user_id:id}]:[]);
  if(path==='/rest/v1/site_settings')return respond({data:settings});
  if(path==='/rest/v1/enquiries')return respond([{id:'22222222-2222-4222-8222-222222222222',name:'Voyageur privé',email:'private@example.com',guests:8,arrival:'2030-05-01',departure:'2030-05-08',status:'new',quote:null,message:'Notre séjour',notes:'',created_at:new Date().toISOString()}]);
  if(path==='/functions/v1/submit-enquiry'){received.push(req.postDataJSON());return submitFails?respond({error:'Unavailable'},400):respond({ok:true,emailSent:true},201);}
  if(['/rest/v1/photos','/rest/v1/availability','/rest/v1/booking_blocks'].includes(path))return respond([]);
  return respond({message:'Unexpected test request'},404);
 });
 return received;
}
test('configured admin requires authentication and clears private content at sign-out',async({page})=>{
 await backendRoutes(page);await page.goto('/admin');await expect(page.locator('#login-form')).toBeVisible();
 await expect(page.locator('body')).not.toContainText('Voyageur privé');await page.locator('[name="email"]').fill('owner@example.com');await page.locator('[name="password"]').fill('not-a-real-password');await page.locator('#login-form button[type=submit]').click();
 await expect(page.locator('h1')).toContainText('Vue d’ensemble');await expect(page.locator('body')).toContainText('Voyageur privé');await expect(page.locator('.demo-banner')).toHaveCount(0);
 await page.locator('[data-action="logout"]').click();await expect(page.locator('#login-form')).toBeVisible();await expect(page.locator('body')).not.toContainText('Voyageur privé');
});
test('a signed-in account without admin membership is refused',async({page})=>{
 await backendRoutes(page,{admin:false});await page.goto('/admin');await page.locator('[name="email"]').fill('owner@example.com');await page.locator('[name="password"]').fill('not-a-real-password');await page.locator('#login-form button[type=submit]').click();
 await expect(page.locator('#login-form')).toBeVisible();await expect(page.locator('body')).not.toContainText('Voyageur privé');await expect(page.locator('.login-error')).toContainText('n’a pas accès');
});
for(const failed of [false,true])test(`public request ${failed?'reports failures without claiming success':'reaches the backend without confirming a booking'}`,async({page})=>{
 const received=await backendRoutes(page,{submitFails:failed});await page.goto('/tarifs?lang=fr');await expect(page.locator('.rate-grid')).toContainText('1 800');
 await page.locator('[name="arrival"]').fill('2030-06-10');await page.locator('[name="departure"]').fill('2030-06-17');await page.locator('[name="name"]').fill('Alice Exemple');await page.locator('[name="email"]').fill('alice@example.com');await page.locator('[name="consent"]').check();await page.locator('#enquiry-form button[type=submit]').click();
 if(failed){await expect(page.locator('#form-error')).toContainText('pas pu être envoyée');await expect(page.locator('#form-status')).not.toContainText('bien été transmise');}else{await expect(page.locator('#form-status')).toContainText('ne constitue pas une réservation confirmée');await expect(page.locator('#enquiry-form button[type=submit]')).toBeDisabled();}
 expect(received).toHaveLength(1);expect(received[0].email).toBe('alice@example.com');expect(received[0].consent).toBe(true);expect(received[0]).not.toHaveProperty('status');
});
test('contact enquiries use the same endpoint without stay dates',async({page})=>{
 const received=await backendRoutes(page);await page.goto('/contact?lang=fr');
 await page.locator('[name="name"]').fill('Contact Exemple');await page.locator('[name="email"]').fill('contact@example.com');await page.locator('[name="message"]').fill('Une question sur le domaine.');await page.locator('[name="consent"]').check();await page.locator('#enquiry-form button[type=submit]').click();
 await expect(page.locator('#form-status')).toContainText('bien été transmise');expect(received).toHaveLength(1);expect(received[0].arrival).toBeNull();expect(received[0].departure).toBeNull();
});

test('login password visibility is accessible and reversible',async({page})=>{
 await backendRoutes(page);await page.goto('/admin');
 const password=page.locator('[name="password"]'),toggle=page.locator('.password-toggle');
 await expect(password).toHaveAttribute('type','password');await toggle.click();
 await expect(password).toHaveAttribute('type','text');await expect(toggle).toHaveAttribute('aria-label','Masquer le mot de passe');
 await toggle.click();await expect(password).toHaveAttribute('type','password');
});
