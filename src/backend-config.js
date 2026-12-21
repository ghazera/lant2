export const backendUrl = import.meta.env.VITE_SUPABASE_URL || '';
export const backendKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const backendConfigured = Boolean(backendUrl && backendKey);
