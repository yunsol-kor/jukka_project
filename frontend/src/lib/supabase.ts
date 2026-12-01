import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
// Never silently show local fixtures when a deployment is only partly configured.
if (Boolean(url) !== Boolean(key)) throw new Error('Supabase URL과 publishable key를 모두 설정하세요.');
if (key && !key.startsWith('sb_publishable_')) throw new Error('Supabase publishable key를 사용하세요.');
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
