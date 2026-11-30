import type { SupabaseClient } from '@supabase/supabase-js';
import type { ResearchData } from '../researchContext';

export async function loadResearch(client: SupabaseClient): Promise<ResearchData> {
  const tables = ['research_cases', 'business_profiles', 'exposure_factors', 'disclosure_reports', 'earnings_events', 'research_queries'] as const;
  const rows = await Promise.all(tables.map(async table => {
    const { data, error } = await client.from(table).select('*').order('id');
    if (error) throw error;
    return data;
  }));
  const [cases, profiles, factors, reports, earnings, queries] = rows;
  return {
    cases: cases.map(r => r.payload),
    businesses: profiles.map(r => ({ ...r.payload, factors: factors.filter(f => f.stock_code === r.stock_code).map(f => f.payload) })),
    reports: reports.reduce<ResearchData['reports']>((all, r) => {
      (all[r.stock_code] ??= []).push(r.payload); return all;
    }, {}),
    earnings: earnings.map(r => r.payload),
    exampleQueries: queries.map(r => r.query),
  };
}

export async function loadWatchlist(client: SupabaseClient, userId: string): Promise<string[]> {
  const { data, error } = await client.from('watchlist').select('stock_code').eq('user_id', userId).order('created_at');
  if (error) throw error;
  return data.map(row => row.stock_code);
}

export async function changeWatchlist(client: SupabaseClient, userId: string, code: string, remove: boolean) {
  const result = remove
    ? await client.from('watchlist').delete().eq('user_id', userId).eq('stock_code', code)
    : await client.from('watchlist').insert({ user_id: userId, stock_code: code });
  if (result.error) throw result.error;
}
