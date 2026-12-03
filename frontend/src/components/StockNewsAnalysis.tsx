import {useEffect,useRef,useState} from 'react';
import {ExternalLink,Sparkles} from 'lucide-react';
import {NewsTakeaways} from './NewsTakeaways';

type Article={title:string;url:string;description?:string;publisher?:string;date?:string};
type Analysis={summary:string;facts?:string[];scenarios?:string[];risks?:string[]};
const dateLabel=(date?:string)=>date&&Number.isFinite(Date.parse(date))?new Date(date).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}):'날짜 미제공';
const articles=(rows:unknown):Article[]=>Array.isArray(rows)?rows.filter(row=>row&&typeof row.title==='string'&&typeof row.url==='string'&&/^https?:\/\//.test(row.url)):[];

export function StockNewsAnalysis({stock,days}:{stock:{code:string;name:string};days:number}){
  const [news,setNews]=useState<Article[]|null>(null),[newsError,setNewsError]=useState(false),[attempt,retry]=useState(0),[limit,setLimit]=useState(6);
  const [analysis,setAnalysis]=useState<Analysis>(),[createdAt,setCreatedAt]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [analysisArticles,setAnalysisArticles]=useState<Article[]>([]);
  const request=useRef<AbortController|null>(null);
  const base='/api/market?code='+stock.code+'&topic=';
  useEffect(()=>{
    const ctl=new AbortController();let active=true;
    const deadline=setTimeout(()=>ctl.abort(),20000);setNews(null);setNewsError(false);
    fetch(base+'news&days='+days,{signal:ctl.signal}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(value=>{
      if(!Array.isArray(value.rows))throw Error();
      if(active)setNews(articles(value.rows));
    }).catch(()=>{if(active)setNewsError(true);}).finally(()=>clearTimeout(deadline));
    return()=>{active=false;clearTimeout(deadline);ctl.abort();};
  },[base,days,attempt]);
  useEffect(()=>()=>{const ctl=request.current;request.current=null;ctl?.abort();},[]);
  async function explain(){
    const ctl=new AbortController();request.current?.abort();request.current=ctl;
    const deadline=setTimeout(()=>ctl.abort(),70000);setBusy(true);setError('');
    try{
      const r=await fetch(base+'digest&days='+days,{method:'POST',signal:ctl.signal});
      const result=await r.json();
      if(!r.ok||result.error)throw Error(result.error||'뉴스 분석에 연결하지 못했어요.');
      const value=result.analysis||{summary:result.summary};
      if(typeof value.summary!=='string'||!Array.isArray(result.rows))throw Error('분석 결과를 확인하지 못했어요. 다시 시도해 주세요.');
      if(!ctl.signal.aborted){setAnalysis(value);setCreatedAt(result.createdAt||'');setAnalysisArticles(articles(result.rows));setNews(articles(result.rows));setLimit(6);}
    }catch(reason){if(request.current===ctl)setError(ctl.signal.aborted?'분석 시간이 길어졌어요. 다시 시도해 주세요.':reason instanceof Error?reason.message:'뉴스 분석에 실패했어요.');}
    finally{clearTimeout(deadline);if(request.current===ctl)setBusy(false);}
  }
  return <section className="stock-news-analysis" aria-label="기업 뉴스 분석">
    <header className="stock-news-heading"><div><h3>{stock.name} 뉴스</h3><span>최근 {days}일 · 기사와 AI 해석</span></div><a href={'https://search.naver.com/search.naver?where=news&query='+encodeURIComponent(stock.name)} target="_blank" rel="noreferrer">뉴스 검색<ExternalLink size={14}/></a></header>
    <section className="stock-news-summary" aria-label="뉴스 AI 요약" aria-busy={busy}>
      <div className="stock-news-summary-heading"><h4><Sparkles size={16}/>뉴스 요약</h4><button disabled={busy||!news?.length} onClick={explain}>{busy?'기사 읽는 중…':analysis?'뉴스 요약 새로고침':'이 기업 뉴스 AI 요약'}</button></div>
      {busy&&<p role="status">기사의 기대 요인과 위험을 정리하고 있어요.</p>}
      {error&&<p className="stock-news-error" role="alert">{error}</p>}
      {analysis&&(busy||error)&&<p className="analysis-update-note" role="status">이전 분석 결과예요. {busy?'새 자료로 갱신하고 있어요.':'갱신에 실패해 마지막 결과를 표시해요.'}</p>}
      {analysis?<NewsTakeaways analysis={analysis} articles={analysisArticles} createdAt={createdAt} scope={'최근 '+days+'일 중 확보한 기업 기사 '+analysisArticles.length+'건 기준'}/>:!busy&&<p className="stock-news-hint">요약 버튼으로 주요 내용과 위험 요인을 확인하세요.</p>}
    </section>
    <details className="stock-news-originals" open={!analysis}><summary><span>{analysis?'분석에 사용한 기사':'최근 기사'}{news&&<small>{news.length}건</small>}</span><span>펼쳐보기</span></summary><div>
    {newsError?<div className="stock-news-feedback"><p role="alert">기사 목록을 불러오지 못했어요.</p><button onClick={()=>retry(n=>n+1)}>뉴스 다시 조회</button></div>:news===null?<p role="status">기사를 불러오는 중이에요.</p>:!news.length?<p className="stock-news-feedback">선택한 기간에 조회된 기사가 없어요.</p>:<>
      <ol className="stock-news-grid">{news.slice(0,limit).map((row,index)=><li key={row.url+index}><a className="market-news-card stock-news-card" href={row.url} target="_blank" rel="noreferrer">
        <div className="stock-news-card-top"><span className="stock-news-number">{String(index+1).padStart(2,'0')}</span><span>{row.publisher||'기사 원문'}</span><ExternalLink size={13}/></div>
        <h4>{row.title}</h4>{row.description&&<p>{row.description}</p>}<div className="stock-news-card-meta"><time dateTime={row.date}>{dateLabel(row.date)}</time><span>원문 보기</span></div>
      </a></li>)}</ol>
      {limit<news.length&&<button className="stock-news-more" onClick={()=>setLimit(n=>n+6)}>기사 더 보기 · {limit} / {news.length}</button>}
    </>}
    </div></details>
  </section>;
}
