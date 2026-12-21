const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, 'Content-Type': 'application/json' },
});
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]!));
const validDate = (value: unknown) => value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
const validUuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const raw = await request.text();
    if (raw.length > 20000) return json({ error: 'Invalid request' }, 400);
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'Invalid request' }, 400);
    if (data.website) return json({ ok: true });
    if (
      typeof data.name !== 'string' || !data.name.trim() || data.name.length > 100 ||
      typeof data.email !== 'string' || data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
      typeof data.phone !== 'string' || data.phone.length > 40 ||
      typeof data.message !== 'string' || data.message.length > 3000 ||
      !['fr', 'en', 'nl'].includes(data.language) ||
      !Number.isInteger(data.people) || data.people < 1 || data.people > 15 ||
      !validDate(data.arrival) || !validDate(data.departure) ||
      (data.arrival === null) !== (data.departure === null) ||
      (data.arrival && data.departure <= data.arrival) ||
      !validUuid(data.requestId) || data.consent !== true
    ) return json({ error: 'Invalid request' }, 400);

    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !serviceKey) throw new Error('Supabase environment is missing');
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    };
    const submission = await fetch(`${url}/rest/v1/rpc/submit_enquiry`, {
      method: 'POST', headers,
      body: JSON.stringify({
        guest_name: data.name.trim(), guest_email: data.email.trim(), guest_phone: data.phone,
        check_in: data.arrival, check_out: data.departure, guest_count: data.people,
        guest_message: data.message, guest_language: data.language, website: '', request_id: data.requestId,
      }),
    });
    if (!submission.ok) {
      console.error('Enquiry rejected', submission.status, await submission.text());
      return json({ error: 'Enquiry rejected' }, 400);
    }

    const [enquiryResponse, settingsResponse] = await Promise.all([
      fetch(`${url}/rest/v1/enquiries?request_token=eq.${data.requestId}&select=id,name,email,phone,arrival,departure,guests,message,language,created_at`, { headers }),
      fetch(`${url}/rest/v1/site_settings?id=eq.1&select=data`, { headers }),
    ]);
    if (!enquiryResponse.ok || !settingsResponse.ok) throw new Error('Saved enquiry could not be read');
    const [enquiry] = await enquiryResponse.json();
    const [settings] = await settingsResponse.json();
    if (!enquiry) return json({ ok: true, emailSent: false }, 201);

    const recipient = settings?.data?.email?.trim();
    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!recipient || !resendKey) return json({ ok: true, emailSent: false }, 201);

    const language = { fr: 'Français', en: 'English', nl: 'Nederlands' }[enquiry.language as string];
    const rows = [
      ['Nom', enquiry.name], ['E-mail', enquiry.email], ['Téléphone', enquiry.phone || 'Non renseigné'],
      ['Arrivée', enquiry.arrival || 'À préciser'], ['Départ', enquiry.departure || 'À préciser'],
      ['Voyageurs', enquiry.guests], ['Langue', language], ['Message', enquiry.message || 'Aucun message'],
    ];
    const text = rows.map(([label, value]) => `${label} : ${value}`).join('\n');
    const adminUrl = `${(Deno.env.get('PUBLIC_SITE_URL') || 'https://domainedelantuejouls.fr').replace(/\/$/, '')}/admin.html`;
    const email = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('EMAIL_FROM') || 'Domaine de Lantuejouls <onboarding@resend.dev>',
        to: [recipient], reply_to: enquiry.email,
        subject: `Nouvelle demande de ${enquiry.name}${enquiry.arrival ? ` · ${enquiry.arrival}` : ''}`,
        text: `${text}\n\nGérer la demande : ${adminUrl}`,
        html: `<div style="font-family:Arial,sans-serif;color:#303c2d;max-width:640px;margin:auto"><h1 style="font-family:Georgia,serif;font-weight:normal">Nouvelle demande de séjour</h1><p>La demande est enregistrée dans votre espace propriétaire. Elle reste à traiter et ne confirme pas la réservation.</p><table style="width:100%;border-collapse:collapse">${rows.map(([label, value]) => `<tr><th style="text-align:left;padding:10px;border-bottom:1px solid #e4e3d9;vertical-align:top">${escapeHtml(label)}</th><td style="padding:10px;border-bottom:1px solid #e4e3d9;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`).join('')}</table><p style="margin-top:25px"><a href="${escapeHtml(adminUrl)}" style="background:#4c583f;color:white;padding:13px 18px;text-decoration:none">Ouvrir l’administration</a></p></div>`,
      }),
    });
    if (!email.ok) {
      console.error('Notification email failed', email.status, await email.text());
      return json({ ok: true, emailSent: false }, 201);
    }
    return json({ ok: true, emailSent: true }, 201);
  } catch (error) {
    console.error('Enquiry function failed', error);
    return json({ error: 'Service unavailable' }, 500);
  }
});
