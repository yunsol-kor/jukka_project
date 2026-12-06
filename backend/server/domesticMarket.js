import directory from '../../shared/domestic.json' with {type:'json'};
import { koreanDate, newsInPeriod } from './briefPeriod.js';
import {newsText} from './newsText.js';
const codes = new Set(directory.map(row=>row.code));
const snapshots = new Map();
async function loadMarket(market) {
  const [prices, status] = await Promise.all([
    fetch('https://finance.daum.net/api/quotes/stocks?market='+market+'&page=1&perPage=10000',{headers:{referer:'https://finance.daum.net/'},signal:AbortSignal.timeout(8000)}),
    fetch('https://m.stock.naver.com/api/stocks/up/'+market+'?pageSize=1',{signal:AbortSignal.timeout(8000)})
  ]);
  if (!prices.ok) throw Error('Market unavailable');
  const {data}=await prices.json();
  if(!Array.isArray(data)||data.length<500) throw Error('Incomplete market');
  const rows=data.map(item=>({code:item.symbolCode?.slice(1),name:item.name,price:item.tradePrice,change:Math.abs(item.changeRate)*100*(item.change==='FALL'?-1:1),volume:item.accTradeVolume,value:item.accTradePrice})).filter(item=>codes.has(item.code));
  return {rows,asOf:prices.headers.get('date'),status:status.ok?(await status.json()).marketStatus:'UNKNOWN'};
}
export async function ranking(query) {
  const {market='KOSPI',metric='up'}=query;
  if(market==='ALL'){
    const [a,b]=await Promise.all(['KOSPI','KOSDAQ'].map(market=>ranking({...query,market,limit:3000})));
    const field=['up','down'].includes(metric)?'change':metric;
    const rows=[...a.rows,...b.rows].sort((x,y)=>(metric==='down'?1:-1)*(x[field]-y[field]));
    return {rows:rows.slice(0,Number(query.limit)||10),total:rows.length,asOf:a.asOf<b.asOf?a.asOf:b.asOf,status:a.status===b.status?a.status:'UNKNOWN'};
  }
  if(!['KOSPI','KOSDAQ'].includes(market)||!['up','down','volume','value'].includes(metric)) throw Error('Invalid filter');
  let entry=snapshots.get(market);
  if(!entry||entry.until<Date.now()){
    entry={until:Date.now()+60000,promise:loadMarket(market).catch(error=>{snapshots.delete(market);throw error;})};
    snapshots.set(market,entry);
  }
  const {rows,asOf,status}=await entry.promise;
  const field=['up','down'].includes(metric)?'change':metric;
  const sorted=rows.filter(row=>Number.isFinite(row[field])&&(metric==='up'?row.change>0:metric==='down'?row.change<0:true))
    .sort((a,b)=>(metric==='down'?1:-1)*(a[field]-b[field])||a.code.localeCompare(b.code));
  const limit=Math.min(3000,Math.max(10,Number(query.limit)||10));
  return {rows:sorted.slice(0,limit),total:sorted.length,asOf,status};
}
function newsDate(value) {
  const raw = String(value ?? '');
  const parts = raw.match(/^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2})?)?$/);
  const stamp = parts
    ? `${parts[1]}-${parts[2]}-${parts[3]}T${parts[4] || '00'}:${parts[5] || '00'}:${parts[6] || '00'}+09:00`
    : /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(raw) ? raw.replace(' ', 'T') + '+09:00' : raw;
  return Number.isFinite(Date.parse(stamp)) ? stamp : undefined;
}

export async function stockNews(code, period, options={}) {
  const name = directory.find(row => row.code === code)?.name.replaceAll(' ', '').toLowerCase();
  const pageSize = period ? 30 : 10;
  const signal = AbortSignal.timeout(period ? 10000 : 8000);
  const articles = new Map();
  let previousTail;
  for (let page = 1; page <= (period ? Math.max(1,Math.min(5,options.maxPages||5)) : 1); page++) {
    const url = 'https://m.stock.naver.com/api/news/stock/' + code + '?page=' + page + '&pageSize=' + pageSize;
    let groups;
    try {
      const response = await fetch(url, {signal});
      if (!response.ok) throw Error('News unavailable');
      groups = await response.json();
      if (!Array.isArray(groups)) throw Error('Invalid stock news');
    } catch (error) {
      if (period && newsInPeriod([...articles.values()], period).length) break;
      throw error;
    }
    const items = groups.flatMap(group => group.items || []);
    if (groups.length && !items.length) throw Error('Invalid stock news groups');
    const dates = [];
    for (const item of items) {
      const date = newsDate(item.datetime);
      if (date) dates.push(koreanDate(Date.parse(date)));
      const title = newsText(item.title);
      if (!title || (name && !title.replaceAll(' ', '').toLowerCase().includes(name))) continue;
      const url = item.mobileNewsUrl || (/^\d+$/.test(item.officeId) && /^\d+$/.test(item.articleId)
        ? 'https://n.news.naver.com/mnews/article/' + item.officeId + '/' + item.articleId : '');
      if (/^https?:\/\//.test(url)) articles.set(url, {title, publisher: item.officeName, date, url});
    }
    if (!period) break;
    if (items.length && !dates.length) throw Error('Stock news dates unavailable');
    const last = items.at(-1);
    const tail = last && [last.datetime, last.title, last.articleId].join('|');
    if (!last || tail === previousTail || dates.every(day => day < period.start) || newsInPeriod([...articles.values()], period).length >= 10) break;
    previousTail = tail;
  }
  const rows = [...articles.values()];
  return (period ? newsInPeriod(rows, period) : rows).slice(0, 10);
}
