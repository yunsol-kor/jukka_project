import {classifyMarketNews} from './newsRelevance.js';
const feeds=[
 {url:'https://www.hankyung.com/feed/finance',publisher:'한국경제'},
 {url:'https://www.mk.co.kr/rss/30100041/',publisher:'매일경제'},
 {url:'https://www.sedaily.com/rss/finance',publisher:'서울경제'},
 {url:'https://www.fnnews.com/rss/r20/fn_realnews_stock.xml',publisher:'파이낸셜뉴스'},
 {url:'https://rss.mt.co.kr/mt_news.xml',publisher:'머니투데이',general:true},
 {url:'https://biz.chosun.com/arc/outboundfeeds/rss/?outputType=xml',publisher:'조선비즈'},
 {url:'https://www.yna.co.kr/rss/economy.xml',publisher:'연합뉴스',analysisAllowed:false}
];
let cached, pending;
function field(item,tag){
 const value=item.match(new RegExp('<'+tag+'[^>]*>([\\s\\S]*?)</'+tag+'>','i'))?.[1]||'';
 return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").trim();
}
export async function marketHeadlines(){
 if(cached&&Date.now()-cached.time<120000)return cached.value;
 if(pending)return pending;
 pending=(async()=>{
 const results=await Promise.allSettled(feeds.map(async feed=>{
 const response=await fetch(feed.url,{signal:AbortSignal.timeout(7000)});
 if(!response.ok)throw Error('RSS unavailable');
 const xml=await response.text();
 return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([,item])=>({title:field(item,'title'),url:field(item,'link'),date:field(item,'pubDate'),publisher:feed.publisher,analysisAllowed:feed.analysisAllowed!==false}))
 .map(row=>({...row,category:classifyMarketNews(row.title)})).filter(row=>row.category&&/^https:\/\//.test(row.url)&&Number.isFinite(Date.parse(row.date)));
 }));
 const collected=results.flatMap(result=>result.status==='fulfilled'?result.value.slice(0,35):[]);
 const seen=new Set();
 const rows=collected.filter(row=>{const key=row.title.replace(/[^가-힣a-zA-Z0-9]/g,'').toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 const sources=feeds.map((feed,index)=>({publisher:feed.publisher,available:results[index].status==='fulfilled'&&results[index].value.length>0}));
 if(!rows.length)throw Error('No news sources available');
 const value={rows,sources,fetchedAt:new Date().toISOString(),source:'언론사 공식 RSS'};
 cached={value,time:Date.now()};return value;
 })().finally(()=>pending=undefined);
 return pending;
}
