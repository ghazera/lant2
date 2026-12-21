import { createInterface } from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';
import { localCredentials } from './local-config.mjs';

function passwordPrompt() {
  if(!process.stdin.isTTY) throw new Error('Utilisez un terminal interactif pour choisir votre mot de passe.');
  return new Promise((resolve,reject)=>{
    process.stdout.write('Mot de passe (12 caractères minimum, saisie masquée) : ');
    process.stdin.setRawMode(true);process.stdin.resume();let password='';
    function cleanup(){process.stdin.setRawMode(false);process.stdin.off('data',read);process.stdin.pause();process.stdout.write('\n');}
    function read(chunk){for(const ch of chunk.toString()){if(ch==='\u0003'){cleanup();reject(new Error('Création annulée.'));return;}if(ch==='\r'||ch==='\n'){cleanup();resolve(password);return;}if(ch==='\u007f'||ch==='\b'){password=password.slice(0,-1);}else if(ch>=' '){password+=ch;}}}
    process.stdin.on('data',read);
  });
}

async function existingUser(client,email) {
  for(let page=1;page<=100;page++){
    const {data,error}=await client.auth.admin.listUsers({page,perPage:1000});
    if(error)throw error;
    const user=data.users.find(item=>item.email?.toLowerCase()===email.toLowerCase());
    if(user)return user;
    if(data.users.length<1000)return null;
  }
  throw new Error('Trop de comptes à parcourir. Créez le propriétaire depuis Supabase Studio.');
}

try {
  const production=process.argv.includes('--production');
  const allowHttp=process.argv.includes('--allow-http');
  const config=production?{API_URL:process.env.SUPABASE_URL,SERVICE_ROLE_KEY:process.env.SUPABASE_SERVICE_ROLE_KEY}:localCredentials();
  if(!config.API_URL||!config.SERVICE_ROLE_KEY)throw new Error('En production, renseignez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans le terminal.');
  const parsedUrl=new URL(config.API_URL);
  if(production&&parsedUrl.protocol!=='https:'&&!(allowHttp&&parsedUrl.protocol==='http:'))throw new Error('Utilisez HTTPS, ou ajoutez --allow-http uniquement pour la configuration initiale sur votre VPS.');
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  const email=(process.env.ADMIN_EMAIL||(await prompt.question('Adresse e-mail du propriétaire : '))).trim();prompt.close();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Adresse e-mail invalide.');
  const password=await passwordPrompt();if(password.length<12)throw new Error('Choisissez un mot de passe d’au moins 12 caractères.');
  const client=createClient(config.API_URL,config.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  let user;
  const {data,error}=await client.auth.admin.createUser({email,password,email_confirm:true});
  if(error){
    if(!/already|exists|registered/i.test(error.message)&&error.status!==422)throw new Error('Le compte n’a pas pu être créé. Vérifiez l’adresse et les droits de la clé.');
    user=await existingUser(client,email);
    if(!user)throw new Error('Le compte existe déjà, mais il n’a pas pu être retrouvé.');
    const {error:updateError}=await client.auth.admin.updateUserById(user.id,{password,email_confirm:true});
    if(updateError)throw new Error('Le mot de passe du compte existant n’a pas pu être mis à jour.');
  }else user=data.user;
  const {error:grantError}=await client.from('admin_users').upsert({user_id:user.id});
  if(grantError){
    if(!production)await client.auth.admin.deleteUser(user.id);
    throw new Error('Le compte existe, mais son accès propriétaire n’a pas pu être accordé. Appliquez les migrations avant de réessayer.');
  }
  console.log('\nAccès propriétaire prêt.');
  console.log(`Administration : ${(process.env.PUBLIC_SITE_URL||'https://domainedelantuejouls.fr').replace(/\/$/,'')}/admin.html`);
  console.log(`Identifiant : ${email}`);
  console.log(`UUID : ${user.id}`);
  console.log('Mot de passe : celui que vous venez de choisir (il n’est pas conservé par ce script).');
}catch(error){console.error(error.message);process.exitCode=1;}
