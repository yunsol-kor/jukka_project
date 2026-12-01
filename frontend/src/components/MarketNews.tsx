import {useState} from 'react';
import {useFeed} from '../useFeed';
import {byCode,company,type Company} from '../domestic';
type Article={category?:string;publisher?:string;title:string;url:string;date?:string};
type Analysis={summary:string;facts:string[];scenarios:string[];risks:string[];schedule:string[];companies:{code:string;reason:string;stance?:string;catalyst?:string;risk?:string;condition?:string;invalidation?:string;horizon?:string;sources?:number[]}[]};
type Result={coverage?:{requestedDays:number;articleCount:number;from:string|null;to:string|null;dayCount:number;priceCount:number};priceContext?:{code:string;asOf:string;change5Sessions:number|null;change20Sessions:number|null}[];analysis?:Analysis;rows:Article[];createdAt:string;error?:string};
const clean=(text:string)=>text.replace(/\s*\[[\d,\s]+\]/g,'').trim();
export function MarketNews({onSelect}:{onSelect:(c:Company)=>void}){
 const [category,setCategory]=useState('전체');
 const [publisher,setPublisher]=useState('전체');
 const [articleLimit,setArticleLimit]=useState(20);
 const [days,setDays]=useState(14);
 const [attempt,retry]=useState(0);
 const {data,failed}=useFeed<{rows:Article[];sources?:{publisher:string;available:boolean}[]}>('/api/market?topic=marketNews&attempt='+attempt,300000);
 const [result,setResult]=useState<Result>(),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function analyze(){
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/market?topic=marketDigest&days='+days,{method:'POST'});
   const value=await response.json();
   if(!response.ok){if(value.last)setResult(value.last);throw Error(value.error);}
   setResult(value);
  }catch(reason){setError(reason instanceof Error?reason.message:'분석 실패');}
  finally{setBusy(false);}
 }
 const analysis=result?.analysis;
 const publishers=[...new Set((data?.rows||[]).map(row=>row.publisher).filter((value):value is string=>Boolean(value)))];
 const visibleArticles=(data?.rows||[]).filter(row=>(publisher==='전체'||row.publisher===publisher)&&(category==='전체'||row.category===category));
 return <section className="market-news-page">
 <div className="page-heading"><div><h1>시장 뉴스·AI 분석</h1><p>최근 뉴스와 주가 흐름으로 종목별 기대와 위험을 살펴보세요.</p></div><button className="primary-button" disabled={busy} onClick={analyze}>{busy?'종목 분석 중…':analysis?'분석 새로고침':'종목 시나리오 분석'}</button></div>
 <div className="analysis-period" aria-label="분석 기간">{[7,14,30].map(value=><button key={value} disabled={busy} aria-pressed={days===value} onClick={()=>{setDays(value);setResult(undefined);setError('')}}>최근 {value}일</button>)}</div>
 {error&&<p className="feedback error" role="alert">{error}</p>}
 {analysis&&<section className="brief-card" aria-label="시장 AI 요약">
 <div className="brief-title"><h2>종목 관찰 시나리오</h2><time>{new Date(result.createdAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})} 작성</time></div>
 {result.coverage&&<p className="coverage-note">요청 범위 최근 {result.coverage.requestedDays}일 · 실제 기사 {result.coverage.articleCount}개 / {result.coverage.dayCount}일치 · {result.coverage.from&&new Date(result.coverage.from).toLocaleDateString('ko-KR')}~{result.coverage.to&&new Date(result.coverage.to).toLocaleDateString('ko-KR')} · 주가 자료 {result.coverage.priceCount}개 종목{result.coverage.dayCount<Math.min(3,result.coverage.requestedDays)?' · 과거 자료가 부족해 판단을 보수적으로 표시합니다.':''}</p>}
 <p className="brief-summary">{clean(analysis.summary)}</p>
 <div className="brief-columns"><div><h3>확인된 소식</h3><ul>{analysis.facts.slice(0,3).map(text=><li key={text}>{clean(text)}</li>)}</ul></div><div><h3>기대 요인 · 조건부</h3><ul>{analysis.scenarios.slice(0,2).map(text=><li key={text}>{clean(text)}</li>)}</ul><h3>주의할 점</h3><ul>{analysis.risks.slice(0,2).map(text=><li key={text}>{clean(text)}</li>)}</ul></div></div>
 <div className="brief-candidates"><h3>기대·위험을 비교할 종목</h3><div>{analysis.companies.slice(0,6).map(row=>{
 const item=byCode.get(row.code);const price=result.priceContext?.find(value=>value.code===row.code);
 return item&&<article key={row.code}><span className={'stance '+(row.stance==='관심 후보'?'positive':row.stance==='주의'?'caution':'neutral')}>{row.stance||'관망'}</span><button onClick={()=>onSelect(company(item))}>{item.name}<small>{row.code}</small></button><p>{clean(row.reason)}</p><dl className="scenario-details"><dt>기대 요인</dt><dd>{row.catalyst||'추가 확인 필요'}</dd><dt>위험 요인</dt><dd>{row.risk||'추가 확인 필요'}</dd><dt>개선 조건</dt><dd>{row.condition||'추가 확인 필요'}</dd><dt>주의할 변화</dt><dd>{row.invalidation||'추가 확인 필요'}</dd></dl><small>{row.horizon||'관찰 기간 확인 필요'}</small>{price?<p className="stock-context">{price.asOf} 종가 기준<br/>5거래일 {price.change5Sessions??'자료 없음'}% · 20거래일 {price.change20Sessions??'자료 없음'}%</p>:<p className="stock-context">주가 흐름 자료 없음 · 뉴스 근거로만 관망</p>}<div>{row.sources?.map(number=>{const article=result.rows[number-1];return article&&<a key={number} href={article.url} target="_blank" rel="noreferrer">근거 기사 {number}</a>})}</div></article>;
 })}</div></div>
 <details className="brief-sources"><summary>근거 기사 · 확인할 일정</summary>{analysis.schedule.map(text=><p key={text}>{clean(text)}</p>)}{result.rows.map((row,index)=><a key={row.url} href={row.url} target="_blank" rel="noreferrer">[{index+1}] {row.title}</a>)}</details>
 </section>}
 <div className="analysis-period" aria-label="뉴스 분야">{['전체','주식·증시','거시경제','기업·산업'].map(value=><button key={value} aria-pressed={category===value} onClick={()=>{setCategory(value);setArticleLimit(20)}}>{value==='전체'?'투자 뉴스 전체':value}</button>)}</div>
 <div className="publisher-toolbar"><div>{['전체',...publishers].map(value=><button key={value} aria-pressed={publisher===value} onClick={()=>{setPublisher(value);setArticleLimit(20)}}>{value}</button>)}</div><p>{publishers.length}개 매체 · {visibleArticles.length}개 기사{data?.sources?.some(source=>!source.available)?' · 일부 매체 연결 지연':''}</p></div>
 <div className="headline-list">
 {failed&&<p className="feedback error" role="alert">시장 뉴스 연결 실패 <button onClick={()=>retry(n=>n+1)}>다시 조회</button></p>}
 {!data&&!failed&&<p className="feedback" role="status">뉴스 조회 중</p>}
 {visibleArticles.slice(0,articleLimit).map(row=><article className="headline-item" key={row.url}><div className="headline-meta"><span>{row.publisher}</span><time>{row.date&&new Date(row.date).toLocaleString('ko-KR')}</time></div><a target="_blank" rel="noreferrer" href={row.url}>{row.title}</a></article>)}
 {data?.rows?.length===0&&<p className="feedback">기사가 없어요.</p>}
 {articleLimit<visibleArticles.length&&<button className="load-more" onClick={()=>setArticleLimit(n=>n+20)}>기사 더보기 · {articleLimit} / {visibleArticles.length}</button>}</div></section>;
}
