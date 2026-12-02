import {useEffect,useState} from 'react';
import {Sparkles,RefreshCw,Info} from 'lucide-react';
import {byCode,company,type Company} from '../domestic';
import {CompanyLogo} from './CompanyLogo';

type Candidate={code:string;stance:string;reason:string;catalyst?:string;risk:string;condition:string;invalidation?:string;horizon?:string;sources:number[]};
type Result={analysis?:{summary:string;companies:Candidate[]};rows:{title:string;url:string;date?:string;publisher?:string}[];priceContext?:{code:string;asOf:string;lastClose:number;change5Sessions:number|null;change20Sessions:number|null}[];createdAt?:string;coverage?:{articleCount:number;dayCount:number}};

export function MarketPicks({onSelect}:{onSelect:(stock:Company)=>void}){
  const [data,setData]=useState<Result>(),[busy,setBusy]=useState(true),[error,setError]=useState(''),[attempt,retry]=useState(0);
  useEffect(()=>{
    const ctl=new AbortController();let active=true;
    const deadline=setTimeout(()=>ctl.abort(),70000);setBusy(true);setError('');
    fetch('/api/market?topic=marketDigest&days=7',{method:'GET',signal:ctl.signal}).then(async response=>{
      const value=await response.json();if(!response.ok||value.error)throw Error(value.error||'후보 분석을 가져오지 못했어요.');
      if(!Array.isArray(value.rows))throw Error('후보 분석 형식을 확인하지 못했어요.');
      if(active)setData(value);
    }).catch(reason=>{if(active)setError(ctl.signal.aborted?'분석 시간이 길어졌어요. 다시 확인해 주세요.':reason instanceof Error?reason.message:'후보 분석을 가져오지 못했어요.');})
      .finally(()=>{clearTimeout(deadline);if(active)setBusy(false);});
    return()=>{active=false;clearTimeout(deadline);ctl.abort();};
  },[attempt]);
  const seen=new Set<string>();
  const candidates=(Array.isArray(data?.analysis?.companies)?data.analysis.companies:[]).filter(row=>{
    const price=data?.priceContext?.find(price=>price.code===row?.code);
    const ids=Array.isArray(row?.sources)?row.sources.filter(id=>{
      const article=data?.rows[id-1],date=Date.parse(article?.date||'');
      return Number.isInteger(id)&&article&&/^https?:\/\//.test(article.url)&&Number.isFinite(date)&&date<=Date.now()+60000&&Date.now()-date<=7*86400000;
    }):[];
    const date=Date.parse(price?.asOf||'');
    if(!byCode.has(row?.code)||seen.has(row.code)||!['관심 후보','관망'].includes(row.stance)||!row.reason||!row.risk||!row.condition||ids.length!==row.sources.length||!ids.length||!Number.isFinite(price?.lastClose)||!(price!.lastClose>0)||!Number.isFinite(date)||date>Date.now()+60000||Date.now()-date>7*86400000)return false;
    seen.add(row.code);return true;
  }).sort((a,b)=>Number(b.stance==='관심 후보')-Number(a.stance==='관심 후보')).slice(0,3);
  return <section className="market-picks" aria-label="AI 종목 후보" aria-busy={busy}>
    <header className="market-picks-heading"><div><span><Sparkles size={14}/>AI 종목 발견</span><h2>지금 살펴볼 만한 종목</h2><p>최근 7일 뉴스와 주가 흐름으로, 앞으로 확인할 후보를 추려요.</p></div><button disabled={busy} onClick={()=>retry(n=>n+1)}><RefreshCw size={14}/>{busy?'분석 중…':'후보 새로고침'}</button></header>
    <p className="market-picks-warning"><Info size={16}/><span><strong>미래 전망은 AI의 추정이며 틀릴 수 있어요.</strong> 결과를 그대로 믿고 투자하지 말고, 공시·실적과 감당할 손실 범위를 함께 확인하세요.</span></p>
    {busy&&!data&&<><p role="status" className="market-picks-status">뉴스의 기대 요인과 위험을 비교하고 있어요.</p><div className="market-picks-grid" aria-hidden="true">{[0,1,2].map(n=><div className="market-pick-skeleton" key={n}/>)}</div></>}
    {error&&<p className="market-picks-error" role="alert">{error}{data&&' 마지막 분석 결과를 표시해요.'}</p>}
    {!busy&&!error&&!candidates.length&&<p className="market-picks-status">현재 자료에서 근거가 연결된 후보를 추리지 못했어요. 확인되지 않은 종목을 임의로 추천하지 않아요.</p>}
    {candidates.length>0&&<div className="market-picks-grid">{candidates.map(row=>{
      const stock=byCode.get(row.code)!;const price=data!.priceContext!.find(price=>price.code===row.code)!;
      return <article className="market-pick-card" key={row.code}>
        <div className="market-pick-title"><CompanyLogo code={row.code}/><button onClick={()=>onSelect(company(stock))} aria-label={stock.name+' 투자 검토'}><strong>{stock.name}</strong><small>{row.code} · {stock.market}</small></button><span>{row.stance}</span></div>
        <p className="market-pick-reason">{row.reason}</p>
        <dl><div><dt>앞으로의 조건</dt><dd>{row.condition}</dd></div><div><dt>위험 요인</dt><dd>{row.risk}</dd></div></dl>
        <div className="market-pick-price"><span>{price.asOf} 일봉 가격 {price.lastClose.toLocaleString('ko-KR')}원</span><span>{row.horizon||'관찰 기간 추가 확인'}</span></div>
        <details><summary>예측 근거와 무효화 조건</summary>{row.catalyst&&<p>{row.catalyst}</p>}{row.invalidation&&<p>전망이 달라질 조건: {row.invalidation}</p>}<div>{row.sources.slice(0,3).map(id=>data!.rows[id-1]&&<a key={id} href={data!.rows[id-1].url} target="_blank" rel="noreferrer">근거 기사 {id}</a>)}</div></details>
        <button className="market-pick-open" onClick={()=>onSelect(company(stock))}>실적·투자 판단 보기</button>
      </article>;
    })}</div>}
    {data?.createdAt&&Number.isFinite(Date.parse(data.createdAt))&&<p className="market-picks-meta">{new Date(data.createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} 분석 · 기사 {data.coverage?.articleCount??data.rows.length}건 기준 · 뉴스·주가 중심의 관찰 후보예요.</p>}
  </section>;
}
