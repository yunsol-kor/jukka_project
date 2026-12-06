import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';

// Requires two separate confirmed test accounts in the intended Supabase project.
// Passwords belong only in the local shell environment, never in Vite variables.
const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'RLS_USER_A_EMAIL', 'RLS_USER_A_PASSWORD', 'RLS_USER_B_EMAIL', 'RLS_USER_B_PASSWORD'];
for (const key of required) if (!process.env[key]) throw new Error(`Missing ${key}`);
assert.ok(process.env.VITE_SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_'));
const client = () => createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const anon = client(), a = client(), b = client();
const added = [];
const ok = result => { if (result.error) throw result.error; return result.data; };
try {
  const ua = ok(await a.auth.signInWithPassword({ email: process.env.RLS_USER_A_EMAIL, password: process.env.RLS_USER_A_PASSWORD })).user;
  const ub = ok(await b.auth.signInWithPassword({ email: process.env.RLS_USER_B_EMAIL, password: process.env.RLS_USER_B_PASSWORD })).user;
  assert.notEqual(ua.id, ub.id, 'Use two distinct accounts');
  const ca = 'DEMO01', cb = 'DEMO02';
  for (const c of [a, b]) assert.equal(ok(await c.from('watchlist').select('*').in('stock_code', [ca, cb])).length, 0, 'Use test accounts without DEMO01/02 in watchlist');
  assert.ok(ok(await anon.from('research_cases').select('*')).length > 0);
  assert.equal((await anon.from('watchlist').select('*')).error?.code, '42501');
  assert.equal((await anon.from('watchlist').insert({ user_id: ua.id, stock_code: ca })).error?.code, '42501');
  assert.equal((await anon.from('watchlist').delete().eq('stock_code', ca)).error?.code, '42501');
  for (const [c, uid, code] of [[a, ua.id, ca], [b, ub.id, cb]]) {
    ok(await c.from('watchlist').insert({ user_id: uid, stock_code: code })); added.push([c, uid, code]);
  }
  assert.equal(ok(await a.from('watchlist').select('*').eq('user_id', ub.id)).length, 0);
  assert.equal(ok(await b.from('watchlist').select('*').eq('user_id', ua.id)).length, 0);
  assert.equal((await a.from('watchlist').insert({ user_id: ub.id, stock_code: ca })).error?.code, '42501');
  assert.equal(ok(await a.from('watchlist').delete().eq('user_id', ub.id).eq('stock_code', cb).select()).length, 0);
  assert.equal(ok(await b.from('watchlist').delete().eq('user_id', ua.id).eq('stock_code', ca).select()).length, 0);
  assert.equal(ok(await b.from('watchlist').select('*').eq('stock_code', cb)).length, 1);
  assert.equal((await a.from('watchlist').update({ user_id: ub.id }).eq('stock_code', ca)).error?.code, '42501');
  console.log('PASS: Hosted Supabase Auth + Data API: two real accounts isolated; anonymous/forged access denied.');
} finally {
  for (const [c, uid, code] of added) ok(await c.from('watchlist').delete().eq('user_id', uid).eq('stock_code', code));
  await Promise.all([a.auth.signOut(), b.auth.signOut()]);
}
