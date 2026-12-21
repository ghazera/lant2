import { createClient } from '@supabase/supabase-js';
import { backendConfigured, backendKey, backendUrl } from './backend-config.js';

export { backendConfigured };
export const supabase = backendConfigured ? createClient(backendUrl, backendKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
}) : null;

export async function checked(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function loadPublicContent() {
  if (!supabase) return null;
  const [settings, photos, blocks] = await Promise.all([
    checked(supabase.from('site_settings').select('data').eq('id', 1).single()),
    checked(supabase.from('photos').select('*').eq('published', true).order('position')),
    checked(supabase.from('availability').select('id,start_date,end_date')),
  ]);
  return { settings: settings.data, photos, blocks };
}

export async function sendEnquiry(data) {
  return checked(supabase.rpc('submit_enquiry', {
    guest_name: data.name, guest_email: data.email, guest_phone: data.phone || '',
    check_in: data.arrival || null, check_out: data.departure || null,
    guest_count: Number(data.people || 1), guest_message: data.message || '',
    guest_language: data.language || 'fr', website: data.website || '', request_id: data.requestId,
  }));
}
