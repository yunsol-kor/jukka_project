import { createHmac, timingSafeEqual } from 'node:crypto';

export function readCookie(req, key) {
  const entry = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(key + '='));
  return entry?.slice(key.length + 1) || '';
}
export function cookie(key, value, age) {
  const secure = process.env.APP_ORIGIN?.startsWith('http://localhost:') ? '' : '; Secure';
  return key + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + secure;
}
export function sign(profile) {
  const data = Buffer.from(JSON.stringify(profile)).toString('base64url');
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(data).digest('base64url');
  return data + '.' + signature;
}
export function session(req) {
  try {
    const token = readCookie(req, 'jukka_session');
    const profile = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString());
    const expected = Buffer.from(sign(profile));
    if (expected.length === token.length && timingSafeEqual(expected, Buffer.from(token)) && profile.exp > Date.now()) return profile;
  } catch { /* Missing or expired cookie. */ }
  return null;
}
export function supabaseAuthConfigured() {
  return Boolean(process.env.VITE_SUPABASE_URL?.trim() && (process.env.VITE_SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_ANON_KEY)?.trim());
}
export async function authenticatedUser(req) {
  if (!supabaseAuthConfigured()) return session(req);
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || !/^Bearer \S+$/i.test(authorization)) return null;

  const url = process.env.VITE_SUPABASE_URL.trim().replace(/\/+$/, '');
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { authorization, apikey: (process.env.VITE_SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_ANON_KEY).trim() },
    signal: AbortSignal.timeout(5000),
  });
  if ([400, 401, 403].includes(response.status)) return null;
  if (!response.ok) throw new Error('Supabase Auth unavailable');

  const user = await response.json();
  // Keep existing subscriptions keyed by the verified Google account ID.
  const google = user.identities?.find(identity => identity.provider === 'google');
  const sub = google?.identity_data?.sub;
  return typeof sub === 'string' && sub && user.email && user.email_confirmed_at ? { sub, email: user.email } : null;
}
export async function redis(...command) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: 'POST', headers: { Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN, 'Content-Type':'application/json' },
    body: JSON.stringify(command)
  });
  const value = await response.json();
  if (!response.ok || value.error) throw new Error('Storage unavailable');
  return value.result;
}
export const shared = () => Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
export const canMail = () => Boolean(shared() && process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET && process.env.RESEND_API_KEY && process.env.REPORT_FROM && process.env.CRON_SECRET && process.env.OPENAI_API_KEY && process.env.APP_ORIGIN && (process.env.WEEKLY_UNSUBSCRIBE_SECRET || process.env.SESSION_SECRET)?.length >= 32);
