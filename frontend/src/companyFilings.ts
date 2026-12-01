import { useEffect, useState } from 'react';

export type Filing = {
  year: number;
  quarter?: 1 | 2 | 3 | 4;
  revenue: number;
  profit: number;
  url: string;
  source?: 'dart' | 'issuer' | 'naver';
  periodEnd?: string;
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
  return filing.source === 'naver' ? '네이버 증권' : filing.source === 'issuer' ? issuer + ' 공식 자료' : 'OpenDART';
}

export function selectCompanyFilings(code: string, dart: Filing[]): Filing[] {
  const byPeriod = new Map<string, Filing>();
  const key = (report:Filing) => report.year + ':' + (report.quarter ?? 'annual');
  const verified = verifiedQuarter[code];
  for (const report of dart) byPeriod.set(key(report), { ...report, source: report.source ?? 'dart' });
  // Official issuer data is more precise than the rounded portal display.
  if (verified && byPeriod.get(key(verified))?.source !== 'dart') byPeriod.set(key(verified), { ...verified, source:'issuer' });
  return [...byPeriod.values()].sort((a,b)=>a.year-b.year || (a.quarter??4)-(b.quarter??4) || Number(!a.quarter)-Number(!b.quarter));
}

export function useCompanyFilings(code: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ code: string; rows: Filing[]; error:string }>();
  useEffect(() => {
    if (!/^[0-9][0-9A-Z]{5}$/.test(code)) return;
    const controller = new AbortController();
    let disposed=false;
    const timeout = setTimeout(()=>controller.abort(),20000);
    setResult(undefined);
    fetch('/api/market?topic=financials&code=' + code, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.rows)) throw Error();
        if (!controller.signal.aborted) setResult({ code, rows: data.rows, error:'' });
      })
      .catch(() => {
        if (!disposed) setResult({ code, rows: [], error:'재무 자료를 불러오지 못했어요. 다시 조회해 주세요.' });
      }).finally(()=>clearTimeout(timeout));
    return () => {disposed=true;clearTimeout(timeout);controller.abort();};
  }, [code,attempt]);

  const current=result?.code===code?result:undefined;
  return {rows:current?.rows??[],loading:Boolean(code)&&!current,error:current?.error??'',retry:()=>setAttempt(n=>n+1)};
}
