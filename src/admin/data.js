import { supabase, checked } from '../backend.js';
import { site } from '../site.config.js';

export const statuses = { new: 'À traiter', replied: 'En discussion', confirmed: 'Confirmée', declined: 'Déclinée', cancelled: 'Annulée' };
export const categories = { manor: 'Le manoir', pool: 'Piscine & jardin', bedroom: 'Les chambres', living: 'Le salon', bathroom: 'Salles de bain', games: 'Salle de jeux', village: 'Les alentours' };
export const isoDate = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const today = () => isoDate(new Date());
export const nights = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export const overlap = (a, b, c, d) => a < d && b > c;

function shifted(days) { const date = new Date(); date.setDate(date.getDate()+days); return isoDate(date); }
export function initialDemo() {
  const sample = [
    ['Camille Martin', 14, 21, 12, 'new', null, 'Nous aimerions réunir la famille pour les vacances. Est-il possible de prévoir un lit bébé ?'],
    ['Thomas Laurent', 30, 37, 8, 'new', null, 'Une semaine au vert entre amis. Nous sommes flexibles sur les dates.'],
    ['Sophie Bernard', 4, 7, 10, 'confirmed', 1800, 'Un grand week-end en famille, pour profiter du jardin.'],
    ['Emma de Vries', 45, 52, 6, 'replied', 2400, 'Nous souhaitons découvrir le Lot en famille.'],
    ['Julien Moreau', 60, 67, 15, 'confirmed', 2800, 'Retrouvailles annuelles entre amis.'],
    ['Léa Petit', -15, -12, 9, 'cancelled', null, 'Nos dates ont changé, nous reviendrons vers vous.'],
  ];
  const enquiries = sample.map(([name,a,b,guests,status,quote,message],i)=>({
    id: `demo-${i+1}`, name, email: `voyageur${i+1}@example.com`, phone: '', arrival: shifted(a), departure: shifted(b),
    guests, status, quote, message, notes: '', language: 'fr', created_at: new Date(Date.now()-i*3600000*19).toISOString(),
  }));
  return {
    settings: structuredClone(site), enquiries,
    blocks: enquiries.filter(x=>x.status==='confirmed').map(x=>({id:`block-${x.id}`, enquiry_id:x.id,start_date:x.arrival,end_date:x.departure,reason:'Séjour confirmé'})),
    photos: ['manor','pool','bedroom','living','village'].map((category,i)=>({id:`photo-${i}`,category,title:categories[category],url:'',storage_path:null,position:i,published:true,illustrative:true})),
  };
}

function openDemoDB() {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('lantuejouls-demo',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('data');
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
export async function loadDemo() {
  const db=await openDemoDB();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('data','readonly'); const req=transaction.objectStore('data').get('state');
    req.onsuccess=()=>resolve(req.result || initialDemo());req.onerror=()=>reject(req.error);
    transaction.oncomplete=()=>db.close();
  });
}
export async function saveDemo(data) {
  const db=await openDemoDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('data','readwrite');tx.objectStore('data').put(structuredClone(data),'state');
    tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};
  });
}

export async function loadAdmin() {
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) throw new Error('Veuillez vous connecter.');
  const member=await checked(supabase.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle());
  if(!member) throw new Error('Ce compte n’a pas accès à la gestion du domaine.');
  const [enquiries,blocks,photos,settings]=await Promise.all([
    checked(supabase.from('enquiries').select('*').order('created_at',{ascending:false})),
    checked(supabase.from('booking_blocks').select('*').order('start_date')),
    checked(supabase.from('photos').select('*').order('position')),
    checked(supabase.from('site_settings').select('data').eq('id',1).single()),
  ]);
  return {enquiries,blocks,photos,settings:{...structuredClone(site),...settings.data}};
}

export function validateStay(entry, blocks, exceptId = null) {
  if(!entry.arrival||!entry.departure||entry.departure<=entry.arrival) throw new Error('Le départ doit être après l’arrivée.');
  if(nights(entry.arrival,entry.departure)>365) throw new Error('Un séjour ne peut pas dépasser 365 nuits.');
  if(blocks.some(b=>(!exceptId||b.enquiry_id!==exceptId)&&overlap(entry.arrival,entry.departure,b.start_date,b.end_date))) throw new Error('Ces dates chevauchent une période déjà bloquée.');
}

export function friendlyError(error) {
  if(error.code==='23P01'||/overlap|chevauch/i.test(error.message)) return 'Ces dates chevauchent une période déjà bloquée. Choisissez un autre créneau.';
  if(error.code==='42501') return 'Votre compte n’est pas autorisé à effectuer cette action.';
  if(/fetch|network/i.test(error.message)) return 'Connexion indisponible. Vos modifications n’ont pas été enregistrées ; réessayez.';
  return error.message || 'L’enregistrement a échoué. Réessayez.';
}
