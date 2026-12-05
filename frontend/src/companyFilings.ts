import { useEffect, useState } from 'react';

export type Filing = {
  year: number;
  stockCode?:string;
  businessYear?:number;
  reportCode?:string;
  reportName?:string;
  receipt?:string;
  periodStart?:string;
  basis?:'annual'|'single-quarter'|'cumulative';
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

export function filingPeriod(filing: Filing) {
  return filing.year + '년' + (filing.quarter ? ' ' + filing.quarter + '분기' : '');
}

export function filingDocument(filing: Filing) {
  return filing.document ?? (filing.quarter === 2 ? '반기보고서' : filing.quarter ? '분기보고서' : '사업보고서');
}

export function filingTitle(filing:Filing){const year=filing.businessYear??filing.year;if(filing.source==='naver')return filingPeriod(filing)+' 재무 실적';if(filing.source==='issuer')return filingPeriod(filing)+' '+filingDocument(filing);if(filing.reportCode==='11011'||!filing.quarter||filing.quarter===4)return year+'년 사업보고서';if(filing.reportCode==='11012'||filing.quarter===2)return year+'년 반기보고서';return year+'년 '+filing.quarter+'분기 보고서';}

export function filingSource(filing: Filing, issuer: string) {
  return filing.source === 'naver' ? '네이버 증권' : filing.source === 'issuer' ? issuer + ' 공식 자료' : 'OpenDART';
}

export function selectCompanyFilings(code: string, dart: Filing[]): Filing[] {
  const byPeriod = new Map<string, Filing>();
  const key = (report:Filing) => report.year + ':' + (report.quarter ?? 'annual');
  for(const report of dart){if(report.stockCode&&report.stockCode!==code)continue;if(!Number.isInteger(report.year)||!Number.isFinite(report.revenue)||!Number.isFinite(report.profit))continue;let url:URL;try{url=new URL(report.url);if(!['https:','http:'].includes(url.protocol))continue;}catch{continue;}const source=report.source??(url.hostname==='dart.fss.or.kr'?'dart':url.hostname.endsWith('naver.com')?'naver':'issuer');if(source==='dart'){const receipt=url.searchParams.get('rcpNo');if(url.origin!=='https://dart.fss.or.kr'||url.pathname!=='/dsaf001/main.do'||!/^\d{14}$/.test(receipt||'')||report.receipt&&report.receipt!==receipt)continue;}byPeriod.set(key(report),{...report,source});}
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
