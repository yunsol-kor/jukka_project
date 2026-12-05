import {formatUpdate} from './formatUpdate';
import {useEffect,useState} from 'react';
import {Sparkles,RefreshCw,Newspaper,ShieldAlert,ArrowUpRight,ChartColumn,ChevronDown,CircleCheck,MessageCircle} from 'lucide-react';
import {byCode,company,type Company} from '../domestic';
import {CompanyLogo} from './CompanyLogo';
type Candidate={code:string;stance:string;reason:string;catalyst?:string;risk:string;condition:string;invalidation?:string;horizon?:string;sources:number[]};
type Price={code:string;asOf:string;lastClose:number;change5Sessions:number|null;change20Sessions:number|null;volume?:number|null;averageVolume20?:number|null;volumeRatio20?:number|null};
type Result={analysis?:{summary:string;companies:Candidate[]};rows:{title:string;url:string;date?:string;publisher?:string;type?:'news'|'community'|'filing';stockCode?:string}[];priceContext?:Price[];createdAt?:string;coverage?:{articleCount:number;dayCount:number;screenedCompanyCount?:number;newsCompanyCount?:number;priceCount?:number;markets?:string[];communityPostCount?:number;filingCount?:number;communitySources?:{name:string;available:boolean;count:number}[]}};
const percent=(n:number)=>(n>0?'+':'')+n.toFixed(1)+'%';
export function MarketPicks({onSelect}:{onSelect:(stock:Company)=>void}){
 const [data,setData]=useState<Result>(),[busy,setBusy]=useState(true),[error,setError]=useState(''),[attempt,retry]=useState(0),[filter,setFilter]=useState<'all'|'interest'|'watch'>('all'),[market,setMarket]=useState('ALL');
 useEffect(()=>{const ctl=new AbortController();let active=true;const deadline=setTimeout(()=>ctl.abort(),70000);setBusy(true);setError('');
 fetch('/api/market?topic=marketDigest&days=7&sources=all',{method:'GET',signal:ctl.signal}).then(async response=>{const value=await response.json();if(!response.ok||value.error)throw Error(value.error||'후보 분석을 가져오지 못했습니다.');if(!Array.isArray(value.rows))throw Error('후보 분석 형식이 올바르지 않습니다.');if(active)setData(value);}).catch(reason=>{if(active)setError(ctl.signal.aborted?'분석 응답이 지연되고 있습니다. 다시 시도해 주세요.':reason instanceof Error?reason.message:'후보 분석 연결 실패');}).finally(()=>{clearTimeout(deadline);if(active)setBusy(false);});
 return()=>{active=false;clearTimeout(deadline);ctl.abort();};},[attempt]);
 const seen=new Set<string>();
 const candidates=(Array.isArray(data?.analysis?.companies)?data.analysis.companies:[]).filter(row=>{
  if(!row||!byCode.has(row.code)||seen.has(row.code)||!['관심 후보','관망'].includes(row.stance)||!['reason','risk','condition'].every(key=>typeof row[key as keyof Candidate]==='string'&&String(row[key as keyof Candidate]).trim())||!Array.isArray(row.sources)||!row.sources.length)return false;
  const price=data?.priceContext?.find(p=>p.code===row.code),date=Date.parse(price?.asOf||'');
  if(!Number.isFinite(price?.lastClose)||!(price!.lastClose>0)||!Number.isFinite(date)||date>Date.now()+60000||Date.now()-date>7*86400000)return false;
  if(!row.sources.every(id=>{const article=data?.rows[id-1],date=Date.parse(article?.date||'');return Number.isInteger(id)&&article&&/^https?:\/\//.test(article.url)&&Number.isFinite(date)&&date<=Date.now()+60000&&Date.now()-date<=7*86400000;}))return false;
  seen.add(row.code);return true;
 }).map(row=>row.sources.every(id=>data?.rows[id-1]?.type==='community')?{...row,stance:'관망'}:row).sort((a,b)=>Number(b.stance==='관심 후보')-Number(a.stance==='관심 후보')).slice(0,6);
 const interested=candidates.filter(c=>c.stance==='관심 후보').length,watched=candidates.length-interested;
 const visible=candidates.filter(c=>(filter==='all'||c.stance===(filter==='interest'?'관심 후보':'관망'))&&(market==='ALL'||byCode.get(c.code)?.market===market));
 const changeScale=Math.max(10,...candidates.flatMap(c=>{const p=data?.priceContext?.find(p=>p.code===c.code);return [p?.change5Sessions,p?.change20Sessions].filter((n):n is number=>typeof n==='number'&&Number.isFinite(n)).map(Math.abs);}));
 return <section className="market-picks picks-page" aria-label="AI 종목 후보" aria-busy={busy}>
 <header className="picks-page-heading"><div><span className="picks-page-eyebrow"><Sparkles size={14} aria-hidden="true"/>뉴스와 커뮤니티에서 찾는 투자 아이디어</span><h1>AI 종목 추천</h1><p>기업 뉴스·공시·공개 커뮤니티를 살펴보고 최근 주가와 함께 검토합니다.</p></div><button className="picks-refresh" disabled={busy} onClick={()=>retry(n=>n+1)}><RefreshCw size={15} aria-hidden="true"/>{busy?'분석 중…':'후보 새로고침'}</button></header>
 {busy&&!data&&<><p role="status" className="market-picks-status">기사와 주가 자료를 비교하고 있습니다.</p><div className="market-picks-grid" aria-hidden="true">{[0,1,2].map(n=><div className="market-pick-skeleton" key={n}><i/><i/><i/></div>)}</div></>}
 {error&&<p className="market-picks-error" role="alert">{error}{data&&' · 마지막 분석 결과를 표시합니다.'}</p>}
 {data&&<><div className="picks-results-heading"><div className="picks-filter" role="group" aria-label="후보 분류">{([['all','전체',candidates.length],['interest','관심 후보',interested],['watch','관망',watched]] as const).map(([key,label,count])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}<span>{count}</span></button>)}</div><label className="picks-market-select"><select aria-label="추천 후보 시장" value={market} onChange={event=>setMarket(event.target.value)}><option value="ALL">전체 시장</option><option value="KOSPI">KOSPI</option><option value="KOSDAQ">KOSDAQ</option></select></label>{data.createdAt&&Number.isFinite(Date.parse(data.createdAt))&&<time className="market-picks-meta">{formatUpdate(data.createdAt)} 업데이트</time>}</div>

 {data.analysis?.summary&&<details className="picks-market-context"><summary><Newspaper size={14} aria-hidden="true"/>시장 배경<ChevronDown size={14} aria-hidden="true"/></summary><p>{data.analysis.summary}</p></details>}</>}
 {!busy&&!error&&!candidates.length&&<div className="picks-empty"><ChartColumn size={28} aria-hidden="true"/><h2>확인된 후보가 없습니다</h2><p>현재 자료에서 근거가 연결된 후보를 추리지 못했습니다. 기사·시세가 확인된 종목만 표시합니다.</p></div>}
 {visible.length>0&&<div className="market-picks-grid">{visible.map(row=>{const stock=byCode.get(row.code)!,price=data!.priceContext!.find(p=>p.code===row.code)!;return <article className="market-pick-card" key={row.code}>
 <div className="market-pick-title"><CompanyLogo code={row.code}/><button onClick={()=>onSelect(company(stock))} aria-label={stock.name+' 투자 검토'}><strong>{stock.name}</strong><small>{row.code} · {stock.market}</small></button><span className={row.stance==='관심 후보'?'interest':'watch'}>{row.stance}</span></div>
 <div className="picks-provenance">{row.sources.every(id=>data!.rows[id-1].type==='community')?<><MessageCircle size={12} aria-hidden="true"/>커뮤니티 관찰 · 미확인 의견</>:row.sources.some(id=>data!.rows[id-1].type==='community')?<><MessageCircle size={12} aria-hidden="true"/>뉴스·커뮤니티 교차 검토</>:<><Newspaper size={12} aria-hidden="true"/>뉴스·공시 근거</>}</div><p className="market-pick-reason">{row.reason}</p>
 <div className="picks-price-heading"><strong>{price.lastClose.toLocaleString('ko-KR')}<small>원</small></strong><time dateTime={price.asOf}>{price.asOf.slice(0,10)} 종가</time></div>
 <p className="picks-change-heading">주가 등락률</p><div className="picks-price-changes" aria-label={stock.name+' 최근 주가 변화'}>{[{label:'5거래일 전 대비',value:price.change5Sessions},{label:'20거래일 전 대비',value:price.change20Sessions}].map(item=>{const value=typeof item.value==='number'&&Number.isFinite(item.value)?item.value:null;return <div key={item.label}><span>{item.label}</span><span className="picks-change-track" aria-hidden="true">{value!==null&&<i className={value>=0?'gain':'loss'} style={{left:(value<0?50-Math.abs(value)/changeScale*48:50)+'%',width:Math.abs(value)/changeScale*48+'%'}}/>}</span><b className={value===null||value===0?'price-flat':value>0?'price-up':'price-down'}>{value===null?'—':percent(value)}</b></div>;})}</div>
 {typeof price.volume==='number'&&Number.isFinite(price.volume)&&<div className="picks-volume"><span>거래량</span><strong>{price.volume.toLocaleString('ko-KR')}주</strong>{typeof price.volumeRatio20==='number'&&Number.isFinite(price.volumeRatio20)&&<small>직전 20거래일 평균 대비 <b>{price.volumeRatio20.toFixed(2)}배</b></small>}</div>}
 <dl className="picks-reasons"><div><dt><CircleCheck size={14} aria-hidden="true"/>확인할 조건</dt><dd>{row.condition}</dd></div><div><dt><ShieldAlert size={14} aria-hidden="true"/>위험 요인</dt><dd>{row.risk}</dd></div></dl>
 <details className="picks-evidence"><summary>근거·상세 보기<ChevronDown size={14} aria-hidden="true"/></summary>{row.catalyst&&<p>{row.catalyst}</p>}{row.invalidation&&<p>재검토 조건: {row.invalidation}</p>}{row.horizon&&<p>관찰 기간: {row.horizon}</p>}<div>{row.sources.map(id=><a key={id} aria-label={(data!.rows[id-1].type==='community'?'근거 게시글 ':data!.rows[id-1].type==='filing'?'근거 공시 ':'근거 기사 ')+id} href={data!.rows[id-1].url} target="_blank" rel="noreferrer"><Newspaper size={12} aria-hidden="true"/>{data!.rows[id-1].title}</a>)}</div></details>
 <button className="market-pick-open" onClick={()=>onSelect(company(stock))}>기업 상세 보기<ArrowUpRight size={15} aria-hidden="true"/></button>
 </article>;})}</div>}
 {data&&candidates.length>0&&visible.length===0&&<p className="market-picks-status">이 분류에 해당하는 후보가 없습니다.</p>}
 </section>;
}
