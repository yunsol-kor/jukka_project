import { AnalysisSources } from './components/AnalysisSources';
import { useCompanyFilings, selectCompanyFilings } from './companyFilings';
import { priceSourceName, useMarketPrices } from './marketPrices';
import { StockRail } from './components/StockRail';
import { CompanyFilings } from './components/CompanyFilings';
import { AccountMenu, useIdentity } from './account';
import { NewsInsights } from './components/NewsInsights';
import { QuoteSourceLink } from './components/QuoteSourceLink';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, BookOpen, ChartNoAxesCombined, Compass, Newspaper, Check, CircleHelp, Plus } from 'lucide-react';
import { stocks, glossary, formatPrice, type Stock, type Term } from './data';
import { companyBriefs, relatedCompanies } from './companyBriefs';
import { Search, type ListedStock } from './components/Search';
import { Modal } from './components/Modal';
import { FinancialOverview } from './components/FinancialOverview';
import { PriceChart } from './components/PriceChart';
import type { ReactNode } from 'react';

type View = 'explore' | 'watchlist' | 'learn' | 'listed';
type Dialog = { type: 'term'; term: Term } | { type: 'evidence' } | { type: 'guide' } | null;
function readSaved(key:string): string[] {
 try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && /^\d{6}$/.test(v) && stocks.some(s => s.code === v)) : []; } catch { return []; }
}
function Change({ value }: { value: number }) {
 return <span className={`change ${value >= 0 ? 'up' : 'down'}`}>{value >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{value >= 0 ? '+' : ''}{value.toFixed(2)}%</span>;
}
export type RemoteAccount = { saved: string[]; busy: boolean; toggle: (code: string) => void; controls: ReactNode };
export default function App({ account }: { account?: RemoteAccount }) {
 const identity=useIdentity();
 const storageKey=identity.user?'jukka-watchlist:'+identity.user.email:'jukka-watchlist';
 return <Workspace key={storageKey} storageKey={storageKey} account={account}/>;
}
function Workspace({account,storageKey}:{account?:RemoteAccount;storageKey:string}) {
 const [stock, setStock] = useState<Stock>(stocks[0]), [view, setView] = useState<View>('explore');
 const filings = useCompanyFilings(view === 'explore' ? stock.code : '');
 const [listed, setListed] = useState<ListedStock | null>(null);
 const series = useMarketPrices(view === 'listed' ? listed?.code || '' : view === 'explore' ? stock.code : '', view === 'listed' ? listed?.mic || 'XKRX' : 'XKRX');
 const prices = series?.bars;
 const latestPrice = prices?.at(-1);
 const previousPrice = prices?.at(-2);
 const priceChange = latestPrice && previousPrice ? (latestPrice.close - previousPrice.close) / previousPrice.close * 100 : undefined;
 const [localSaved, setSaved] = useState<string[]>(() => account ? [] : readSaved(storageKey)), [dialog, setDialog] = useState<Dialog>(null);
 const saved = account ? account.saved : localSaved;
 const closeDialog = useCallback(() => setDialog(null), []);
 const select = (s: Stock) => { setStock(s); setView('explore'); window.scrollTo?.({ top: 0 }); };
 const navigate = (v: View) => { setView(v); window.scrollTo?.({ top: 0 }); };
 useEffect(() => { if (!account) { try { localStorage.setItem(storageKey, JSON.stringify(localSaved)); } catch { /* Storage may be unavailable. */ } } }, [localSaved, account, storageKey]);
 const financials = selectCompanyFilings(stock.code, filings);
 const brief = companyBriefs[stock.code];
 const related = relatedCompanies(stock.code).filter(item => /^\d{6}$/.test(item.stock.code));
 const isSaved = saved.includes(stock.code);
 const toggleSave = () => account ? account.toggle(stock.code) : setSaved(c => c.includes(stock.code) ? c.filter(v => v !== stock.code) : [...c, stock.code]);
 return <div className="simple-app">
  <a className="skip-link" href="#main">본문으로 건너뛰기</a>
  <header className="simple-header"><div className="simple-header-inner"><button className="simple-brand" onClick={()=>navigate('explore')} aria-label="주까 홈"><ChartNoAxesCombined size={23}/> 주까<span>.</span></button><Search onSelect={select} onListedSelect={item=>{setListed(item);navigate('listed');}}/><AccountMenu/></div></header>
  <div className={view==='explore'?'workspace-grid with-stock-rail':'workspace-grid'}>
   <aside className="workspace-sidebar">
     <div className="workspace-sidebar-inner">
       <nav className="workspace-nav" aria-label="주 메뉴">
         <button aria-current={view==='explore' || view==='listed'?'page':undefined} onClick={()=>navigate('explore')}><Compass size={17}/>종목 둘러보기</button>
         <button aria-label="관심 종목 보기" aria-current={view==='watchlist'?'page':undefined} onClick={()=>navigate('watchlist')}><Bookmark size={17}/>관심 종목<span>{saved.length}</span></button>
         <button onClick={()=>{if(view!=='explore')select(stock);requestAnimationFrame(()=>document.getElementById('market-desk')?.scrollIntoView?.());}}><Newspaper size={17}/>뉴스 &amp; 인사이트</button>
         <button aria-current={view==='learn'?'page':undefined} onClick={()=>navigate('learn')}><BookOpen size={17}/>쉬운 투자 사전</button>
       </nav>
       <div className="sidebar-actions">
         <button className="sidebar-lesson" onClick={()=>setDialog({type:'term',term:'PER'})}>
           <span className="lesson-kicker"><BookOpen size={15} aria-hidden="true"/>투자 사전</span>
           <strong className="lesson-title">PER은 어떻게 읽을까?</strong>
           <span className="lesson-link">1분 용어 풀이 <ArrowRight size={14} aria-hidden="true"/></span>
         </button>
         <button className="sidebar-guide" onClick={()=>setDialog({type:'guide'})}><CircleHelp size={16}/>주까 이용 가이드</button>
       </div>
     </div>
   </aside>
   <main id="main" className="simple-main">
   {account?.controls}

   {view === 'listed' && listed ? <section className="listed-detail">
    <div className="overview-intro"><div><h1>{listed.name}</h1><p className="simple-demo">{listed.code} · {listed.market}</p></div></div>
    <QuoteSourceLink code={listed.code} mic={listed.mic}/>
    {latestPrice && series ? <>
      <div className="listed-price"><strong>{formatPrice(latestPrice.close)}원</strong>{priceChange !== undefined && <Change value={priceChange}/>}<span>{latestPrice.date} 종가 · {priceSourceName(series.source)}</span></div>
      <PriceChart key={listed.code+listed.mic} stock={listed} prices={series.bars} source={series.source}/>
    </> : <p role="status">{series===null?'시세를 가져오지 못했어요. 잠시 후 다시 검색해 주세요.':'시세를 불러오는 중이에요.'}</p>}
   </section> : view === 'learn' ? <>
    <div className="overview-intro"><div><h1>알수록 쉬워지는 투자</h1><p className="simple-demo">기업을 읽는 데 필요한 재무 용어를 알아보세요.</p></div></div>
    <div className="glossary-grid">
     {(Object.keys(glossary) as Term[]).map(term=><button key={term} onClick={()=>setDialog({type:'term',term})}>
       <span>{term}<ArrowUpRight size={19}/></span><strong>{glossary[term].title}</strong><p>{glossary[term].description}</p>
     </button>)}
    </div>
   </> : view === 'watchlist' ? <>
    <div className="simple-page-title"><h1>내가 눈여겨보는 기업</h1><p>담아두고, 하나씩 살펴봐요.</p></div>
    {saved.length ? <div className="simple-saved-list">{stocks.filter(s=>saved.includes(s.code)).map(s=><button key={s.code} onClick={()=>select(s)} aria-label={`${s.name} 상세 보기`}><span className="company-mark" style={{background:s.color}}>{s.initial}</span><span><strong>{s.name}</strong><small>{companyBriefs[s.code].does}</small></span><ArrowRight size={18}/></button>)}</div> : <div className="simple-empty"><Bookmark size={28}/><h2>궁금한 회사를 담아보세요</h2><p>기업 화면에서 ‘관심종목 담기’를 누르면 돼요.</p><button className="primary-button" onClick={()=>navigate('explore')}>종목 둘러보기</button></div>}
   </> : <>
    <div className="overview-intro">
      <div><h1>이 회사, 투자해도 될까?</h1><p className="simple-demo">주가와 공시 실적을 한곳에서 확인하세요.</p></div>
      <a href="#market-desk">관련 뉴스 <ArrowDownRight size={15}/></a>
    </div>
    <section className="simple-company" aria-label="기업 핵심 정보">
     <div className="company-summary">
       <div className="simple-company-top">
         <div className="stock-identity"><span className="company-mark" style={{background:stock.color}}>{stock.initial}</span><div><h2>{stock.name}</h2><p>{stock.code} · {stock.sector.split(' · ')[0]}</p></div></div>
         <button className={`simple-save ${isSaved?'saved':''}`} aria-label={isSaved?'관심 종목에서 삭제':'관심 종목에 추가'} aria-pressed={isSaved} disabled={account?.busy} onClick={toggleSave}>{isSaved?<Check size={16}/>:<Plus size={16}/>}<span>{isSaved?'담았어요':'관심종목 담기'}</span></button>
       </div>
       <div className="simple-business"><p>{brief.does}</p><div className="product-tags">{brief.products.map(p=><span key={p}>{p}</span>)}</div></div>
     </div>
     <div className="simple-price">
       {latestPrice && series ? <><strong>{formatPrice(latestPrice.close)}<small>원</small></strong>
         {priceChange !== undefined && <Change value={priceChange}/>}
         <span>{latestPrice.date} 종가 · {priceSourceName(series.source)}</span>
       </> : <span>{series === null ? '연결된 종가가 없어요.' : '종가를 불러오는 중이에요.'}</span>}
     </div>
     <nav className="company-links" aria-label="기업 화면">
       <a href="#financial-overview">재무정보</a><a href="#price-overview">주가 차트</a><a href="#market-desk">관련 소식</a>
     </nav>
     <FinancialOverview key={stock.code} company={stock.name} reports={financials}
       onSources={()=>setDialog({type:'evidence'})} onTerm={term=>setDialog({type:'term',term})}/>
     <div className="company-chart" id="price-overview">
       <div className="quote-section-header"><h3>주가 차트</h3><QuoteSourceLink code={stock.code} mic="XKRX"/></div>
       {series ? <PriceChart key={stock.code+series.source} stock={stock} prices={series.bars} source={series.source}/> : <p className="data-empty">{series === null ? '일봉을 불러오지 못했어요. Yahoo Finance에서 확인할 수 있어요.' : '일봉을 불러오는 중이에요.'}</p>}
     </div>
    </section>
    <CompanyFilings key={stock.code} code={stock.code} rows={filings}/>
    <NewsInsights stock={stock}/>
    <section className="simple-related" aria-label="관련 회사"><div className="simple-section-title"><h2>관련 회사도 볼까?</h2><span>제품과 사업으로 연결했어요</span></div>{related.length ? <div className="simple-related-list">{related.map(({stock:s,reason})=><button key={s.code} onClick={()=>select(s)} aria-label={`${s.name} 살펴보기`}><span className="company-mark" style={{background:s.color}}>{s.initial}</span><span><strong>{s.name}</strong><small>{reason}</small><p>{companyBriefs[s.code].does}</p></span><ArrowRight size={18}/></button>)}</div> : <p className="simple-no-related">연결된 상장사가 없어요.</p>}</section>
   </>}
   <footer className="simple-footer">주까. <span>판단에 필요한 만큼만.</span><small>시세와 공시는 표시된 출처와 기준일을 참고하세요.</small></footer>
   </main>
   {view==='explore' && <StockRail stock={stock} saved={saved} onSelect={select}/>}
  </div>
  {dialog && <Modal title={dialog.type==='term'?`${dialog.term} 쉽게 이해하기`:dialog.type==='guide'?'주까 이용 가이드':'재무 자료의 근거'} onClose={closeDialog}>{dialog.type==='term'?<div className="term-content"><h3>{glossary[dialog.term].title}</h3><p>{glossary[dialog.term].description}</p><div className="term-note"><p>{glossary[dialog.term].note}</p></div><button className="primary-button" onClick={closeDialog}>이제 이해했어요</button></div>:dialog.type==='guide'?<div className="guide-sheet">
    <ol><li><strong>종목 찾기</strong><p>종목명이나 코드를 입력한 뒤 검색 결과를 선택하세요.</p></li>
    <li><strong>숫자와 근거 읽기</strong><p>핵심 지표와 재무 차트에서 실적을 확인하고, 실적 원문을 열어보세요.</p></li>
    <li><strong>시세와 소식 확인하기</strong><p>주가 차트에서 기간을 바꾸고 관련 뉴스에서 기업 소식을 확인하세요.</p></li></ol>
   </div>:<AnalysisSources company={stock.name} report={financials.at(-1)}/>}</Modal>}
 </div>;
}
