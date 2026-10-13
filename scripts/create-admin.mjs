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
try {
  const config=localCredentials();
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  const email=(await prompt.question('Adresse e-mail du propriétaire : ')).trim();prompt.close();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Adresse e-mail invalide.');
  const password=await passwordPrompt();if(password.length<12)throw new Error('Choisissez un mot de passe d’au moins 12 caractères.');
  const client=createClient(config.API_URL,config.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.admin.createUser({email,password,email_confirm:true});
  if(error)throw new Error('Le compte n’a pas pu être créé. Vérifiez si cette adresse existe déjà dans Supabase Studio.');
  const {error:grantError}=await client.from('admin_users').insert({user_id:data.user.id});
  if(grantError){await client.auth.admin.deleteUser(data.user.id);throw new Error('Les tables ne sont pas prêtes. Appliquez la migration avant de recréer le compte.');}
  console.log('Compte propriétaire créé. Ouvrez /admin.html et connectez-vous.');
}catch(error){console.error(error.message);process.exitCode=1;}
