import { companies } from './research.js';

const reportCodes = { 1:'11013', 2:'11012', 3:'11014', 4:'11011' };

async function getFiling(corporation, year, quarter) {
  const query = new URLSearchParams({
    crtfc_key:process.env.DART_API_KEY, corp_code:corporation, bsns_year:String(year), reprt_code:reportCodes[quarter]
  });
  const response = await fetch('https://opendart.fss.or.kr/api/fnlttSinglAcnt.json?' + query, { signal: AbortSignal.timeout(6500) });
  const data = await response.json();
  if (!response.ok || !['000','013'].includes(data.status)) throw new Error('OpenDART data unavailable');
  const accounts = (data.list || []).filter(row => row.fs_div==='CFS' && ['IS','CIS'].includes(row.sj_div) && row.currency==='KRW');

  function account(pattern) {
    const row = accounts.find(item => pattern.test(String(item.account_nm ?? '').replace(/\s+/g, '')));
    const amount = row?.thstrm_amount?.replaceAll(',', '');
    return amount && Number.isFinite(Number(amount)) ? { amount:Number(amount)/1e12, receipt:row.rcept_no } : null;
  }
  const sales = account(/^매출액$|^수익\(매출액\)$|^영업수익$/);
  const profit = account(/^영업이익/);
  if (!sales || !profit || !/^\d{14}$/.test(sales.receipt)) return null;
  return {
    year, ...(quarter < 4 ? { quarter } : {}),
    receipt:sales.receipt, revenue:sales.amount, profit:profit.amount,
    url:'https://dart.fss.or.kr/dsaf001/main.do?rcpNo=' + sales.receipt,
  };
}

export async function financials(code) {
  const koreaNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const year = koreaNow.getUTCFullYear();
  const latestQuarter = Math.floor(koreaNow.getUTCMonth() / 3);
  const periods = [[year-2, 4], [year-1, 4]];
  for (let offset = 0; offset < 3; offset++) {
    const index = latestQuarter - offset;
    periods.push(index > 0 ? [year, index] : [year-1, index+3]);
  }
  const results = await Promise.allSettled(periods.map(([periodYear, quarter]) => getFiling(companies[code][1], periodYear, quarter)));
  if (results.every(result => result.status === 'rejected')) throw new Error('OpenDART data unavailable');
  return results.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : [])
    .sort((a,b) => a.year-b.year || (a.quarter ?? 4)-(b.quarter ?? 4));
}
