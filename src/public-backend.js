import { backendConfigured, backendKey, backendUrl } from './backend-config.js';

export { backendConfigured };
let clientPromise;

async function client() {
  if (!backendConfigured) return null;
  clientPromise ||= import('@supabase/supabase-js').then(({ createClient }) => createClient(backendUrl, backendKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));
  return clientPromise;
}

async function checked(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function loadPublicContent() {
  const supabase = await client();
  if (!supabase) return null;
  const [settings, photos, blocks] = await Promise.all([
    checked(supabase.from('site_settings').select('data').eq('id', 1).single()),
    checked(supabase.from('photos').select('*').eq('published', true).order('position')),
    checked(supabase.from('availability').select('id,start_date,end_date')),
  ]);
  return { settings: settings.data, photos, blocks };
}

export async function sendEnquiry(data) {
  const supabase = await client();
  if (!supabase) throw new Error('Backend unavailable');
  const response = await fetch(`${backendUrl}/functions/v1/submit-enquiry`, {
    method: 'POST',
    headers: { apikey: backendKey, Authorization: `Bearer ${backendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data, arrival: data.arrival || null, departure: data.departure || null,
      phone: data.phone || '', message: data.message || '', language: data.language || 'fr',
      people: Number(data.people || 1), consent: data.consent === 'on' || data.consent === true,
    }),
  });
  if (response.status !== 404) {
    if (!response.ok) throw new Error('Enquiry submission failed');
    return response.json();
  }
  return checked(supabase.rpc('submit_enquiry', {
    guest_name: data.name, guest_email: data.email, guest_phone: data.phone || '',
    check_in: data.arrival || null, check_out: data.departure || null,
    guest_count: Number(data.people || 1), guest_message: data.message || '',
    guest_language: data.language || 'fr', website: data.website || '', request_id: data.requestId,
  }));
}
