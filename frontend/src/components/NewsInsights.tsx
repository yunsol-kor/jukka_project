import { useEffect, useState } from 'react';
import { Newspaper, Globe2, Mail, ArrowUpRight, BookOpen, ChartNoAxesCombined, Layers } from 'lucide-react';
import type { Stock } from '../data';
import { Overseas } from './Overseas';
import { WeeklyReport } from './WeeklyReport';
import { useIdentity } from '../account';

const sections = [
  {name:'뉴스 분석',icon:Newspaper},
  {name:'해외 주식',icon:Globe2}, {name:'주간 리포트',icon:Mail}
] as const;
type Article = {title:string;description:string;url:string;date?:string};
export function NewsInsights({stock}:{stock:Stock}) {
  const [section,setSection] = useState<string>('뉴스 분석');
  return <section className="market-desk" id="market-desk">
    <div className="desk-heading"><div><p>{stock.name}</p><h2>뉴스 & 인사이트</h2></div><span>{stock.code}</span></div>
    <div className="desk-nav" aria-label="뉴스 및 시세 메뉴">{sections.map(({name,icon:Icon})=><button key={name} aria-pressed={section===name} onClick={()=>setSection(name)}><Icon size={17}/>{name}</button>)}</div>
    <div className="desk-content"><MarketSection key={stock.code+section} stock={stock} section={section}/></div>
  </section>;
}
function MarketSection({stock,section}:{stock:Stock;section:string}) {
  const [news,setNews] = useState<Article[] | null>(null);
  const [newsError,setNewsError] = useState(false);
  const [summary,setSummary] = useState('');
  const [status,setStatus] = useState('');
  const [busy,setBusy] = useState(false);
  const {user} = useIdentity();
  const base = '/api/market?code='+stock.code+'&topic=';
  useEffect(()=>{
    if (section !== '뉴스 분석') return;
    const ctl = new AbortController();
    fetch(base+'news',{signal:ctl.signal}).then(async r=>{if(!r.ok) throw Error();return r.json();}).then(v=>{
      if(!Array.isArray(v.rows)) throw Error();
      if(!ctl.signal.aborted)setNews(v.rows);
    }).catch(()=>{if(!ctl.signal.aborted)setNewsError(true);});
    return ()=>ctl.abort();
  },[base,section]);
  async function explain() {
    setBusy(true);setStatus('');
    try {
      const r=await fetch(base+'analysis',{method:'POST'});
      if(!r.ok)throw Error();
      const result=await r.json();setNews(result.rows);setSummary(result.summary);
    } catch {setStatus('분석을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  if(section==='뉴스 분석') return <>
    <div className="market-news-heading"><div><h3>기업을 둘러싼 이야기</h3><p className="desk-caption">{news?'네이버 뉴스 검색 · 최신순':'네이버 뉴스'}</p></div>
      <a href={`https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(stock.name)}`} target="_blank" rel="noreferrer">실제 뉴스 검색 <ArrowUpRight size={15}/></a>
    </div>
    <div className="market-news-grid">{(news || []).map((n,i)=>{
      const Icon = [ChartNoAxesCombined, Layers, BookOpen][i % 3];
      return <a className="market-news-card" href={n.url} key={n.url+i} target="_blank" rel="noreferrer">
        <div className={`market-news-art art-${i%3}`} aria-hidden="true"><Icon size={34} strokeWidth={1.4}/><ArrowUpRight size={16}/></div>
        <div className="market-news-body"><small>뉴스</small><strong>{n.title}</strong><p>{n.description}</p>
          <small>{n.date && new Date(n.date).toLocaleDateString('ko-KR')}</small></div>
      </a>;
    })}</div>
    {news?.length===0 && <p>조회된 기사가 없어요.</p>}
    {news === null && <p className="data-empty">{newsError ? '기사 목록을 불러올 수 없어요. 네이버에서 직접 검색할 수 있어요.' : '기사를 불러오는 중이에요.'}</p>}
    {!!news?.length && <aside className="research-note"><strong>{summary?'AI 기사 분석':'기사 분석'}</strong>
      <p>{summary || '최근 기사에서 기업에 미칠 영향과 확인할 점을 추려요.'}</p>
      {user?<button disabled={busy} onClick={explain}>{busy?'기사 읽는 중…':'AI 분석 보기'}</button>:<small>Google 로그인 후 AI 분석을 요청할 수 있어요.</small>}
      {status && <span role="status">{status}</span>}
    </aside>}
  </>;

  return section === '해외 주식' ? <Overseas/> : <WeeklyReport stock={stock}/>;
}
