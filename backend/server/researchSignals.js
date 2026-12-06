import {marketCommunitySignals} from './marketCommunitySignals.js';
import {recentDisclosures} from './recentDisclosures.js';
import {discoverySeeds,balancedCompanies,balancedEvidence} from './candidateDiscovery.js';
import {classifyMarketNews} from './newsRelevance.js';
import {marketHeadlines} from './marketHeadlines.js';
import {stockNews,ranking} from './domesticMarket.js';
import {naverStockBars} from './naverStocks.js';
import {redis,shared} from './services.js';
import directory from '../../shared/domestic.json' with {type:'json'};
import {briefPeriod, newsInPeriod, koreanDate} from './briefPeriod.js';

const archive=new Map();
const snapshots=new Map();
function distinct(rows){
 const unique=new Map();
 for(const row of rows)if(row.url&&Number.isFinite(Date.parse(row.date))&&Date.parse(row.date)<=Date.now()+60000)unique.set(row.url,row);
 return [...unique.values()];
}
export async function researchSignals(days,code,options={}){
 const period=briefPeriod(Date.now(),days);
 const [headlines,screening,community]=await Promise.all([
  code?stockNews(code,period):marketHeadlines().then(result=>result.rows.filter(row=>row.analysisAllowed!==false)),
  code?Promise.resolve([]):Promise.allSettled(['KOSPI','KOSDAQ'].map(market=>ranking({market,metric:'value',limit:60}))),
  !code&&options.includeCommunity?marketCommunitySignals(days).catch(()=>({posts:[],sources:[{name:'네이버 증권 공개 종목토론',available:false,count:0}]})):Promise.resolve({posts:[],sources:[]})
 ]);
 const latest=headlines;
 const communitySeeds=balancedCompanies(community.posts,8);
 const seedMap=new Map([...communitySeeds,...(code?[]:discoverySeeds(latest,screening.flatMap(result=>result.status==='fulfilled'?[result.value]:[])))].map(row=>[row.code,row]));
 const seeds=[...seedMap.values()].slice(0,24);
 const [extra,filingResults]=await Promise.all([code?Promise.resolve([]):Promise.allSettled(seeds.map(async row=>(await stockNews(row.code,period,{maxPages:2})).map(article=>({...article,stockCode:row.code})))),Promise.allSettled(communitySeeds.slice(0,4).map(async stock=>(await recentDisclosures(stock,period)).rows.map(row=>({...row,type:'filing',stockCode:stock.code}))))]);
 const current=distinct([...latest.map(row=>({...row,type:'news'})),...extra.flatMap(result=>result.status==='fulfilled'?result.value.map(row=>({...row,type:'news'})):[]),...community.posts,...filingResults.flatMap(result=>result.status==='fulfilled'?result.value:[])]);
 let stored=[];
 if(shared()){
  try {stored=JSON.parse(await redis('GET','jukka:research:articles')||'[]');}catch{stored=[];}
 }
 const cutoff=Date.now()-30*86400000;
 const merged=distinct([...archive.values(),...stored,...current]).filter(row=>Date.parse(row.date)>=cutoff&&(code||classifyMarketNews(row.title)||['community','filing'].includes(row.type)&&directory.some(stock=>stock.code===row.stockCode))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,1500);
 archive.clear();for(const row of merged)archive.set(row.url,row);
 if(shared())await redis('SET','jukka:research:articles',JSON.stringify(merged),'EX',31*86400).catch(()=>null);
 const rows=newsInPeriod(merged,period).filter(row=>!code||current.some(item=>item.url===row.url));
 const balanced=options.includeCommunity?[...balancedEvidence(rows.filter(row=>row.type!=='community'),72),...balancedEvidence(rows.filter(row=>row.type==='community'),28)]:balancedEvidence(rows.filter(row=>row.type!=='community'),100);
 const candidates=code?directory.filter(row=>row.code===code):balancedCompanies(balanced,24);
 const prices=await Promise.allSettled(candidates.map(async row=>{
  let entry=snapshots.get(row.code);
  if(!entry||Date.now()-entry.at>3600000){
   const bars=await naverStockBars(row.code);entry={bars,at:Date.now()};snapshots.set(row.code,entry);
  }
  const bars=entry.bars;
  const last=bars.at(-1);
  if(!last||!Number.isFinite(last.close)||last.close<=0||!Number.isFinite(Date.parse(last.date))||Date.parse(last.date)>Date.now()+60000||Date.now()-Date.parse(last.date)>7*86400000)throw Error('No recent history');
  const change=count=>{const base=bars.at(-1-count);return base?Number(((last.close/base.close-1)*100).toFixed(2)):null;};
  const volume=typeof last.volume==='number'&&Number.isFinite(last.volume)&&last.volume>=0?last.volume:null;
  const previous20=bars.slice(-21,-1);
  const averageVolume20=previous20.length===20&&previous20.every(bar=>typeof bar.volume==='number'&&Number.isFinite(bar.volume)&&bar.volume>=0)?previous20.reduce((n,bar)=>n+bar.volume,0)/20:null;
  const volumeRatio20=volume!==null&&averageVolume20>0?Number((volume/averageVolume20).toFixed(2)):null;
  return {code:row.code,name:row.name,volume,averageVolume20,volumeRatio20,source:'네이버페이 증권 일봉',asOf:last.date,lastClose:last.close,change5Sessions:change(5),change20Sessions:change(20)};
 }));
 const dates=balanced.map(row=>Date.parse(row.date));
 return {rows:balanced,priceContext:prices.flatMap(result=>result.status==='fulfilled'?[result.value]:[]),
  coverage:{requestedDays:days,articleCount:balanced.filter(row=>!['community','filing'].includes(row.type)).length,communityPostCount:balanced.filter(row=>row.type==='community').length,filingCount:balanced.filter(row=>row.type==='filing').length,communitySources:community.sources,from:dates.length?new Date(Math.min(...dates)).toISOString():null,to:dates.length?new Date(Math.max(...dates)).toISOString():null,dayCount:new Set(balanced.map(row=>koreanDate(Date.parse(row.date)))).size,screenedCompanyCount:seeds.length,newsCompanyCount:candidates.length,markets:[...new Set(candidates.map(row=>row.market))],priceCount:prices.filter(result=>result.status==='fulfilled').length}};
}
