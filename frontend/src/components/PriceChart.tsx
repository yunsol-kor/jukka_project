import { priceSourceName, PUBLIC_PRICE_DATASET, PUBLIC_PRICE_LICENSE, useIntradayPrices, useCurrentQuote, type PriceSource } from '../marketPrices';
import { useId, useMemo, useState, useRef, useEffect } from 'react';
import { Activity, CandlestickChart } from 'lucide-react';
import { formatPrice, type Stock } from '../data';
import { periodBars, pricePeriods, type PricePeriod, type PriceBar } from '../priceData';

export function PriceChart({ stock, prices, source }: { stock: Pick<Stock, 'name'> & {code?:string}; prices: PriceBar[]; source: PriceSource }) {
 const [period, setPeriod] = useState<PricePeriod | '오늘'>(source === 'naver' ? '오늘' : '1개월');
 const [viewport,setViewport]=useState({start:0,width:680});
 const svgRef=useRef<SVGSVGElement>(null);
 const pointers=useRef(new Map<number,number>());
 const clampView=(start:number,width:number)=>({start:Math.max(0,Math.min(680-width,start)),width});
 const zoomAt=(factor:number,ratio:number)=>setViewport(view=>{
   const width=Math.max(170,Math.min(680,view.width*factor));
   return clampView(view.start+ratio*(view.width-width),width);
 });
 useEffect(()=>{
   const svg=svgRef.current;if(!svg)return;
   const wheel=(event:WheelEvent)=>{
     event.preventDefault();
     const box=svg.getBoundingClientRect();
     zoomAt(Math.exp(event.deltaY*.002),(event.clientX-box.left)/box.width);
   };
   svg.addEventListener('wheel',wheel,{passive:false});
   return ()=>svg.removeEventListener('wheel',wheel);
 });

 const [mode,setMode] = useState<'line'|'candle'>('line');
 const [active, setActive] = useState<number | null>(null);
 const intraday = useIntradayPrices(period==='오늘' && stock.code || '');
 const liveQuote = useCurrentQuote(stock.code || '');
 const id = useId();
 const publicData = source === 'data-go-kr';
 const today = period==='오늘';
 const bars = useMemo(() => {
   if (!today) return publicData && period==='1년' ? prices : periodBars(prices,period);
   const history = (intraday.data?.bars || []).filter(bar=>bar.date>='09:00'&&bar.date<='15:30');
   const quote=liveQuote.data;
   if (!history.length || !quote || quote.marketStatus!=='OPEN') return history;
   const local = new Date(new Date(quote.timestamp).getTime()+9*3600000).toISOString();
   if (local.slice(0,10).replaceAll('-','')!==intraday.data?.date) return history;
   if (local.slice(11,16)<history[history.length-1].date) return history;
   if (local.slice(11,16)<'09:00'||local.slice(11,16)>'15:30') return history;
   const price=quote.price;
   return [...history,{date:local.slice(11,19),open:price,close:price,high:price,low:price}];
 }, [prices,period,publicData,today,intraday.data,liveQuote.data]);
 const selected = bars[Math.min(active ?? bars.length-1,bars.length-1)];
 const min = Math.min(...bars.map(b=>mode==='line'?b.close:b.low)), max = Math.max(...bars.map(b=>mode==='line'?b.close:b.high));
 const pad = Math.max((max-min)*.18,10), bottom=min-pad, top=max+pad;
 const y = (price:number) => 238-(price-bottom)/(top-bottom)*214;
 const minutes = (time:string) => Number(time.slice(0,2))*60+Number(time.slice(3,5))+Number(time.slice(6,8)||0)/60;
 const step = today ? 560/390 : 560 / Math.max(bars.length,1);
 const x = (index:number) => today ? 18+Math.max(0,Math.min(390,minutes(bars[index].date)-540))/390*560 : mode==='line' ? 18+index/Math.max(bars.length-1,1)*560 : 18+step*(index+.5);
 const base = today ? intraday.data?.previousClose || bars[0]?.open : bars[0]?.open;
 const diff = bars.length ? bars.at(-1)!.close-(base || bars[0].open) : 0;
 const selectedDiff=selected&&base?selected.close-base:0;
 const percent = base ? selectedDiff/base*100 : 0;
 const color = diff>=0?'#f16b62':'#4887e8';
 const path = bars.map((bar,i)=>`${i?'L':'M'}${x(i).toFixed(2)},${y(bar.close).toFixed(2)}`).join(' ');
 const signed = (v:number) => `${v>=0?'+':'-'}${formatPrice(Math.abs(v))}`;
 const choosePeriod=(p:typeof period)=>{setPeriod(p);setActive(null);setViewport({start:0,width:680});};
 return <section className="price-chart-section" aria-label="주가 차트">
  <div className="price-chart-heading"><h3>주가 흐름</h3><div className="chart-mode-switch" aria-label="차트 형태"><button aria-label="선 그래프" aria-pressed={mode==='line'} onClick={()=>setMode('line')}><Activity size={17}/></button><button aria-label="봉 차트" aria-pressed={mode==='candle'} onClick={()=>setMode('candle')}><CandlestickChart size={17}/></button></div></div>
  <div className="price-chart-periods" role="group" aria-label="주가 차트 기간">{stock.code&&<button aria-pressed={today} onClick={()=>choosePeriod('오늘')}>오늘</button>}{pricePeriods.map(p=><button key={p} aria-pressed={period===p} onClick={()=>choosePeriod(p)}>{p}</button>)}</div>
  {!selected ? <div className="chart-loading" role="status"><Activity size={28}/><p>{intraday.failed?'오늘 차트를 불러오지 못했어요. 다른 기간을 선택해 주세요.':'오늘의 주가 흐름을 불러오고 있어요.'}</p></div> : <>
  <div className="chart-price-readout"><strong>{formatPrice(selected.close)}<small>원</small></strong><div className="chart-performance" aria-label="선택 시점 등락"><span className={selectedDiff>0?'price-up':selectedDiff<0?'price-down':'price-flat'}>{percent>0?'+':''}{percent.toFixed(2)}%<small>{signed(selectedDiff)}원</small></span><span className="chart-performance-baseline">{today?'전일 종가 대비':period+' 시작가 대비'}</span></div></div>
  <div className="price-chart-readout" aria-live="polite"><time>{selected.date}</time>{mode==='candle'&&<><span>시가 <b>{formatPrice(selected.open)}</b></span><span>고가 <b>{formatPrice(selected.high)}</b></span><span>저가 <b>{formatPrice(selected.low)}</b></span></>}<span>종가 <b>{formatPrice(selected.close)}</b></span></div>
  <div className="chart-scroll"><svg className="price-chart" ref={svgRef} viewBox={`${viewport.start} 0 ${viewport.width} 278`} preserveAspectRatio="none" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`} tabIndex={0}
   onDoubleClick={()=>setViewport({start:0,width:680})}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,e.clientX);}}
   onPointerUp={e=>{pointers.current.delete(e.pointerId);}}
   onPointerCancel={e=>{pointers.current.delete(e.pointerId);}}
   onPointerMove={e=>{
    if(pointers.current.has(e.pointerId)){
      const old=[...pointers.current.values()];
      const previous=pointers.current.get(e.pointerId)!;
      pointers.current.set(e.pointerId,e.clientX);
      const next=[...pointers.current.values()];
      const box=e.currentTarget.getBoundingClientRect();
      if(old.length===2){
        const distance=Math.abs(old[1]-old[0]),newDistance=Math.abs(next[1]-next[0]);
        if(newDistance>8)zoomAt(distance/newDistance,((next[0]+next[1])/2-box.left)/box.width);
      }else setViewport(view=>clampView(view.start-(e.clientX-previous)/box.width*view.width,view.width));
      return;
    }
    const bounds=e.currentTarget.getBoundingClientRect(); const position=viewport.start+(e.clientX-bounds.left)/bounds.width*viewport.width; if(today){let closest=0;for(let i=1;i<bars.length;i++)if(Math.abs(x(i)-position)<Math.abs(x(closest)-position))closest=i;setActive(closest);}else setActive(Math.max(0,Math.min(bars.length-1,Math.round((position-18)/560*(bars.length-1)))));}}
   onPointerLeave={()=>setActive(null)} onBlur={()=>setActive(null)}
   onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setActive(i=>Math.max(0,Math.min(bars.length-1,(i??bars.length-1)+(e.key==='ArrowLeft'?-1:1))));}}}>
   <title id={`${id}-title`}>{stock.name} {period} 주가 {mode==='line'?'선':'캔들'} 차트 · {priceSourceName(today?'naver':source)} {today?'분봉':'일봉'}</title>
   <defs><linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".17"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
   {[0,1,2,3].map(i=>{const value=bottom+(top-bottom)*i/3;return <g key={i}><line x1="18" x2="578" y1={y(value)} y2={y(value)} stroke="#edf1f5"/><text x="600" y={y(value)+4} className="price-axis">{formatPrice(Math.round(value))}</text></g>;})}
   {today&&<><rect x={x(bars.length-1)} y="12" width={Math.max(0,578-x(bars.length-1))} height="236" fill="#f8fafc"/><line x1={x(bars.length-1)} x2={x(bars.length-1)} y1="12" y2="248" stroke="#d8e0e9" strokeDasharray="3 4"/></>}
   {mode==='line'?<><path d={`${path} L${x(bars.length-1)},248 L18,248 Z`} fill={`url(#${id}-fill)`}/><path d={path} fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/><circle className={today&&liveQuote.data?.marketStatus==='OPEN'?'live-chart-dot':''} cx={x(bars.length-1)} cy={y(bars.at(-1)!.close)} r="4" fill={color} stroke="white" strokeWidth="2"/></>:bars.map((bar,i)=>{const c=bar.close>=bar.open?'#ef746b':'#4f8de5';const width=Math.min(step*.58,12);return <g key={bar.date}><line x1={x(i)} x2={x(i)} y1={y(bar.high)} y2={y(bar.low)} stroke={c} strokeWidth="1.4"/><rect x={x(i)-width/2} y={Math.min(y(bar.open),y(bar.close))} width={width} height={Math.max(Math.abs(y(bar.open)-y(bar.close)),1.5)} fill={c} rx="1"/></g>;})}
   {active!==null&&selected&&<g><line x1={x(Math.min(active,bars.length-1))} x2={x(Math.min(active,bars.length-1))} y1="12" y2="248" stroke="#bcc8d3" strokeDasharray="3 4"/><circle cx={x(Math.min(active,bars.length-1))} cy={y(selected.close)} r="5" fill={color} stroke="white" strokeWidth="3"/></g>}
   {today ? ['09:00','10:00','11:00','12:00','13:00','14:00','15:30'].map((time,i)=><text key={time} x={18+(minutes(time)-540)/390*560} y="274" textAnchor={i===0?'start':i===6?'end':'middle'} className="price-axis">{time}</text>) : <><text x="18" y="274" className="price-axis">{bars[0].date}</text><text x="578" y="274" textAnchor="end" className="price-axis">{bars.at(-1)!.date}</text></>}
  </svg></div>
  <div className="price-chart-caption"><span>{mode==='line'?'종가 기준 선 그래프':'시가 대비 상승 · 하락'}</span><span>단위: 원 · {today?'분봉':period==='1년'&&!publicData?'주봉':'일봉'} · {priceSourceName(today?'naver':source)}</span></div>
  {today&&intraday.data&&<p className="price-attribution">{intraday.data.date.slice(0,4)}.{intraday.data.date.slice(4,6)}.{intraday.data.date.slice(6,8)} 거래일 · 현재가 1초 확인 · 분봉 1분 갱신{intraday.failed||liveQuote.failed?' · 갱신 지연 · 마지막 수신 데이터':''}{liveQuote.data&&<span>제공처 응답 시각 {new Date(liveQuote.data.timestamp).toLocaleTimeString('ko-KR')}</span>}</p>}
  </>}
  {source==='naver'&&<p className="price-attribution"><a href={`https://finance.naver.com/item/main.naver?code=${stock.code}`} target="_blank" rel="noreferrer">출처: 네이버페이 증권</a><span>제공처에 따라 시세가 지연될 수 있어요.</span></p>}
  {publicData&&<p className="price-attribution">출처 <a href={PUBLIC_PRICE_DATASET} target="_blank" rel="noreferrer">금융위원회 주식시세정보 · 공공데이터포털</a><span>원천 한국거래소(KRX) · 다음 영업일 갱신</span><a href={PUBLIC_PRICE_LICENSE} target="_blank" rel="noreferrer">공공누리 제4유형 (출처표시·상업적 이용금지·변경금지)</a></p>}
  <p id={`${id}-help`} className="price-chart-help">휠 또는 두 손가락으로 확대 · 드래그로 이동 · 더블클릭으로 전체 보기</p>
 </section>;
}
