import {AnalysisLauncher} from './AnalysisLauncher';
import {StockAnalysisOverview,type StockAssessment} from './StockAnalysisOverview';
import {Sparkles,BarChart3,Newspaper,MessageCircle,ShieldAlert,CircleCheck} from 'lucide-react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {AnalysisMeta} from './AnalysisMeta';
import {RecentBrief} from './StockBrief';
import type {CurrentQuote} from '../marketPrices';
type Source={title:string;url:string;date?:string;source?:string};
type Finding={text:string;sources:number[]};
type Investment=StockAssessment;
type Digest={analysis?:{summary:string;facts?:string[];scenarios?:string[];risks?:string[]};summary?:string;rows:Source[];createdAt?:string};
type Community={groups:{label:string;posts:Source[]}[];sources:{name:string;url?:string;available:boolean}[];collectedAt?:string};
type Reaction={code:string;summary:string;claims:{claim:string;reason:string;counterpoint:string;checkNext:string;postSources:number[];evidenceSources:number[];verification:string}[];posts:Source[];evidence:Source[];createdAt:string};
const validSource=(v:unknown):v is Source=>Boolean(v&&typeof v==='object'&&'title' in v&&typeof v.title==='string'&&'url' in v&&typeof v.url==='string'&&/^https?:\/\//.test(v.url));
class AnalysisResponseError extends Error {}
function usePart<T>(url:string,method:'GET'|'POST',validate:(value:unknown)=>value is T){
 const [state,setState]=useState<{data?:T;busy:boolean;error:string}>({busy:false,error:''});
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{request.current?.abort();request.current=null;setState({busy:false,error:''});return()=>{request.current?.abort();request.current=null;};},[url]);
 const load=useCallback(async()=>{const ctl=new AbortController();request.current?.abort();request.current=ctl;const timer=setTimeout(()=>ctl.abort(),method==='GET'?30000:70000);setState(s=>({...s,busy:true,error:''}));try{const response=await fetch(url,{method,signal:ctl.signal});const result:unknown=await response.json();if(!response.ok){const message=result&&typeof result==='object'&&'error' in result&&typeof result.error==='string'?result.error.trim().slice(0,240):'';throw new AnalysisResponseError(message||'자료를 불러오지 못했어요.');}if(!validate(result))throw new AnalysisResponseError('분석 결과 형식을 확인하지 못했어요. 다시 시도해 주세요.');if(!ctl.signal.aborted){setState({data:result,busy:false,error:''});return result;}}catch(error){if(request.current===ctl)setState(s=>({...s,busy:false,error:ctl.signal.aborted?'응답이 늦어지고 있어요. 다시 시도해 주세요.':error instanceof AnalysisResponseError?error.message:'자료를 불러오지 못했어요.'}));}finally{clearTimeout(timer);}return undefined;},[url,method,validate]);
 return {...state,load};
}
function Links({ids,rows,label='근거'}:{ids:number[];rows:Source[];label?:string}){return <span className="analysis-source-links">{[...new Set(ids)].filter(i=>Number.isInteger(i)&&i>0&&validSource(rows[i-1])).map(i=><a key={i} href={rows[i-1].url} target="_blank" rel="noreferrer" aria-label={label+' '+i+': '+rows[i-1].title}>{label} {i}</a>)}</span>;}
export function UnifiedAnalysis({code,currentQuote,quoteDelayed}:{code:string;currentQuote?:CurrentQuote;quoteDelayed?:boolean}){
 const [days,setDays]=useState(7);
 const [selected,setSelected]=useState<'stock'|'news'|'community'>('stock');
 const categoryNames={stock:'종목 분석',news:'뉴스 분석',community:'커뮤니티 분석'};
 const categoryName=categoryNames[selected];

 const categoryIcons={stock:BarChart3,news:Newspaper,community:MessageCircle};
 const validInvestment=useCallback((value:unknown):value is Investment=>{const v=value as Investment;return Boolean(v&&v.code===code&&typeof v.summary==='string'&&Array.isArray(v.positives)&&Array.isArray(v.risks)&&Array.isArray(v.sources)&&Array.isArray(v.conditions));},[code]);
 const validDigest=useCallback((value:unknown):value is Digest=>{const v=value as Digest;return Boolean(v&&Array.isArray(v.rows)&&typeof(v.analysis?.summary??v.summary)==='string');},[]);
 const validCommunity=useCallback((value:unknown):value is Community=>{const v=value as Community;return Boolean(v&&Array.isArray(v.groups)&&v.groups.every(g=>g&&Array.isArray(g.posts))&&Array.isArray(v.sources));},[]);
 const validReaction=useCallback((value:unknown):value is Reaction=>{const v=value as Reaction;return Boolean(v&&v.code===code&&typeof v.summary==='string'&&Array.isArray(v.claims)&&Array.isArray(v.posts)&&Array.isArray(v.evidence));},[code]);
 const investment=usePart('/api/market?topic=investmentAssessment&code='+code,'POST',validInvestment);
 const news=usePart('/api/market?code='+code+'&topic=digest&days='+days,'POST',validDigest);
 const community=usePart('/api/market?topic=community&code='+code,'GET',validCommunity);
 const reaction=usePart('/api/market?topic=communityAnalysis&code='+code,'POST',validReaction);
 useEffect(()=>{void community.load();},[community.load]);
 async function loadReaction(){const raw=community.data||await community.load();if(!raw)return;const count=raw.groups.reduce((n,g)=>n+g.posts.length,0);if(count)await reaction.load();}
 async function analyze(kind=selected){if(kind==='stock')await investment.load();else if(kind==='news')await news.load();else await loadReaction();}
 const data=selected==='stock'?investment.data:undefined,articleAnalysis=selected==='news'?news.data?.analysis:undefined;
 const hasResults=Boolean(selected==='stock'?investment.data:selected==='news'?news.data:reaction.data);
 const summary=selected==='stock'?data?.entry?.reason||data?.summary:selected==='news'?articleAnalysis?.summary||news.data?.summary:reaction.data?.summary;
 const busy=selected==='stock'?investment.busy:selected==='news'?news.busy:community.busy||reaction.busy;
 const positives=data?.positives||[],risks=data?.risks||[];
 const postCount=community.data?.groups.reduce((n,g)=>n+g.posts.length,0);
 const communityUnavailable=Boolean(community.data?.sources.length&&community.data.sources.every(source=>!source.available));
 function feedback(label:string,part:{busy:boolean;error:string;load:()=>Promise<unknown>},retry=part.load){return <>{part.busy&&<p role="status">{label} 확인 중</p>}{part.error&&<div className="analysis-part-error" role="alert"><span>{label}: {part.error}</span><button disabled={part.busy} onClick={()=>void retry()}>{label} 다시 시도</button></div>}</>;}
 function findings(rows:Finding[],empty:string){return rows.length?<><ul>{rows.slice(0,2).map((row,i)=><li key={i}><span className="analysis-kind">AI 해석</span><p>{row.text}</p><Links ids={row.sources||[]} rows={data?.sources||[]}/></li>)}</ul>{rows.length>2&&<details><summary>요인 {rows.length-2}개 더 보기</summary><ul>{rows.slice(2).map((row,i)=><li key={i}>{row.text}<Links ids={row.sources||[]} rows={data?.sources||[]}/></li>)}</ul></details>}</>:<p className="analysis-empty">{data?empty:'분석 후 확인할 수 있어요.'}</p>;}
 return <section className={'unified-analysis'+(hasResults?' has-results':' awaiting-analysis')} id="company-analysis" tabIndex={-1} aria-label="종합 분석">
  <header className="unified-heading"><div><h2><Sparkles size={18} aria-hidden="true"/>종합 분석</h2></div>{hasResults&&<button className="primary-button" disabled={busy} onClick={()=>void analyze()}><Sparkles size={15} aria-hidden="true"/>{busy?'분석 중':categoryName+' 새로고침'}</button>}</header>{hasResults?<div className="analysis-category-tabs" role="group" aria-label="분석 항목">{(['stock','news','community'] as const).map(key=>{const Icon=categoryIcons[key];return <button key={key} aria-label={categoryNames[key]} aria-pressed={selected===key} onClick={()=>setSelected(key)}><span className="analysis-category-icon"><Icon size={18} aria-hidden="true"/></span><span className="analysis-category-copy"><strong>{categoryNames[key]}</strong></span><span className="analysis-category-dot" aria-hidden="true"/></button>;})}</div>:<AnalysisLauncher selected={selected} busy={busy} onSelect={setSelected} onAnalyze={kind=>{setSelected(kind);void analyze(kind);}}/>}
  {hasResults&&(selected==='stock'?<StockAnalysisOverview data={data} busy={busy}/>:<section className="unified-summary" aria-label="핵심 요약"><h3>핵심 요약</h3><span className="analysis-kind">AI 해석</span><p>{summary}</p>{busy&&<small>새 자료를 확인 중입니다.</small>}</section>)}

  {selected==='stock'&&feedback('종목 분석',investment)}
  <div className="unified-factors" hidden={selected!=='news'||!hasResults}><section aria-label="긍정 요인"><h3><CircleCheck size={16} aria-hidden="true"/>긍정 요인</h3>{selected==='stock'&&findings(positives,'아직 충분한 근거가 없어요.')}{articleAnalysis?.scenarios?.slice(0,2).map((text,i)=><p key={i}><span className="analysis-kind">뉴스 AI 해석</span>{text}</p>)}</section><section aria-label="주의 요인"><h3><ShieldAlert size={16} aria-hidden="true"/>주의 요인</h3>{selected==='stock'&&findings(risks,'확인된 주의 요인이 없어요.')}{articleAnalysis?.risks?.slice(0,2).map((text,i)=><p key={i}><span className="analysis-kind">뉴스 AI 해석</span>{text}</p>)}</section></div>
  <section hidden={selected!=='community'} className="unified-community" aria-label="커뮤니티 의견·질문"><h3><MessageCircle size={16} aria-hidden="true"/>커뮤니티 주요 의견·질문</h3>{feedback('커뮤니티 자료',community,loadReaction)}{feedback('커뮤니티 분석',reaction,loadReaction)}{reaction.data?<><span className="analysis-kind">커뮤니티 의견 · AI 정리</span>{reaction.data.claims.length?<ul>{reaction.data.claims.slice(0,3).map((claim,i)=><li key={i}><strong>{claim.claim}</strong><span className="analysis-kind">{claim.evidenceSources?.length?'공개 자료와 대조':'미확인 의견'}</span><Links ids={claim.postSources||[]} rows={reaction.data!.posts} label="게시글"/><details><summary>의견의 근거·확인할 점</summary><p>{claim.reason}</p><p>{claim.counterpoint}</p><p>{claim.checkNext}</p><Links ids={claim.evidenceSources||[]} rows={reaction.data!.evidence}/></details></li>)}</ul>:<p>분석할 만한 구체적인 의견·질문이 없어요.</p>}</>:communityUnavailable?<div role="alert"><p>커뮤니티 출처에 연결하지 못했어요.</p><button onClick={()=>void community.load()}>커뮤니티 자료 다시 시도</button></div>:postCount===0?<p>이 기업을 요약할 공개 글이 아직 없어요.</p>:!community.busy&&<p>확인된 공개 글 {postCount??0}개 · 분석하면 주요 의견을 함께 정리해요.</p>}</section>
  {selected==='news'&&feedback('뉴스 분석',news)}
  {selected==='news'&&news.data&&<section className="unified-news" aria-label="뉴스 핵심 내용"><h3><Newspaper size={16} aria-hidden="true"/>뉴스 핵심 내용</h3><span className="analysis-kind">뉴스 AI 요약</span><p>기사 {news.data.rows.length}개를 바탕으로 정리했어요.</p>{!!articleAnalysis?.facts?.length&&<details><summary>기사에서 정리한 내용</summary><ul>{articleAnalysis.facts.map((fact,i)=><li key={i}>{fact}</li>)}</ul></details>}</section>}
  <section aria-label="종목 브리핑" className="unified-sources"><label className="brief-period">뉴스·공시 기간 <select aria-label="브리핑 기간" value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,14,30].map(day=><option key={day} value={day}>최근 {day}일</option>)}</select></label><details open={false}><summary>자료 출처 · 뉴스·공시 원문</summary><RecentBrief code={code} days={days}/>{data?.sources.filter(validSource).map((source,i)=><p key={source.url+i}><span className="analysis-kind">투자 판단 근거</span><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.date&&<small>{source.date}</small>}</p>)}{news.data?.rows.filter(validSource).map((source,i)=><p key={source.url+i}><span className="analysis-kind">뉴스 원문</span><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></p>)}{community.data?.sources.map(source=><p key={source.name}><span className="analysis-kind">커뮤니티 출처</span>{source.url?<a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>:source.name}{!source.available&&' · 조회 지연'}</p>)}</details></section>
  {data&&<AnalysisMeta createdAt={data.createdAt}>투자 판단 · AI 해석</AnalysisMeta>}{selected==='news'&&news.data&&<AnalysisMeta createdAt={news.data.createdAt}>뉴스 {news.data.rows.length}개 · 최근 {days}일</AnalysisMeta>}{selected==='community'&&reaction.data&&<AnalysisMeta createdAt={reaction.data.createdAt}>공개 게시글 {reaction.data.posts.length}개 · 커뮤니티 의견</AnalysisMeta>}
 </section>;
}
