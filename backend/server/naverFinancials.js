const cache = new Map();

export function parseNaverFinancials(data, code, annual) {
  const info = data?.financeInfo;
  if (!Array.isArray(info?.trTitleList) || !Array.isArray(info?.rowList)) throw Error('Invalid financial response');
  const amount = (title, key) => {
    const raw = info.rowList.find(row => row.title === title)?.columns?.[key]?.value;
    if (typeof raw !== 'string' || !/^-?[\d,]+(?:\.\d+)?$/.test(raw.trim())) return null;
    return Number(raw.replaceAll(',', '')) / 10000; // Provider: 억 원; app: 조 원.
  };
  return info.trTitleList.flatMap(period => {
    // Consensus columns are estimates, not reported earnings.
    if (period.isConsensus !== 'N' || !/^\d{6}$/.test(period.key)) return [];
    const revenue = amount('매출액', period.key), profit = amount('영업이익', period.key);
    if (revenue === null || profit === null) return [];
    const month = Number(period.key.slice(4));
    return [{year:Number(period.key.slice(0,4)), ...(annual ? {} : {quarter:Math.ceil(month/3)}),
      periodEnd:period.key.slice(0,4)+'-'+period.key.slice(4), revenue, profit, source:'naver', basis:annual?'annual':'single-quarter',
      document:'재무 실적', url:'https://stock.naver.com/domestic/stock/'+code+'/finance'}];
  });
}

export async function naverFinancials(code) {
  const previous = cache.get(code);
  if (previous && previous.until > Date.now()) return previous.promise;
  const entry = {until:Infinity};
  entry.promise = (async () => {
    const results = await Promise.allSettled(['annual','quarter'].map(async period => {
      const response = await fetch('https://m.stock.naver.com/api/stock/'+code+'/finance/'+period,
        {signal:AbortSignal.timeout(8000), headers:{'User-Agent':'Jukka/1.0'}});
      if (!response.ok) throw Error('Financial provider unavailable');
      return parseNaverFinancials(await response.json(), code, period==='annual');
    }));
    if (results.every(result=>result.status==='rejected')) throw Error('Financial provider unavailable');
    entry.until = Date.now()+1800000;
    return results.flatMap(result=>result.status==='fulfilled'?result.value:[])
      .sort((a,b)=>a.year-b.year || (a.quarter??4)-(b.quarter??4) || Number(!a.quarter)-Number(!b.quarter));
  })().catch(error=>{if(cache.get(code)===entry)cache.delete(code);throw error;});
  if (cache.size>=200) cache.delete(cache.keys().next().value);
  cache.set(code,entry);
  return entry.promise;
}
