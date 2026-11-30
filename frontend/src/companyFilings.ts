import { useEffect, useState } from 'react';

export type Filing = {
  year: number;
  quarter?: 1 | 2 | 3;
  revenue: number;
  profit: number;
  url: string;
  source?: 'dart' | 'issuer';
  date?: string;
  dateLabel?: string;
  document?: string;
};

const verifiedQuarter: Record<string, Filing> = {
  '005930': {
    year: 2026, quarter: 3, revenue: 195.253209, profit: 107.440482,
    url: 'https://images.samsung.com/kdp/ir/financial-info/2026/2026_con_quarter03_all.pdf',
    date: '2026-11-13', dateLabel: '검토보고서일', document: '연결재무제표',
  },
  '000660': {
    year: 2026, quarter: 3, revenue: 104.6155, profit: 83.3338,
    url: 'https://news.skhynix.com/en/q3-2026-business-results/',
    date: '2026-10-28', document: '실적 발표 자료',
  },
  '035420': {
    year: 2026, quarter: 3, revenue: 3.4724, profit: .4513,
    url: 'https://www.navercorp.com/media/pressReleasesDetail?seq=10034879',
    date: '2026-11-12', document: '실적 발표 자료',
  },
  '005380': {
    year: 2026, quarter: 3, revenue: 45.1102, profit: 2.6772,
    url: 'https://www.hyundaimotorgroup.co.kr/ko/news/hyundai-motor-company-2026-q3-earnings',
    date: '2026-10-29', document: '실적 발표 자료',
  },
  '373220': {
    year: 2026, quarter: 3, revenue: 9.6434, profit: .756,
    url: 'https://www.lg.co.kr/media/release/30741',
    date: '2026-11-03', document: '실적 발표 자료',
  },
};

export function filingPeriod(filing: Filing) {
  return filing.year + '년' + (filing.quarter ? ' ' + filing.quarter + '분기' : '');
}

export function filingDocument(filing: Filing) {
  return filing.document ?? (filing.quarter === 2 ? '반기보고서' : filing.quarter ? '분기보고서' : '사업보고서');
}

export function filingSource(filing: Filing, issuer: string) {
  return filing.source === 'issuer' ? issuer + ' 공식 자료' : 'OpenDART';
}

export function selectCompanyFilings(code: string, dart: Filing[]): Filing[] {
  const byPeriod = new Map<number, Filing>();
  const verified = verifiedQuarter[code];
  if (verified) byPeriod.set(verified.year * 4 + (verified.quarter ?? 4), { ...verified, source: 'issuer' });
  for (const report of dart) byPeriod.set(report.year * 4 + (report.quarter ?? 4), { ...report, source: 'dart' });
  return [...byPeriod.entries()].sort(([a], [b]) => a - b).map(([, report]) => report);
}

export function useCompanyFilings(code: string) {
  const [result, setResult] = useState<{ code: string; rows: Filing[] }>();
  useEffect(() => {
    if (!/^\d{6}$/.test(code)) return;
    const controller = new AbortController();
    fetch('/api/market?topic=financials&code=' + code, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setResult({ code, rows: Array.isArray(data.rows) ? data.rows : [] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ code, rows: [] });
      });
    return () => controller.abort();
  }, [code]);

  return result?.code === code ? result.rows : [];
}
