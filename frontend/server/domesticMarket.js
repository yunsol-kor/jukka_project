import directory from '../src/domestic.json' with {type:'json'};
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
export async function stockNews(code) {
  const response=await fetch('https://m.stock.naver.com/api/news/stock/'+code+'?page=1&pageSize=10',{signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('News unavailable');
  const groups=await response.json();
  const plain=s=>s?.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
  const name=directory.find(row=>row.code===code)?.name;
  return groups.flatMap(group=>group.items||[]).filter(row=>!name||plain(row.title).replaceAll(' ','').includes(name.replaceAll(' ',''))).filter(row=>/^https?:\/\//.test(row.mobileNewsUrl)).slice(0,10).map(row=>{
    const date=row.datetime?.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/);
    return {title:plain(row.title),publisher:row.officeName,date:date?date[1]+'-'+date[2]+'-'+date[3]+'T'+date[4]+':'+date[5]+':00+09:00':undefined,url:row.mobileNewsUrl};
  });
}
