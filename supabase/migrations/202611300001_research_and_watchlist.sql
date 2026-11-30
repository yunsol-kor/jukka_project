begin;

-- Independent from the legacy Spring/JPA tables. Auth identities belong to Supabase.
create table public.stock_catalog (
  code text primary key,
  name text not null
);

-- JSONB preserves the existing example content structure; keys/FKs are relational.
create table public.research_cases (
  id text primary key,
  stock_code text not null references public.stock_catalog(code),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create table public.business_profiles (
  id text primary key,
  stock_code text not null unique references public.stock_catalog(code),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create table public.exposure_factors (
  id text primary key,
  stock_code text not null references public.stock_catalog(code),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create index exposure_factors_stock on public.exposure_factors(stock_code);
create table public.disclosure_reports (
  id text primary key,
  stock_code text not null references public.stock_catalog(code),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create index disclosure_reports_stock on public.disclosure_reports(stock_code);
create table public.earnings_events (
  id text primary key,
  stock_code text not null references public.stock_catalog(code),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create index earnings_events_stock on public.earnings_events(stock_code);
create table public.research_queries (
  id text primary key,
  query text not null
);

create table public.watchlist (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stock_code text not null references public.stock_catalog(code),
  created_at timestamptz not null default now(),
  primary key (user_id, stock_code)
);

-- Explicit privileges also override any broad Supabase default table grants.
revoke all on public.stock_catalog, public.research_cases, public.business_profiles,
  public.exposure_factors, public.disclosure_reports, public.earnings_events,
  public.research_queries, public.watchlist from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.stock_catalog, public.research_cases, public.business_profiles,
  public.exposure_factors, public.disclosure_reports, public.earnings_events,
  public.research_queries to anon, authenticated;
grant select, insert, delete on public.watchlist to authenticated;

alter table public.stock_catalog enable row level security;
alter table public.research_cases enable row level security;
alter table public.business_profiles enable row level security;
alter table public.exposure_factors enable row level security;
alter table public.disclosure_reports enable row level security;
alter table public.earnings_events enable row level security;
alter table public.research_queries enable row level security;
alter table public.watchlist enable row level security;

create policy stock_catalog_read on public.stock_catalog for select to anon, authenticated using (true);
create policy research_cases_read on public.research_cases for select to anon, authenticated using (true);
create policy business_profiles_read on public.business_profiles for select to anon, authenticated using (true);
create policy exposure_factors_read on public.exposure_factors for select to anon, authenticated using (true);
create policy disclosure_reports_read on public.disclosure_reports for select to anon, authenticated using (true);
create policy earnings_events_read on public.earnings_events for select to anon, authenticated using (true);
create policy research_queries_read on public.research_queries for select to anon, authenticated using (true);

create policy watchlist_read_own on public.watchlist for select to authenticated
  using ((select auth.uid()) = user_id);
create policy watchlist_insert_own on public.watchlist for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy watchlist_delete_own on public.watchlist for delete to authenticated
  using ((select auth.uid()) = user_id);
-- No UPDATE policy or privilege: ownership cannot be reassigned.

commit;
