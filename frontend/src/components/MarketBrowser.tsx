import {HomeMarketHero} from './HomeMarketHero';
import {useSlidingIndicator} from './InterfaceMotion';
import {ChangeMagnitude} from './InvestmentVisuals';
import {useMonthlyReference} from '../useMonthlyReference';
import {useState} from 'react';
import {ArrowUpRight,BarChart3,Newspaper,Sparkles,ChevronDown,TrendingUp,TrendingDown,Activity,Coins} from 'lucide-react';
import {company,byCode,type Company} from '../domestic';
import {useFeed} from '../useFeed';
import {CompanyLogo} from './CompanyLogo';


const metrics={up:'상승률',down:'하락률',volume:'거래량',value:'거래대금'} as const;
type Metric=keyof typeof metrics;
const metricIcons={up:TrendingUp,down:TrendingDown,volume:Activity,value:Coins};
type Row={code:string;name:string;price:number;change:number;volume:number;value:number};
type Ranking={rows:Row[];status:string;asOf:string;total:number};
type News={rows:{title:string;url:string;publisher?:string}[]};
const number=(value:number)=>value.toLocaleString('ko-KR');
const signed=(value:number)=>(value>=0?'+':'')+value.toFixed(2)+'%';

export function MarketBrowser({onSelect,onNews,onPicks}:{onSelect:(c:Company)=>void;onNews?:()=>void;onPicks?:()=>void;mode?:'directory'|'ranking'}){
 const [metric,setMetric]=useState<Metric>('up');
 const tabsRef=useSlidingIndicator<HTMLDivElement>(metric,'button[aria-pressed="true"]');
 const [market,setMarket]=useState('ALL');
 const [limit,setLimit]=useState(20);
 const [attempt,retry]=useState(0);

 const {data,failed}=useFeed<Ranking>('/api/stocks?'+new URLSearchParams({topic:'rank',metric,market,limit:String(limit),attempt:String(attempt)}),60000);
 const volume=useFeed<Ranking>('/api/stocks?topic=rank&metric=volume&market=ALL&limit=10',60000);
 const news=useFeed<News>('/api/market?topic=marketNews',300000);
 const monthly=useMonthlyReference(data?.rows.map(row=>row.code)||[]);
 const valueLabel=metric==='value'?'당일 거래대금':'당일 거래량';
 function open(code:string){
  const item=byCode.get(code);
  if(item)onSelect(company(item));
 }
 return <section className="dashboard">
  <HomeMarketHero onPicks={onPicks} onNews={onNews}/>
  <div className="dashboard-layout">
   <div className="ranking-card">
    <div className="card-heading"><div><BarChart3 size={19}/><h2>국내 시장 순위</h2></div><span className="ranking-update"><Activity size={13} aria-hidden="true"/>1분마다 갱신</span></div>
    <div className="ranking-toolbar">
     <div className="ranking-tabs motion-tabs" ref={tabsRef}><span className="motion-tab-indicator" aria-hidden="true"/>{(Object.keys(metrics) as Metric[]).map(key=>{const Icon=metricIcons[key];return <button key={key} aria-pressed={metric===key} onClick={()=>{setMetric(key);setLimit(20)}}><Icon size={15} aria-hidden="true"/>{metrics[key]}</button>;})}</div>
     <label className="market-select"><select aria-label="시장" value={market} onChange={event=>{setMarket(event.target.value);setLimit(20)}}><option value="ALL">전체 시장</option><option>KOSPI</option><option>KOSDAQ</option></select><ChevronDown size={13}/></label>
    </div>
    {failed&&<div className="feedback error" role="alert">시장 정보를 갱신하지 못했어요. <button onClick={()=>retry(n=>n+1)}>다시 조회</button></div>}
    {!data&&!failed&&<div className="feedback" role="status">시장 순위를 불러오고 있어요.</div>}
    {data&&<>
     <div className="rank-table-wrap"><table className="rank-table">
      <colgroup><col className="rank-col"/><col className="company-col"/><col/><col/><col className="monthly-col"/><col/></colgroup>
      <thead><tr><th>순위</th><th>종목명</th><th>현재가<span className="rank-compact"> · 등락률</span></th><th>전일 등락</th><th>월간 등락</th><th>{valueLabel}</th></tr></thead>
      <tbody>{data.rows.map((row,index)=><tr key={row.code}>
       <td className={'rank-number '+(index<3?'top-rank':'')}>{index+1}</td>
       <td><button className="rank-company" onClick={()=>open(row.code)}><CompanyLogo code={row.code}/><span><strong>{row.name}</strong><small>{row.code}<i/> {byCode.get(row.code)?.market}</small></span></button>
         <span className="rank-compact rank-activity">{metric==='value'?'거래대금 '+number(Math.round(row.value/1000000))+'백만원':'거래량 '+number(row.volume)+'주'}</span></td>
       <td className="rank-price">{number(row.price)}<small>원</small><span className={'rank-compact rank-move '+(row.change>=0?'price-up':'price-down')}>{signed(row.change)}<ChangeMagnitude value={row.change}/></span></td>
       <td><span className={'change-cell '+(row.change>=0?'price-up':'price-down')}>{signed(row.change)}</span></td>
       <td className="rank-monthly">{(()=>{const baseline=monthly.rows[row.code];const percent=baseline&&row.price>0?(row.price/baseline.baselineClose-1)*100:null;return <span aria-label={row.name+' 월간 등락률'} className={percent===null?'price-flat':percent>0?'price-up':percent<0?'price-down':'price-flat'} title={baseline?'현재가와 '+baseline.baselineDate+' 종가 비교':baseline===undefined?'한 달 전 종가 조회 중':'한 달 전 종가 미확인'}>{percent===null?(baseline===undefined?'…':'—'):signed(percent)}</span>;})()}</td><td className="rank-metric">{metric==='value'?number(Math.round(row.value/1000000))+'백만':number(row.volume)+'주'}</td>
      </tr>)}</tbody>
     </table></div>
     {!data.rows.length&&<div className="feedback">조건에 맞는 종목이 없어요.</div>}
     {limit<data.total&&<button className="load-more" onClick={()=>setLimit(n=>n+20)}>종목 더보기 <ChevronDown size={15}/><span>{Math.min(limit,data.total)} / {number(data.total)}</span></button>}
     <div className="data-footer"><span>다음 금융 제공</span><time>{new Date(data.asOf).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})} 응답 기준</time></div>
    </>}
   </div>
   <aside className="dashboard-aside">
    {onPicks&&<section className="home-picks-link"><button onClick={onPicks} aria-label="AI 종목 추천 보러가기"><span className="home-picks-symbol"><Sparkles size={22} aria-hidden="true"/></span><small>뉴스·커뮤니티에서 찾는 투자 아이디어</small><strong>AI 종목 추천</strong><p>선정 이유와 위험 요인을 한눈에 비교하세요.</p><span className="home-picks-cta">추천 보러가기<ArrowUpRight size={16} aria-hidden="true"/></span></button></section>}
    <section className="aside-card"><div className="card-heading"><div><BarChart3 size={17}/><h2>많이 거래되는 종목</h2></div></div><p className="aside-caption">전체 시장 · 당일 누적 거래량</p>
     {volume.failed&&<p className="aside-caption">거래량 정보를 가져오지 못했어요.</p>}
     {!volume.data&&!volume.failed&&<p className="aside-caption" role="status">거래량 조회 중</p>}
     {(volume.data?.rows||[]).slice(0,5).map((row,index)=><button className="volume-company" key={row.code} onClick={()=>open(row.code)}><span className="volume-rank">{index+1}</span><CompanyLogo code={row.code} size="small"/><span><strong>{row.name}</strong><small>{number(row.volume)}주</small></span><b className={row.change>=0?'price-up':'price-down'}>{signed(row.change)}</b></button>)}
    </section>
    <section className="aside-card"><div className="card-heading"><div><Newspaper size={17}/><h2>시장 뉴스</h2></div><button className="icon-link" onClick={onNews} aria-label="시장 뉴스 전체 보기"><ArrowUpRight size={17}/></button></div>
     {(news.data?.rows||[]).slice(0,3).map(row=><a className="aside-news" key={row.url} href={row.url} target="_blank" rel="noreferrer"><small>{row.publisher}</small><strong>{row.title}</strong></a>)}
     {news.failed&&<p className="aside-caption">뉴스 연결을 확인하고 있어요.</p>}
     {!news.data&&!news.failed&&<p className="aside-caption" role="status">뉴스 조회 중</p>}
    </section>
   </aside>
  </div>
 </section>;
}
