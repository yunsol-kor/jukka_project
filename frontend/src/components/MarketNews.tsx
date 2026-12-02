import {useEffect,useRef,useState} from 'react';
import {useFeed} from '../useFeed';
import {type Company} from '../domestic';
import {MarketNewsResult} from './MarketNewsResult';
import {ChevronDown} from 'lucide-react';
type Article={category?:string;publisher?:string;title:string;url:string;date?:string};
type Analysis={summary:string;facts:string[];scenarios:string[];risks:string[];schedule:string[];companies:{code:string;reason:string;stance?:string;catalyst?:string;risk?:string;condition?:string;invalidation?:string;horizon?:string;sources?:number[]}[]};
export type Result={coverage?:{requestedDays:number;articleCount:number;from:string|null;to:string|null;dayCount:number;priceCount:number};priceContext?:{code:string;asOf:string;change5Sessions:number|null;change20Sessions:number|null}[];analysis?:Analysis;rows:Article[];createdAt:string;error?:string};
function validResult(value:unknown):value is Result {
 const result=value as Result|undefined;
 return Boolean(result&&Array.isArray(result.rows)&&typeof result.analysis?.summary==='string'&&['facts','scenarios','risks','schedule','companies'].every(field=>Array.isArray(result.analysis![field as keyof Analysis])));
}
export function MarketNews({onSelect}:{onSelect:(c:Company)=>void}){
 const [category,setCategory]=useState('전체');
 const [publisher,setPublisher]=useState('전체');
 const [articleLimit,setArticleLimit]=useState(8);
 const [days,setDays]=useState(14);
 const [attempt,retry]=useState(0);
 const {data,failed}=useFeed<{rows:Article[];sources?:{publisher:string;available:boolean}[]}>('/api/market?topic=marketNews&attempt='+attempt,300000);
 const [result,setResult]=useState<Result>(),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>{const ctl=request.current;request.current=null;ctl?.abort();},[]);
 async function analyze(){
  const ctl=new AbortController();request.current?.abort();request.current=ctl;
  const deadline=setTimeout(()=>ctl.abort(),85000);
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/market?topic=marketDigest&days='+days,{method:'POST',signal:ctl.signal});
   const value=await response.json();
   if(!response.ok||value.error){if(validResult(value.last)&&!ctl.signal.aborted)setResult(value.last);throw Error(value.error||'뉴스 분석에 연결하지 못했어요.');}
   if(!validResult(value))throw Error('뉴스 분석 응답을 확인하지 못했어요. 다시 분석해 주세요.');
   if(!ctl.signal.aborted)setResult(value);
  }catch(reason){if(request.current===ctl)setError(ctl.signal.aborted?'분석 시간이 길어졌어요. 다시 분석해 주세요.':reason instanceof Error?reason.message:'분석 실패');}
  finally{clearTimeout(deadline);if(request.current===ctl)setBusy(false);}
 }
 const analysis=result?.analysis;
 const publishers=[...new Set((data?.rows||[]).map(row=>row.publisher).filter((value):value is string=>Boolean(value)))];
 const visibleArticles=(data?.rows||[]).filter(row=>(publisher==='전체'||row.publisher===publisher)&&(category==='전체'||row.category===category));
 return <section className="market-news-page">
 <div className="page-heading"><div><h1>시장 뉴스·AI 분석</h1><p>어떤 소식이 기회이고, 무엇을 조심해야 할까요?</p></div><button className="primary-button" disabled={busy} onClick={analyze}>{busy?'뉴스 읽는 중…':error?'뉴스 분석 다시 시도':analysis?'분석 새로고침':'AI 분석하기'}</button></div>
 <div className="analysis-period" aria-label="분석 기간">{[7,14,30].map(value=><button key={value} disabled={busy} aria-pressed={days===value} onClick={()=>{setDays(value);setResult(undefined);setError('')}}>최근 {value}일</button>)}</div>
 {error&&<p className="feedback error" role="alert">{error}</p>}
 {busy&&<p className="feedback" role="status">뉴스와 주가 자료를 모아 기대 요인·위험을 분석하고 있어요.</p>}
 {!analysis&&!busy&&!error&&<div className="news-analysis-intro"><strong>긴 기사 대신, 투자에 미칠 영향부터.</strong><p>위에서 기간을 고르고 AI 분석하기를 누르면 핵심·호재 가능성·주의할 점을 정리해 드려요.</p></div>}
 {analysis&&result&&<MarketNewsResult key={result.createdAt} result={result} onSelect={onSelect}/>}
 <details className="market-original-news"><summary><span>뉴스 원문 모아보기 <small>{data?visibleArticles.length+'건':'조회 중'}</small></span><ChevronDown size={17}/></summary><div>
 <div className="analysis-period" aria-label="뉴스 분야">{['전체','주식·증시','거시경제','기업·산업'].map(value=><button key={value} aria-pressed={category===value} onClick={()=>{setCategory(value);setArticleLimit(8)}}>{value==='전체'?'투자 뉴스 전체':value}</button>)}</div>
 <div className="publisher-toolbar"><label>언론사 <select value={publisher} onChange={event=>{setPublisher(event.target.value);setArticleLimit(8)}}>
 {['전체',...publishers].map(value=><option key={value}>{value}</option>)}</select></label>
 {data && <span>{publishers.length}개 매체 · 기사 {visibleArticles.length}건{data.sources?.some(source=>!source.available)?' · 일부 매체 연결 지연':''}</span>}</div>
 <div className="headline-list">
 {failed&&<p className="feedback error" role="alert">시장 뉴스 연결 실패 <button onClick={()=>retry(n=>n+1)}>다시 조회</button></p>}
 {!data&&!failed&&<p className="feedback" role="status">뉴스 조회 중</p>}
 {visibleArticles.slice(0,articleLimit).map(row=><article className="headline-item" key={row.url}><div className="headline-meta"><span>{row.publisher}</span><time>{row.date&&new Date(row.date).toLocaleString('ko-KR')}</time></div><a target="_blank" rel="noreferrer" href={row.url}>{row.title}</a></article>)}
 {data && visibleArticles.length===0 && <p className="feedback">선택한 조건에 맞는 기사가 없어요.</p>}
 {articleLimit<visibleArticles.length&&<button className="load-more" onClick={()=>setArticleLimit(n=>n+8)}>기사 더보기 · {articleLimit} / {visibleArticles.length}</button>}</div></div></details></section>;
}
