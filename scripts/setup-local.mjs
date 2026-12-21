import { writeFile, readFile } from 'node:fs/promises';
import { localCredentials } from './local-config.mjs';

try {
  const c=localCredentials();
  const path=new URL('../.env.local',import.meta.url);
  let existing='';try{existing=await readFile(path,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
  const existingURL=existing.match(/^VITE_SUPABASE_URL=(.*)$/m)?.[1]?.trim();
  if(existingURL&&!['127.0.0.1','localhost'].includes(new URL(existingURL).hostname))throw new Error('Le fichier .env.local pointe vers un serveur distant. Préservez ce fichier et retirez-le manuellement avant de configurer le mode local.');
  const otherLines=existing.split('\n').filter(line=>!/^VITE_SUPABASE_(URL|ANON_KEY)=/.test(line)).join('\n').trim();
  await writeFile(path,`${otherLines?otherLines+'\n':''}VITE_SUPABASE_URL=${c.API_URL}\nVITE_SUPABASE_ANON_KEY=${c.ANON_KEY}\n`,{mode:0o600});
  console.log('Connexion locale configurée dans .env.local (fichier ignoré par Git).');
  console.log('Créez votre compte avec npm run admin:create, puis relancez npm run dev.');
}catch(error){console.error(error.message);process.exitCode=1;}
