import {classifyMarketNews} from './newsRelevance.js';
import {marketHeadlines} from './marketHeadlines.js';
import {stockNews} from './domesticMarket.js';
import {naverStockBars} from './naverStocks.js';
import {redis,shared} from './services.js';
import directory from '../src/domestic.json' with {type:'json'};
import {briefPeriod} from './briefPeriod.js';

const archive=new Map();
const snapshots=new Map();
function distinct(rows){
 const unique=new Map();
 for(const row of rows)if(row.url&&Number.isFinite(Date.parse(row.date))&&Date.parse(row.date)<=Date.now()+60000)unique.set(row.url,row);
 return [...unique.values()];
}
export async function researchSignals(days,code){
 const period=briefPeriod(Date.now(),days);
 const latest=code?await stockNews(code,period):(await marketHeadlines()).rows.filter(row=>row.analysisAllowed!==false);
 const named=directory.filter(row=>row.name.length>=2&&latest.some(article=>article.title.includes(row.name))).slice(0,8);
 const extra=code?[]:await Promise.allSettled(named.map(row=>stockNews(row.code,period)));
 const current=distinct([...latest,...extra.flatMap(result=>result.status==='fulfilled'?result.value:[])]);
 let stored=[];
 if(shared()){
  try {stored=JSON.parse(await redis('GET','jukka:research:articles')||'[]');}catch{stored=[];}
 }
 const cutoff=Date.now()-30*86400000;
 const merged=distinct([...archive.values(),...stored,...current]).filter(row=>Date.parse(row.date)>=cutoff&&(code||classifyMarketNews(row.title))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,1500);
 archive.clear();for(const row of merged)archive.set(row.url,row);
 if(shared())await redis('SET','jukka:research:articles',JSON.stringify(merged),'EX',31*86400).catch(()=>null);
 const rows=merged.filter(row=>Date.parse(row.date)>=Date.now()-days*86400000&&(!code||current.some(item=>item.url===row.url)));
 // Balance days: a busy news day must not displace all earlier evidence.
 const grouped=new Map();
 for(const row of rows){const day=new Date(row.date).toISOString().slice(0,10);if(!grouped.has(day))grouped.set(day,[]);grouped.get(day).push(row);}
 const balanced=[...grouped.values()].flatMap(items=>items.slice(0,Math.max(4,Math.floor(100/grouped.size)))).slice(0,100);
 const candidates=directory.filter(row=>(code?row.code===code:row.name.length>=2&&balanced.some(article=>article.title.includes(row.name)))).sort((a,b)=>balanced.filter(article=>article.title.includes(b.name)).length-balanced.filter(article=>article.title.includes(a.name)).length).slice(0,12);
 const prices=await Promise.allSettled(candidates.map(async row=>{
  let entry=snapshots.get(row.code);
  if(!entry||Date.now()-entry.at>3600000){
   const bars=await naverStockBars(row.code);entry={bars,at:Date.now()};snapshots.set(row.code,entry);
  }
  const bars=entry.bars;
  const last=bars.at(-1);
  if(!last||!Number.isFinite(last.close)||last.close<=0||!Number.isFinite(Date.parse(last.date))||Date.parse(last.date)>Date.now()+60000||Date.now()-Date.parse(last.date)>7*86400000)throw Error('No recent history');
  const change=count=>{const base=bars.at(-1-count);return base?Number(((last.close/base.close-1)*100).toFixed(2)):null;};
  return {code:row.code,name:row.name,source:'네이버페이 증권 일봉',asOf:last.date,lastClose:last.close,change5Sessions:change(5),change20Sessions:change(20)};
 }));
 const dates=balanced.map(row=>Date.parse(row.date));
 return {rows:balanced,priceContext:prices.flatMap(result=>result.status==='fulfilled'?[result.value]:[]),
  coverage:{requestedDays:days,articleCount:balanced.length,from:dates.length?new Date(Math.min(...dates)).toISOString():null,to:dates.length?new Date(Math.max(...dates)).toISOString():null,dayCount:grouped.size,priceCount:prices.filter(result=>result.status==='fulfilled').length}};
}
