import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {btree_gist} from '@electric-sql/pglite/contrib/btree_gist';

let db;
const admin='11111111-1111-4111-8111-111111111111';
const outsider='22222222-2222-4222-8222-222222222222';
before(async()=>{
 db=new PGlite({extensions:{btree_gist}});
 // Supabase fournit ces schémas en production. Les tests reproduisent uniquement
 // son contrat d'identité et les métadonnées du stockage, pas le serveur Auth/Storage.
 await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage; create schema extensions;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth,storage to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant select,insert,update,delete on storage.objects to authenticated;
 `);
 const migrations=new URL('../supabase/migrations/',import.meta.url);
 for(const file of (await readdir(migrations)).filter(name=>name.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,migrations),'utf8'));
 await db.query('insert into auth.users values ($1),($2)',[admin,outsider]);
 await db.query('insert into public.admin_users values ($1)',[admin]);
});
after(async()=>{await db?.close();});
async function as(role,id,fn){await db.exec(`set role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);try{return await fn();}finally{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");}}
async function submit({email='guest@example.com',arrival='2030-06-01',departure='2030-06-08',token=crypto.randomUUID(),website=''}={}){return db.query('select public.submit_enquiry($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',['Voyageur Test',email,'',arrival,departure,8,'Demande de test','fr',website,token]);}
async function add(email,arrival,departure){const token=crypto.randomUUID();await as('anon',null,()=>submit({email,arrival,departure,token}));return (await db.query('select id from public.enquiries where request_token=$1',[token])).rows[0].id;}

test('a visitor can submit once but cannot read, edit or confirm private enquiries',async()=>{
 const token=crypto.randomUUID();await as('anon',null,async()=>{
  await submit({token});await submit({token});
  await assert.rejects(db.query('select * from public.enquiries'),e=>e.code==='42501');
  await assert.rejects(db.query("insert into public.enquiries(name,email,status) values ('Intrus','intrus@example.com','confirmed')"),e=>e.code==='42501');
  await assert.rejects(db.query('select public.update_enquiry($1,$2,$3,$4)',[token,'confirmed',1000,'']),e=>e.code==='42501');
 });
 assert.equal((await db.query('select count(*)::int as n from public.enquiries where request_token=$1',[token])).rows[0].n,1);
});
test('authenticated non-administrators cannot read guest data or grant themselves access',async()=>{
 await as('authenticated',outsider,async()=>{
  assert.equal((await db.query('select * from public.enquiries')).rows.length,0);
  assert.equal((await db.query('select * from public.admin_users')).rows.length,0);
  await assert.rejects(db.query('insert into public.admin_users values($1)',[outsider]),e=>e.code==='42501');
  await assert.rejects(db.query('select public.update_enquiry($1,$2,$3,$4)',[crypto.randomUUID(),'confirmed',1000,'']),e=>e.code==='42501');
  await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values ('domain-photos','intrus.jpg')"),e=>e.code==='42501');
 });
});
test('confirmation blocks nights atomically, overlap fails, and cancellation releases them',async()=>{
 const first=await add('first@example.com','2031-06-10','2031-06-17');
 const second=await add('second@example.com','2031-06-14','2031-06-20');
 await as('authenticated',admin,async()=>{
  await db.query('select public.update_enquiry($1,$2,$3,$4)',[first,'confirmed',2000,'Notes privées']);
  await assert.rejects(db.query('select public.update_enquiry($1,$2,$3,$4)',[second,'confirmed',2000,'']),e=>e.code==='23P01');
  assert.equal((await db.query('select status from public.enquiries where id=$1',[second])).rows[0].status,'new');
  await db.query('select public.update_enquiry($1,$2,$3,$4)',[first,'cancelled',2000,'Annulé']);
  await db.query('select public.update_enquiry($1,$2,$3,$4)',[second,'confirmed',2000,'']);
 });
 const blocks=(await db.query('select * from public.booking_blocks where enquiry_id in ($1,$2)',[first,second])).rows;
 assert.equal(blocks.length,1);assert.equal(blocks[0].enquiry_id,second);
 await as('anon',null,async()=>{
  const rows=(await db.query('select * from public.availability')).rows;assert.ok(rows.length>0);
  assert.deepEqual(Object.keys(rows[0]).sort(),['end_date','id','start_date']);
  await assert.rejects(db.query('select reason from public.booking_blocks'),e=>e.code==='42501');
 });
});
test('departure nights remain bookable and private block reasons never become public',async()=>{
 await as('authenticated',admin,async()=>{
  await db.query("insert into public.booking_blocks(start_date,end_date,reason) values('2032-07-01','2032-07-07','Raison privée')");
  await db.query("insert into public.booking_blocks(start_date,end_date,reason) values('2032-07-07','2032-07-10','Autre raison')");
  await assert.rejects(db.query("insert into public.booking_blocks(start_date,end_date,reason) values('2032-07-06','2032-07-09','Collision')"),e=>e.code==='23P01');
 });
 await as('anon',null,()=>assert.rejects(submit({email:'blocked@example.com',arrival:'2032-07-02',departure:'2032-07-04'}),/unavailable/));
});
test('invalid dates, excessive submissions and honeypot submissions are rejected',async()=>{
 await as('anon',null,async()=>{
  await assert.rejects(submit({email:'past@example.com',arrival:'2020-01-01',departure:'2020-01-04'}),/future/);
  await assert.rejects(submit({email:'bad@example.com',arrival:'2034-07-10',departure:'2034-07-01'}));
  await submit({email:'bot@example.com',website:'bot.invalid'});
  for(let i=0;i<3;i++)await submit({email:'limited@example.com'});
  await assert.rejects(submit({email:'limited@example.com'}),/later/);
 });
 assert.equal((await db.query("select count(*)::int as n from public.enquiries where email='bot@example.com'")).rows[0].n,0);
});
test('only published photographs are readable and only admins can update site settings',async()=>{
 const id=crypto.randomUUID();await as('authenticated',admin,async()=>{
  await db.query("insert into public.photos(id,title,category,url,storage_path,published) values($1,'Photo privée','manor','https://example.com/manor.jpg','manor.jpg',false)",[id]);
  await db.query("update public.site_settings set data=data||$1::jsonb where id=1",[JSON.stringify({email:'owner@example.com',instagram:'https://www.instagram.com/lantuejouls/',content:{fr:{intro:'Notre maison de famille.'}}})]);
  await assert.rejects(db.query("update public.site_settings set data=data||'{\"instagram\":\"https://example.com/intrus\"}' where id=1"));
 });
 await as('anon',null,async()=>{
  assert.equal((await db.query('select * from public.photos where id=$1',[id])).rows.length,0);
  assert.equal((await db.query('select data from public.site_settings')).rows[0].data.email,'owner@example.com');
  await assert.rejects(db.query("update public.site_settings set data='{}'"),e=>e.code==='42501');
 });
 await as('authenticated',admin,()=>db.query('update public.photos set published=true where id=$1',[id]));
 await as('anon',null,async()=>{assert.equal((await db.query('select * from public.photos where id=$1',[id])).rows.length,1);});
});
