import {useAccountWatchlist} from './useAccountWatchlist';
import {CompanySectionNav} from './components/CompanySectionNav';
import {SiteFooter} from './components/SiteFooter';
import {useSlidingIndicator,usePageMotion,useHeaderOffset} from './components/InterfaceMotion';
import {MarketPicks} from './components/MarketPicks';
import {CompanyIntelligence} from './components/CompanyIntelligence';
import {formatUpdate} from './components/formatUpdate';
import {MarketBrowser} from './components/MarketBrowser';
import {directory,byCode,company,type Company} from './domestic';
import { AnalysisSources } from './components/AnalysisSources';
import {MarketNews} from './components/MarketNews';
import { useCompanyFilings, selectCompanyFilings, type Filing } from './companyFilings';
import { priceSourceName, useMarketPrices, useCurrentQuote } from './marketPrices';

import { CompanyFilings } from './components/CompanyFilings';
import { AccountMenu, useIdentity } from './account';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Bookmark, Compass, Newspaper, Check, Plus, Clock, Star, Building2, Sparkles, ChevronDown } from 'lucide-react';
import { stocks, formatPrice, type Term } from './data';
import {financeTerms} from './financeTerms';
import {TermExplanation} from './components/TermExplanation';
import { companyBriefs, relatedCompanies } from './companyBriefs';
import { Search, type ListedStock } from './components/Search';
import { Modal } from './components/Modal';
import { FinancialOverview } from './components/FinancialOverview';
import { PriceChart } from './components/PriceChart';
import {CompanyLogo} from './components/CompanyLogo';
import {UnifiedAnalysis} from './components/UnifiedAnalysis';
import type { ReactNode } from 'react';

