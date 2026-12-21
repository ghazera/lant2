import { execFileSync } from 'node:child_process';

export function localCredentials() {
  const executable=process.platform==='win32'?'npx.cmd':'npx';
  let output;
  try { output=execFileSync(executable,['supabase','status','--output','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}); }
  catch { throw new Error('La base locale ne répond pas. Lancez Docker Desktop puis npm run db:start.'); }
  const credentials=JSON.parse(output);
  const url=new URL(credentials.API_URL);
  if(!['127.0.0.1','localhost'].includes(url.hostname)) throw new Error('Ce script est réservé à la base locale.');
  if(!credentials.ANON_KEY||!credentials.SERVICE_ROLE_KEY)throw new Error('Les clés locales Supabase sont absentes. Vérifiez npm run db:start.');
  return credentials;
}
