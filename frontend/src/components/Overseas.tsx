import { QuoteSourceLink } from './QuoteSourceLink';
import { useEffect, useState } from 'react';
const companies = {
  AAPL:{name:'애플',sector:'기기 판매와 서비스 매출',cik:'320193'},
  MSFT:{name:'마이크로소프트',sector:'클라우드와 소프트웨어 매출',cik:'789019'}
};
type Symbol = keyof typeof companies;
type Filing = {date:string;form:string;url:string};
export function Overseas() {
  const [symbol,setSymbol]=useState<Symbol>('AAPL');
  const [filings,setFilings]=useState<Filing[] | null>(null);
  const [quote,setQuote]=useState<{price:number;date:string} | null>(null);
  const selected=companies[symbol];
  useEffect(()=>{
    const ctl=new AbortController();
    setFilings(null);setQuote(null);
    fetch('/api/overseas?symbol='+symbol,{signal:ctl.signal}).then(r=>r.json()).then(v=>{if(!ctl.signal.aborted){setFilings(v.filings);setQuote(v.quote);}}).catch(()=>{});
    return ()=>ctl.abort();
  },[symbol]);
  return <><h3>미국 종목 둘러보기</h3><p className="desk-caption">기업별 시세와 미국 증권거래위원회 공시</p>
    <label>기업 선택 <select value={symbol} onChange={e=>setSymbol(e.target.value as Symbol)}>{Object.entries(companies).map(([code,c])=><option key={code} value={code}>{c.name}</option>)}</select></label>
    <article><strong>{selected.name} · {symbol}</strong><p>NASDAQ · {quote ? quote.price.toLocaleString()+' USD · '+quote.date+' 종가' : '조회할 수 있는 종가가 없어요.'}</p><p>조사 포인트 · {selected.sector}</p>
    <a href={'https://www.sec.gov/edgar/browse/?CIK='+selected.cik} target="_blank" rel="noreferrer">SEC 공시 확인 ↗</a><QuoteSourceLink code={symbol}/></article>
    {filings?.map(f=><a className="news-row" key={f.url} href={f.url} target="_blank" rel="noreferrer">{f.form} 보고서 <small>{f.date} ↗</small></a>)}</>;
}
