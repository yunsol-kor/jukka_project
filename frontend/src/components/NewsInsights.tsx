import { useEffect, useState } from 'react';
import { Newspaper, Mail, ArrowUpRight, BookOpen, ChartNoAxesCombined, Layers } from 'lucide-react';
import type { Stock } from '../data';

import { WeeklyReport } from './WeeklyReport';


const sections = [
  {name:'뉴스 분석',icon:Newspaper},
  {name:'주간 리포트',icon:Mail}
] as const;
type Article = {title:string;description:string;url:string;publisher?:string;date?:string};
export function NewsInsights({stock}:{stock:Pick<Stock,'code'|'name'>}) {
  const [section,setSection] = useState<string>('뉴스 분석');
  return <section className="market-desk" id="market-desk">
    <div className="desk-heading"><div><p>{stock.name}</p><h2>뉴스 & 인사이트</h2></div><span>{stock.code}</span></div>
    <div className="desk-nav" aria-label="뉴스 및 시세 메뉴">{sections.map(({name,icon:Icon})=><button key={name} aria-pressed={section===name} onClick={()=>setSection(name)}><Icon size={17}/>{name}</button>)}</div>
    <div className="desk-content"><MarketSection key={stock.code+section} stock={stock} section={section}/></div>
  </section>;
}
function MarketSection({stock,section}:{stock:Pick<Stock,'code'|'name'>;section:string}) {
  const [news,setNews] = useState<Article[] | null>(null);
  const [newsError,setNewsError] = useState(false);
  const [summary,setSummary] = useState('');
  const [status,setStatus] = useState('');
  const [busy,setBusy] = useState(false);

  const [attempt,retry]=useState(0);
  const base = '/api/market?code='+stock.code+'&topic=';
  useEffect(()=>{
    if (section !== '뉴스 분석') return;
    setNews(null);setNewsError(false);
    const ctl = new AbortController();
    fetch(base+'news',{signal:ctl.signal}).then(async r=>{if(!r.ok) throw Error();return r.json();}).then(v=>{
      if(!Array.isArray(v.rows)) throw Error();
      if(!ctl.signal.aborted)setNews(v.rows);
    }).catch(()=>{if(!ctl.signal.aborted)setNewsError(true);});
    return ()=>ctl.abort();
  },[base,section,attempt]);
  async function explain() {
    setBusy(true);setStatus('');
    try {
      const r=await fetch(base+'digest',{method:'POST'});
      if(!r.ok){const error=await r.json();throw Error(error.error||'분석 연결 실패');}
      const result=await r.json();setNews(result.rows);setSummary((result.analysis?.summary||result.summary||'')+' · 작성 '+new Date(result.createdAt).toLocaleString('ko-KR'));
    } catch(error) {setStatus(error instanceof Error?error.message:'분석을 가져오지 못했어요.');}
    finally {setBusy(false);}
  }
  if(section==='뉴스 분석') return <>
    <div className="market-news-heading"><div><h3>기업을 둘러싼 이야기</h3><p className="desk-caption">{news?'종목별 기사':'네이버 뉴스'}</p></div>
      <a href={`https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(stock.name)}`} target="_blank" rel="noreferrer">실제 뉴스 검색 <ArrowUpRight size={15}/></a>
    </div>
    <div className="market-news-grid">{(news || []).map((n,i)=>{
      const Icon = [ChartNoAxesCombined, Layers, BookOpen][i % 3];
      return <a className="market-news-card" href={n.url} key={n.url+i} target="_blank" rel="noreferrer">
        <div className={`market-news-art art-${i%3}`} aria-hidden="true"><Icon size={34} strokeWidth={1.4}/><ArrowUpRight size={16}/></div>
        <div className="market-news-body"><small>{n.publisher}</small><strong>{n.title}</strong><p>{n.description}</p>
          <small>{n.date && new Date(n.date).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</small></div>
      </a>;
    })}</div>
    {news?.length===0 && <p>조회된 기사가 없어요.</p>}
    {news === null && <p className="data-empty">{newsError ? '기사 목록을 불러올 수 없어요. 네이버에서 직접 검색할 수 있어요.' : '기사를 불러오는 중이에요.'}</p>}
    {newsError && <button onClick={()=>retry(n=>n+1)}>뉴스 다시 조회</button>}
    {!!news?.length && <aside className="research-note"><strong>{summary?'AI 기사 분석':'기사 분석'}</strong>
      <p>{summary || '최근 기사에서 기업에 미칠 영향과 확인할 점을 추려요.'}</p>
      {<button disabled={busy} onClick={explain}>{busy?'기사 읽는 중…':'이 기업 뉴스 AI 요약'}</button>}
      {status && <span role="status">{status}</span>}
    </aside>}
  </>;

  return <WeeklyReport stock={stock}/>;
}
