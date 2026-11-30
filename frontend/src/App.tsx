import { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Check, CircleHelp, Plus, X } from 'lucide-react';
import { stocks, glossary, formatPrice, type Stock, type Term } from './data';
import { companyBriefs, relatedCompanies } from './companyBriefs';
import { Search } from './components/Search';
import { Modal } from './components/Modal';
import { FinancialChart } from './components/FinancialChart';
import { PriceChart } from './components/PriceChart';
import { Research, Disclosure, Earnings, Exposure } from './components/Research';
import type { ReactNode } from 'react';

type View = 'explore' | 'watchlist' | 'research';
type Detail = 'financial' | 'disclosure' | 'earnings' | 'tools';
type Dialog = { type: 'term'; term: Term } | { type: 'evidence' } | null;
function readSaved(): string[] {
 try { const value = JSON.parse(localStorage.getItem('jukka-watchlist') || '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && stocks.some(s => s.code === v)) : []; } catch { return []; }
}
function Change({ value }: { value: number }) {
 return <span className={`change ${value >= 0 ? 'up' : 'down'}`}>{value >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{value >= 0 ? '+' : ''}{value.toFixed(2)}%</span>;
}
const detailTabs: [Detail, string][] = [['financial', '재무정보'], ['disclosure', '공시 변경점'], ['earnings', '실적 예상 비교'], ['tools', '더 확인하기']];
export type RemoteAccount = { saved: string[]; busy: boolean; toggle: (code: string) => void; controls: ReactNode };
export default function App({ account }: { account?: RemoteAccount }) {
 const [stock, setStock] = useState<Stock>(stocks[0]), [view, setView] = useState<View>('explore');
 const [detail, setDetail] = useState<Detail | null>(null), [period, setPeriod] = useState<'annual' | 'quarterly'>('annual');
 const [localSaved, setSaved] = useState<string[]>(() => account ? [] : readSaved()), [dialog, setDialog] = useState<Dialog>(null);
 const saved = account ? account.saved : localSaved;
 const closeDialog = useCallback(() => setDialog(null), []);
 const select = (s: Stock) => { setStock(s); setView('explore'); setDetail(null); setPeriod('annual'); window.scrollTo?.({ top: 0 }); };
 const navigate = (v: View) => { setView(v); setDetail(null); };
 useEffect(() => { if (!account) { try { localStorage.setItem('jukka-watchlist', JSON.stringify(localSaved)); } catch { /* Storage may be unavailable. */ } } }, [localSaved, account]);
 const latest = stock.annual.at(-1)!, previous = stock.annual.at(-2)!;
 const growth = (latest.revenue - previous.revenue) / previous.revenue * 100;
 const brief = companyBriefs[stock.code], related = relatedCompanies(stock.code), isSaved = saved.includes(stock.code);
 const toggleSave = () => account ? account.toggle(stock.code) : setSaved(c => c.includes(stock.code) ? c.filter(v => v !== stock.code) : [...c, stock.code]);
 const openDemo = (tab: Detail) => { select(stocks.find(s=>s.code==='DEMO03')!); setDetail(tab); };
 return <div className="simple-app">
  <a className="skip-link" href="#main">본문으로 건너뛰기</a>
  <header className="simple-header"><div className="simple-header-inner"><button className="simple-brand" onClick={()=>navigate('explore')} aria-label="주까 홈">주까<span>.</span></button><nav aria-label="주 메뉴"><button aria-current={view==='explore'?'page':undefined} onClick={()=>navigate('explore')}>종목</button><button aria-label="관심 종목 보기" aria-current={view==='watchlist'?'page':undefined} onClick={()=>navigate('watchlist')}>관심종목{saved.length > 0 && <span>{saved.length}</span>}</button><button aria-current={view==='research'?'page':undefined} onClick={()=>navigate('research')}>리서치</button></nav><Search onSelect={select}/></div></header>
  <main id="main" className="simple-main">
   {account?.controls}
   <div className="simple-demo">예시 데이터로 둘러보는 주까 · 실제 투자 판단용이 아니에요.</div>
   {view === 'research' ? <Research code={stock.code} onSelect={select}/> : view === 'watchlist' ? <>
    <div className="simple-page-title"><h1>내가 눈여겨보는 기업</h1><p>담아두고, 하나씩 살펴봐요.</p></div>
    {saved.length ? <div className="simple-saved-list">{stocks.filter(s=>saved.includes(s.code)).map(s=><button key={s.code} onClick={()=>select(s)} aria-label={`${s.name} 상세 보기`}><span className="company-mark" style={{background:s.color}}>{s.initial}</span><span><strong>{s.name}</strong><small>{companyBriefs[s.code].does}</small></span><ArrowRight size={18}/></button>)}</div> : <div className="simple-empty"><Bookmark size={28}/><h2>궁금한 회사를 담아보세요</h2><p>기업 화면에서 ‘관심종목 담기’를 누르면 돼요.</p><button className="primary-button" onClick={()=>navigate('explore')}>종목 둘러보기</button></div>}
    <Exposure saved={saved} onSelect={select}/>
   </> : <>
    <div className="simple-page-title"><p>복잡한 건 빼고, 핵심만.</p><h1>이 회사, 투자해도 될까?</h1></div>
    <section className="simple-company" aria-label="기업 핵심 정보">
     <div className="simple-company-top"><div className="stock-identity"><span className="company-mark" style={{background:stock.color}}>{stock.initial}</span><div><h2>{stock.name}</h2><p>{stock.code} · {stock.code.startsWith('DEMO') ? '가상 기업' : stock.sector.split(' · ')[0]}</p></div></div><button className={`simple-save ${isSaved?'saved':''}`} aria-label={isSaved?'관심 종목에서 삭제':'관심 종목에 추가'} aria-pressed={isSaved} disabled={account?.busy} onClick={toggleSave}>{isSaved?<Check size={16}/>:<Plus size={16}/>}<span>{isSaved?'담았어요':'관심종목 담기'}</span></button></div>
     <div className="simple-business"><span className="simple-label">뭐 하는 회사야?</span><p>{brief.does}</p><div className="product-tags">{brief.products.map(p=><span key={p}>{p}</span>)}</div></div>
     <div className="simple-price"><strong>{formatPrice(stock.price)}<small>원</small></strong><Change value={stock.change}/><span>시세 예시</span></div>
     <PriceChart key={stock.code} stock={stock}/><div className="simple-verdict"><span className="simple-label">투자 전, 이것만</span><h3>{brief.headline}</h3><div className="simple-reasons"><div><span className="reason-dot good"/><div><h4>좋은 점</h4><p>{brief.good}</p></div></div><div><span className="reason-dot wait"/><div><h4>걸리는 점</h4><p>{brief.risk}</p></div></div></div><div className="simple-check"><Check size={17}/><p><b>다음에 볼 것</b>{brief.check}</p></div><button className="simple-text-button" onClick={()=>setDialog({type:'evidence'})}>분석 근거 살펴보기 <ArrowRight size={14}/></button></div>
     <div className="simple-numbers" aria-label="핵심 실적"><div><span>매출이 늘었어?</span><strong>{growth>=0?'+':''}{growth.toFixed(1)}%</strong><small>전년 대비 매출</small></div><div><span>본업으로 번 돈</span><strong>{latest.profit}<small>조 원</small></strong><small>영업이익</small></div></div><p className="simple-period">2024년 연간 연결 · 예시 수치</p>
    </section>
    <section className="simple-related" aria-label="관련 회사"><div className="simple-section-title"><h2>관련 회사도 볼까?</h2><span>제품과 사업으로 연결했어요</span></div>{related.length ? <div className="simple-related-list">{related.map(({stock:s,reason})=><button key={s.code} onClick={()=>select(s)} aria-label={`${s.name} 살펴보기`}><span className="company-mark" style={{background:s.color}}>{s.initial}</span><span><strong>{s.name}</strong><small>{reason}</small><p>{companyBriefs[s.code].does}</p></span><ArrowRight size={18}/></button>)}</div> : <p className="simple-no-related">등록된 예시 중 같은 사업으로 연결된 회사가 없어요.</p>}</section>
    <section className="simple-details" aria-label="자세히 확인"><button className="simple-details-toggle" aria-expanded={detail!==null} onClick={()=>setDetail(detail?null:'financial')}>{detail?'자세한 정보 접기':'숫자·공시 더 보기'}{detail?<X size={17}/>:<Plus size={17}/>}</button>{detail && <>
     <div className="simple-tabs" role="tablist" aria-label="종목 정보">{detailTabs.map(([key,label])=><button key={key} role="tab" id={`tab-${key}`} aria-selected={detail===key} aria-controls="stock-tabpanel" tabIndex={detail===key?0:-1} onClick={()=>setDetail(key)} onKeyDown={e=>{ if(e.key==='ArrowRight'||e.key==='ArrowLeft'){ e.preventDefault(); const next=detailTabs[(detailTabs.findIndex(t=>t[0]===key)+(e.key==='ArrowRight'?1:detailTabs.length-1))%detailTabs.length][0]; setDetail(next); document.getElementById(`tab-${next}`)?.focus(); } }}>{label}</button>)}</div>
     <div id="stock-tabpanel" role="tabpanel" aria-labelledby={`tab-${detail}`}>
      {detail==='financial' && <section className="simple-financial"><div className="section-heading"><h3>실적의 흐름</h3><div className="segmented"><button aria-pressed={period==='annual'} className={period==='annual'?'selected':''} onClick={()=>setPeriod('annual')}>연간</button><button aria-pressed={period==='quarterly'} className={period==='quarterly'?'selected':''} onClick={()=>setPeriod('quarterly')}>분기별</button></div></div><FinancialChart data={stock[period]}/><div className="simple-indicators">{(['매출액','영업이익','PER','PBR'] as Term[]).map(term=><div key={term}><span>{term}<button aria-label={`${term} 용어 설명`} onClick={()=>setDialog({type:'term',term})}><CircleHelp size={14}/></button></span><strong>{term==='매출액'?`${latest.revenue}조 원`:term==='영업이익'?`${latest.profit}조 원`:term==='PER'?`${stock.per}배`:`${stock.pbr}배`}</strong></div>)}</div><p className="simple-period">재무 기준 2024.12 · 지표는 기준일 미확정 예시</p></section>}
      {detail==='disclosure' && <Disclosure key={stock.code} code={stock.code}/>}
      {detail==='earnings' && <Earnings key={stock.code} code={stock.code}/>}
      {detail==='tools' && <div className="simple-tools"><button onClick={()=>navigate('research')}>이 기업 출처·사업 리서치 →</button><button onClick={()=>openDemo('disclosure')}>예시: 양산 일정 변경 보기</button><button onClick={()=>openDemo('earnings')}>예시: 실적 20% 증가의 다른 기준</button></div>}
     </div></> }</section>
   </>}
   <footer className="simple-footer">주까. <span>판단에 필요한 만큼만.</span><small>고정 예시 데이터 · 실시간 연동 없음</small></footer>
  </main>
  {dialog && <Modal title={dialog.type==='term'?`${dialog.term} 쉽게 이해하기`:'AI 분석의 근거'} onClose={closeDialog}>{dialog.type==='term'?<div className="term-content"><h3>{glossary[dialog.term].title}</h3><p>{glossary[dialog.term].description}</p><div className="term-note"><p>{glossary[dialog.term].note}</p></div><button className="primary-button" onClick={closeDialog}>이제 이해했어요</button></div>:<div className="evidence-content"><div className="evidence-demo">실제 LLM을 호출하지 않은 예시 분석입니다. 고정 재무 수치와 학습용 설명을 사용해요.</div><h3>{stock.name}</h3><p>{brief.good}</p><p>{brief.risk}</p><dl><div><dt>재무 기준</dt><dd>2024.12 · 연간 연결</dd></div><div><dt>매출액</dt><dd>{latest.revenue}조 원</dd></div><div><dt>영업이익</dt><dd>{latest.profit}조 원</dd></div></dl><p className="subtle">실제 기업 평가가 아닌 데모 요약이에요. 아래는 공시 조회 서비스 홈입니다.</p><div className="evidence-links"><a href="https://opendart.fss.or.kr/" target="_blank" rel="noreferrer">OpenDART 공시 데이터 ↗</a></div></div>}</Modal>}
 </div>;
}