type View = 'home' | 'explore' | 'watchlist' | 'market' | 'picks';
type Dialog = { type: 'term'; term: Term } | { type: 'evidence'; report?:Filing } | { type: 'guide' } | null;
function readSaved(key:string): string[] {
 try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && /^[0-9][0-9A-Z]{5}$/.test(v)) : []; } catch { return []; }
}
function Change({ value }: { value: number }) {
 return <span className={`change ${value >= 0 ? 'up' : 'down'}`}>{value >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{value >= 0 ? '+' : ''}{value.toFixed(2)}%</span>;
}
export type RemoteAccount = { saved: string[]; busy: boolean; toggle: (code: string) => void; controls: ReactNode };
export default function App({ account }: { account?: RemoteAccount }) {
 const identity=useIdentity();
 const remote=useAccountWatchlist(identity.client,identity.user?.id,identity.accessToken);
 const storageKey=identity.user?'jukka-watchlist:'+(identity.user.id||identity.user.email):'jukka-watchlist';
 return <Workspace key={storageKey} storageKey={storageKey} account={account||remote}/>;
}
function Workspace({account,storageKey}:{account?:RemoteAccount;storageKey:string}) {
 const [stock, setStock] = useState<Company>(()=>{const row=byCode.get(new URLSearchParams(location.search).get('stock')||'');return row?company(row):stocks[0]}), [view, setView] = useState<View>(new URLSearchParams(location.search).get('view')==='picks'?'picks':new URLSearchParams(location.search).has('stock')?'explore':'home');
 const navRef=useSlidingIndicator<HTMLElement>(view,'button[aria-current="page"]');
 const pageRef=usePageMotion(view==='explore'?'company:'+stock.code:view);
 const headerRef=useHeaderOffset();
 const recentKey = storageKey + ':recent';
 const [recent,setRecent] = useState<ListedStock[]>(() => {
   try {
     const rows:unknown = JSON.parse(localStorage.getItem(recentKey) || '[]');
     return Array.isArray(rows) ? rows.filter(r => r && typeof r.name === 'string' && /^[0-9][0-9A-Z]{5}$/.test(r.code) && typeof r.mic === 'string' && typeof r.market === 'string').slice(0,6) : [];
   } catch { return []; }
 });
 useEffect(() => {
   if(view !== 'explore') return;
   const listed = byCode.get(stock.code);
   const entry = {code:stock.code,name:stock.name,market:listed?.market || stock.sector,mic:listed?.mic || stock.mic || 'XKRX'};
   setRecent(rows => [entry,...rows.filter(r=>r.code !== entry.code)].slice(0,6));
 },[stock,view]);
 useEffect(() => {try {localStorage.setItem(recentKey,JSON.stringify(recent));} catch {}},[recent,recentKey]);
 const [relatedLimit,setRelatedLimit]=useState(6);
 const [historyAttempt,retryHistory]=useState(0);
 const filings = useCompanyFilings(view === 'explore' ? stock.code : '');
 const series = useMarketPrices(view === 'explore' ? stock.code : '', stock.mic || 'XKRX',historyAttempt);
 const quote = useCurrentQuote(view === 'explore' ? stock.code : '');
 const prices = series?.bars;
 const latestPrice = prices?.at(-1);
 const previousPrice = prices?.at(-2);
 const priceChange = latestPrice && previousPrice ? (latestPrice.close - previousPrice.close) / previousPrice.close * 100 : undefined;
 const [localSaved, setSaved] = useState<string[]>(() => account ? [] : readSaved(storageKey)), [dialog, setDialog] = useState<Dialog>(null);
 const saved = account ? account.saved : localSaved;
 const reportIdentity=useIdentity();
 useEffect(()=>{if(!reportIdentity.user)return;const ctl=new AbortController();const timer=setTimeout(()=>{fetch('/api/subscription',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',...(reportIdentity.accessToken?{Authorization:'Bearer '+reportIdentity.accessToken}:{})},body:JSON.stringify({codes:saved})}).catch(()=>{});},500);return()=>{clearTimeout(timer);ctl.abort();};},[JSON.stringify(saved),reportIdentity.user?.email,reportIdentity.accessToken]);
 const closeDialog = useCallback(() => setDialog(null), []);
 const select = (s: Company) => { setDialog(null); setRelatedLimit(6); try {localStorage.setItem("jukka-issue:"+s.code,JSON.stringify(s));} catch {} setStock(s); setView('explore'); window.scrollTo?.({ top: 0 }); };
 const navigate = (v: View) => { setView(v); window.scrollTo?.({ top: 0 }); };
 useEffect(() => { if (!account) { try { localStorage.setItem(storageKey, JSON.stringify(localSaved)); } catch { /* Storage may be unavailable. */ } } }, [localSaved, account, storageKey]);
 const financials = selectCompanyFilings(stock.code, filings.rows);
 const brief = companyBriefs[stock.code];
 const metadata=byCode.get(stock.code);
 const related:{stock:Company;reason:string}[]=brief?relatedCompanies(stock.code).filter(item=>byCode.has(item.stock.code)):[];
 const known=new Set([stock.code,...related.map(item=>item.stock.code)]);
 if(metadata?.industry)for(const row of directory)if(row.industry===metadata.industry&&!known.has(row.code)){known.add(row.code);related.push({stock:company(row),reason:'동일 업종 · '+row.industry});}
 const savedCompanies=saved.map(code=>{
   const row=byCode.get(code); if(row)return company(row);
   try{return JSON.parse(localStorage.getItem('jukka-issue:'+code)||'null') as Company|null;}catch{return null;}
 }).filter((s):s is Company=>Boolean(s));
 const isSaved = saved.includes(stock.code);
 const toggleSavedCode = (code:string) => account ? account.toggle(code) : setSaved(c => c.includes(code) ? c.filter(v => v !== code) : [...c, code]);
 const toggleSave = () => toggleSavedCode(stock.code);
 return <div className={'simple-app redesigned-app'+(view==='home'?' home-view':'')}>
  <a className="skip-link" href="#main">본문으로 건너뛰기</a>
  <header className="simple-header" ref={headerRef}><div className="simple-header-inner"><button className="simple-brand" onClick={()=>navigate('home')} aria-label="주까 홈"><img className="brand-symbol" src="/brand/symbol.svg" width="48" height="48" alt=""/><span className="brand-name">주까<span className="brand-wordmark-dot" aria-hidden="true">.</span></span></button><span className="brand-tagline">주식 분석 사이트</span><Search recent={recent} onSelect={select} onListedSelect={item=>select(company(item))}/><AccountMenu/></div></header>
  <div className={'workspace-grid'}>
   <aside className="workspace-sidebar">
     <div className="workspace-sidebar-inner">
       <nav className="workspace-nav motion-tabs" aria-label="주 메뉴" ref={navRef}>
         <span className="motion-tab-indicator" aria-hidden="true"/>
         <button aria-current={view==='home'?'page':undefined} onClick={()=>navigate('home')}><Compass size={17}/>국내시장</button>
         <button aria-current={view==='picks'?'page':undefined} onClick={()=>navigate('picks')}><Sparkles size={17}/>AI 종목 추천</button>
         <button aria-label="시장 뉴스 / AI 분석" aria-current={view==='market'?'page':undefined} onClick={()=>navigate('market')}><Newspaper size={17}/><span className="nav-label-wide">시장 뉴스 / AI 분석</span><span className="nav-label-compact" aria-hidden="true">시장 뉴스</span></button>
         <button aria-label="관심 종목 보기" aria-current={view==='watchlist'?'page':undefined} onClick={()=>navigate('watchlist')}><Bookmark size={17}/>관심종목<span className="watchlist-count" key={saved.length}>{saved.length}</span></button>
       </nav>

     </div></aside>
   <main id="main" ref={pageRef} className={view==='explore'?'simple-main company-page':'simple-main'}>{account?.controls}
   {view==='home'?<MarketBrowser mode="ranking" onSelect={select} onNews={()=>navigate('market')} onPicks={()=>navigate('picks')}/>:view==='picks'?<MarketPicks onSelect={select}/>:view==='market'?<MarketNews onSelect={select}/>:view==='watchlist'?<>
    <div className="page-heading"><div><span className="page-context">나의 투자</span><h1><span className="page-title-icon"><Bookmark size={21} aria-hidden="true"/></span>관심종목</h1><p>저장한 종목 목록</p></div></div>{savedCompanies.length?<div className="simple-saved-list">{savedCompanies.map(item=><button key={item.code} aria-label={item.name+' 상세 보기'} onClick={()=>select(item)}><CompanyLogo code={item.code} mic={item.mic}/><span>{item.name}<small>{item.code}</small></span></button>)}</div>:<p className="saved-empty"><Bookmark size={24} aria-hidden="true"/>저장한 관심종목이 없습니다.</p>}
    <section className="recent-stocks" aria-labelledby="recent-stocks-heading">
     <div className="recent-stocks-heading"><h2 id="recent-stocks-heading"><Clock size={18} aria-hidden="true"/>최근 본 종목</h2><p>최근 조회한 5개 종목 · 별표로 관심종목 추가</p></div>
     {recent.length?<ul className="recent-stocks-list">{recent.slice(0,5).map(item=>{
      const selected=saved.includes(item.code);
      return <li key={item.code}>
       <button className="recent-stock-open" aria-label={item.name+' 다시 보기'} onClick={()=>select(company(item))}><CompanyLogo code={item.code} mic={item.mic}/><span><strong>{item.name}</strong><small>{item.code} · {item.market}</small></span></button>
       <button className="recent-stock-save" aria-label={item.name+(selected?' 관심종목에서 삭제':' 관심종목에 추가')} aria-pressed={selected} disabled={account?.busy} onClick={()=>toggleSavedCode(item.code)}><Star size={20} fill={selected?'currentColor':'none'} aria-hidden="true"/></button>
      </li>;
     })}</ul>:<p className="recent-stocks-empty">최근 조회한 종목이 없습니다.</p>}
    </section>
   </>:<>
    <CompanySectionNav key={'sections-'+stock.code}/><section className="simple-company" aria-label="기업 핵심 정보">
     <div className="company-summary" id="price-overview" tabIndex={-1}><div className="simple-company-top"><div className="company-identity"><CompanyLogo code={stock.code} mic={stock.mic} size="large"/><div><h1>{stock.name}</h1><p>{stock.code} · {metadata?.market||stock.sector}</p></div></div><button className="primary-button" disabled={account?.busy} aria-pressed={isSaved} aria-label={isSaved?'관심 종목에서 삭제':'관심 종목에 추가'} onClick={toggleSave}>{isSaved?<Check size={16}/>:<Plus size={16}/>} {isSaved?'저장됨':'관심종목'}</button></div></div>
     <div className="simple-price">{quote.data?<><strong>{formatPrice(quote.data.price)}원</strong><div className="price-movement"><span className={quote.data.difference>=0?'price-up':'price-down'}>{quote.data.difference>=0?'+':''}{formatPrice(quote.data.difference)}원</span><Change value={quote.data.change}/></div><small>{quote.data.source==='kis'?'한국투자증권':'네이버페이 증권'} · {formatUpdate(quote.data.timestamp)} 기준{quote.failed && ' · 갱신 지연'}</small></>:latestPrice?<><strong>{formatPrice(latestPrice.close)}원</strong>{priceChange!==undefined&&<div className="price-movement"><span className={priceChange>=0?'price-up':'price-down'}>{priceChange>=0?'+':''}{formatPrice(latestPrice.close-previousPrice!.close)}원</span><Change value={priceChange}/></div>}<span>{latestPrice.date} 종가 · {priceSourceName(series!.source)}</span></>:<p role="status">{quote.failed ? '현재가 연결 지연 · 자동 재조회 중' : '현재가 조회 중'}</p>}</div>
     <div className="company-detail-grid"><div className="company-chart">{series?<PriceChart key={stock.code} stock={stock} prices={series.bars} source={series.source}/>:<p role="status">{series===null?'시세 연결 오류':'차트 조회 중'} <button onClick={()=>retryHistory(n=>n+1)}>차트 다시 조회</button></p>}</div>
     <div className="company-side-details"><section className="business-profile" aria-label="사업 설명">
      <div className="business-profile-heading"><h2><Building2 size={17} aria-hidden="true"/>사업 설명</h2><a href="https://kind.krx.co.kr/corpgeneral/corpList.do?method=loadInitPage" target="_blank" rel="noreferrer">상장법인 정보 <ArrowUpRight size={14}/></a></div>
      <p className="business-introduction">{brief?.does || (metadata?.products ? metadata.products+' 등을 주요 사업·제품으로 등록한 기업이에요.' : '등록된 주요 사업 정보가 없어요.')}</p>
      {brief?.products?.length ? <div className="business-products">{brief.products.map(product=><span key={product}>{product}</span>)}</div> : null}
      <p className="business-sector">업종 · {metadata?.industry||'확인된 업종 정보 없음'}</p>
     </section>
     <FinancialOverview key={stock.code} company={stock.name} reports={financials} loading={filings.loading} error={filings.error} onRetry={filings.retry} onSources={report=>setDialog({type:'evidence',report})} onTerm={term=>setDialog({type:'term',term})}/></div>
     <UnifiedAnalysis key={stock.code} code={stock.code} currentQuote={quote.data} quoteDelayed={quote.failed}/>
     </div>
     <CompanyIntelligence key={'info-'+stock.code} code={stock.code} priceBars={prices} currentPrice={quote.data?.price||latestPrice?.close} priceAsOf={quote.data?formatUpdate(quote.data.timestamp):latestPrice?.date}/>
     </section>
     <CompanyFilings key={'filings-'+stock.code} code={stock.code} rows={filings.rows.filter(row=>row.source!=='naver')}/>
     <section className="simple-related" aria-label="관련 회사"><h2>관련 기업</h2>{related.length?<div className="simple-related-list">{related.slice(0,relatedLimit).map(({stock:item,reason})=><button key={item.code} aria-label={item.name+' 살펴보기'} onClick={()=>select(item)}><CompanyLogo code={item.code} mic={item.mic} size="small"/><strong>{item.name}</strong><small>{reason}</small></button>)}{related.length>relatedLimit&&<button className="related-more" onClick={()=>setRelatedLimit(n=>n+6)}><ChevronDown size={15} aria-hidden="true"/>관련 기업 더보기</button>}</div>:<p>확인된 관련 기업이 없어요.</p>}</section>
   </>}
   </main></div>
   <SiteFooter/>
   {dialog&&<Modal title={dialog.type==='term'?dialog.term+' 용어 설명':'재무 자료의 근거'} className={dialog.type==='term'?'term-dialog':''} onClose={closeDialog}>{dialog.type==='term'?<TermExplanation term={financeTerms[dialog.term]}/>:<AnalysisSources company={stock.name} report={dialog.type==='evidence'?dialog.report:financials.at(-1)}/>}</Modal>}
  </div>;
}
