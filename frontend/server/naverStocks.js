// Public Naver Finance quotes. Never expose service credentials to the client.
const cache = new Map();
async function cached(key, load, ttl) {
  const entry = cache.get(key);
  if (entry && entry.until > Date.now()) return entry.value;
  const record={until:Infinity,value:null};
  const value=load().then(result=>{
    record.until=Date.now()+(typeof ttl==='function'?ttl(result):ttl);
    return result;
  }).catch(error=>{if(cache.get(key)===record)cache.delete(key);throw error;});
  record.value=value;
  if (cache.size >= 200) cache.delete(cache.keys().next().value);
  cache.set(key, record);
  return value;
}
async function request(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(8000), headers: {'User-Agent': 'Jukka/1.0', 'Accept': '*/*'}});
  if (!response.ok) throw Object.assign(new Error('Public quotes unavailable'),{status:response.status,retryAfter:response.headers.get('retry-after')});
  return response;
}
export function searchNaverStocks(query) {
  return cached('search:'+query, async () => {
    const url = new URL('https://ac.stock.naver.com/ac');
    url.search = new URLSearchParams({q: query, target: 'stock'}).toString();
    const data = await (await request(url)).json();
    if (!Array.isArray(data.items)) throw new Error('Invalid search response');
    return data.items.filter(row => row.nationCode === 'KOR' && /^[0-9][0-9A-Z]{5}$/.test(row.code) && ['KOSPI','KOSDAQ','KONEX'].includes(row.typeCode))
      .slice(0, 15).map(row => ({code: row.code, name: row.name, market: row.typeCode, mic: row.typeCode === 'KOSDAQ' ? 'XKOS' : row.typeCode === 'KONEX' ? 'XKON' : 'XKRX'}));
  }, 300000);
}
export function naverStockBars(code) {
  return cached('bars:'+code, async () => {
    const url = new URL('https://fchart.stock.naver.com/sise.nhn');
    url.search = new URLSearchParams({symbol: code, timeframe: 'day', count: '260', requestType: '0'}).toString();
    const xml = await (await request(url)).text();
    const rows = [...xml.matchAll(/<item\s+data="([^"]+)"/g)].map(match => {
      const [date, open, high, low, close, volume] = match[1].split('|');
      return {date: date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8), open: Number(open), high: Number(high), low: Number(low), close: Number(close), ...(volume!==undefined&&Number.isFinite(Number(volume))?{volume:Number(volume)}:{})};
    }).filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && [row.open,row.high,row.low,row.close].every(n=>Number.isFinite(n)&&n>0) && row.high>=Math.max(row.open,row.close) && row.low<=Math.min(row.open,row.close));
    return rows.sort((a,b)=>a.date.localeCompare(b.date));
  }, 300000);
}

export function naverCurrentQuote(code) {
  return cached('quote:'+code, async () => {
    const url = new URL('https://polling.finance.naver.com/api/realtime');
    url.searchParams.set('query', 'SERVICE_ITEM:'+code);
    const data = await (await request(url)).json();
    const row = data.result?.areas?.[0]?.datas?.find(item=>item.cd===code);
    if (!row || !Number.isFinite(row.nv) || row.nv<=0) throw new Error('Invalid current quote');
    return {pollingInterval:Math.max(1000,Number(data.result.pollingInterval)||7000),price:row.nv, change:['4','5'].includes(row.rf)?-Math.abs(row.cr):row.cr, difference:row.rf==='5'||row.rf==='4'?-Math.abs(row.cv):row.cv, marketStatus:row.ms, timestamp:new Date(data.result.time).toISOString(), source:'naver'};
  }, result=>result.pollingInterval);
}
export function naverIntradayBars(code) {
  return cached('intraday:'+code, async () => {
    const url = new URL('https://api.stock.naver.com/chart/domestic/item/'+code);
    url.searchParams.set('periodType','day');
    const data = await (await request(url)).json();
    if (!Array.isArray(data.priceInfos)) throw new Error('Invalid intraday response');
    const bars = data.priceInfos.map(row=>({date:row.localDateTime.slice(8,10)+':'+row.localDateTime.slice(10,12),open:row.openPrice,high:row.highPrice,low:row.lowPrice,close:row.currentPrice}))
      .filter(row=>[row.open,row.high,row.low,row.close].every(n=>Number.isFinite(n)&&n>0));
    return {bars, date:data.tradeBaseAt, previousClose:data.lastClosePrice, source:'naver'};
  }, 5000);
}
