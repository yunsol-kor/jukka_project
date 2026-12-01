import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Execute the unmodified migration/seed on PostgreSQL (WASM). Only Supabase's
// platform-owned auth schema and JWT claim function are supplied by this harness.
const db = new PGlite();
const a = '00000000-0000-4000-8000-000000000001';
const b = '00000000-0000-4000-8000-000000000002';
try {
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${a}'), ('${b}');
  `);
  await db.exec(readFileSync(new URL('../../supabase/migrations/202611300001_research_and_watchlist.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../../supabase/migrations/202612010001_domestic_catalog.sql',import.meta.url),'utf8'));
  const seed = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');
  await db.exec(seed);
  await db.exec(seed); // Rerunning seed must preserve identities and be idempotent.
  const as = async (role, id = '') => {
    await db.exec(`reset role; set role ${role};`);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  };
  const denied = async sql => assert.rejects(db.query(sql), e => e.code === '42501');
  await as('anon');
  for (const table of ['stock_catalog', 'research_cases', 'business_profiles', 'exposure_factors', 'disclosure_reports', 'earnings_events', 'research_queries']) {
    assert.ok((await db.query(`select * from public.${table}`)).rows.length > 0, `${table}: anonymous read`);
    await denied(`delete from public.${table}`);
  }
  await denied('select * from public.watchlist');
  await denied(`insert into public.watchlist(user_id, stock_code) values ('${a}', '005930')`);
  await denied('delete from public.watchlist');

  await as('authenticated', a);
  await db.query("insert into public.watchlist(stock_code) values ('005930')");
  await denied(`insert into public.watchlist(user_id, stock_code) values ('${b}', 'DEMO01')`);
  await denied('delete from public.research_cases');
  await denied(`update public.watchlist set user_id = '${b}'`);

  await as('authenticated', b);
  assert.equal((await db.query('select * from public.watchlist')).rows.length, 0, 'B cannot read A');
  await db.query("insert into public.watchlist(stock_code) values ('000660'), ('005930')");
  assert.equal((await db.query(`delete from public.watchlist where user_id = '${a}' returning *`)).rows.length, 0, 'B cannot delete A');

  await as('authenticated', a);
  await db.query("insert into public.watchlist(stock_code) values ('069540')");
  assert.equal((await db.query("select stock_code from public.watchlist where stock_code='069540'")).rows[0].stock_code,'069540');
  await db.query("delete from public.watchlist where stock_code='069540'");
  const own = (await db.query('select * from public.watchlist')).rows;
  assert.equal(own.length, 1); assert.equal(own[0].user_id, a);
  assert.equal((await db.query(`select * from public.watchlist where user_id = '${b}'`)).rows.length, 0, 'A cannot read B even with explicit filter');
  assert.equal((await db.query(`delete from public.watchlist where user_id = '${b}' returning *`)).rows.length, 0, 'A cannot delete B');
  assert.equal((await db.query("delete from public.watchlist where stock_code = '005930' returning *")).rows.length, 1, 'A can delete own row');
  await as('authenticated', b);
  assert.equal((await db.query('select * from public.watchlist')).rows.length, 2, 'A deletion leaves B intact');
  await as('authenticated');
  assert.equal((await db.query('select * from public.watchlist')).rows.length, 0, 'Missing identity reads nothing');
  await denied("insert into public.watchlist(stock_code) values ('DEMO03')");
  console.log('PASS: PostgreSQL RLS — public research, anonymous denial, A/B isolated reads/inserts/deletes, forged owner denial, update denial, seed rerun.');
} finally { await db.close(); }
