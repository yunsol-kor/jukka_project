import { priceSourceName, PUBLIC_PRICE_DATASET, PUBLIC_PRICE_LICENSE, useIntradayPrices, useCurrentQuote, type PriceSource } from '../marketPrices';
import { useId, useMemo, useState, useRef, useEffect } from 'react';
import { Activity, CandlestickChart } from 'lucide-react';
import { formatPrice, type Stock } from '../data';
import { periodBars, pricePeriods, type PricePeriod, type PriceBar } from '../priceData';

export function PriceChart({ stock, prices, source }: { stock: Pick<Stock, 'name'> & {code?:string}; prices: PriceBar[]; source: PriceSource }) {
 const [period, setPeriod] = useState<PricePeriod | '오늘'>(source === 'naver' ? '오늘' : '1개월');
 const [viewport,setViewport]=useState({start:0,width:680});
 const anchor=useRef<{from:string;to:string}|null>(null);
 const [windowDates,setWindowDates]=useState<{from:string;to:string}|null>(null);
 const svgRef=useRef<SVGSVGElement>(null);
 const [chartHeight,setChartHeight]=useState(278);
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
 const allBars = useMemo(() => {
   if (!today) return periodBars(prices,period);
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
 const visibleStart=viewport.start/680,visibleEnd=(viewport.start+viewport.width)/680;
 const bounds=anchor.current;
 const startIndex=bounds?Math.max(0,allBars.findIndex(b=>b.date>=bounds.from)):Math.floor(visibleStart*Math.max(0,allBars.length-1));
 const endIndex=bounds?Math.max(startIndex,allBars.length-1-[...allBars].reverse().findIndex(b=>b.date<=bounds.to)):Math.ceil(visibleEnd*Math.max(0,allBars.length-1));
 const bars=allBars.slice(startIndex,endIndex+1);
 useEffect(()=>{if(viewport.width===680){anchor.current=null;setWindowDates(null);return;}const from=Math.floor(visibleStart*Math.max(0,allBars.length-1)),to=Math.ceil(visibleEnd*Math.max(0,allBars.length-1));if(allBars[from]&&allBars[to]){const dates={from:allBars[from].date,to:allBars[to].date};anchor.current=dates;setWindowDates(dates);}},[viewport]);
 const reset=()=>{anchor.current=null;setWindowDates(null);setViewport({start:0,width:680});setActive(null);};
 const selected = bars[Math.min(active ?? bars.length-1,bars.length-1)];
 const min = Math.min(...bars.map(b=>b.low)), max = Math.max(...bars.map(b=>b.high));
 const highIndex=bars.reduce((best,b,i)=>b.high>bars[best].high?i:best,0);
 const lowIndex=bars.reduce((best,b,i)=>b.low<bars[best].low?i:best,0);
 const pad = Math.max((max-min)*.18,10), bottom=min-pad, top=max+pad;
 const y = (price:number) => (chartHeight-40)-(price-bottom)/(top-bottom)*(chartHeight-64);
 const minutes = (time:string) => Number(time.slice(0,2))*60+Number(time.slice(3,5))+Number(time.slice(6,8)||0)/60;
 const step = 560 / Math.max(bars.length,1);
 const x = (index:number) => today&&!windowDates ? 18+Math.max(0,Math.min(390,minutes(bars[index].date)-540))/390*560 : mode==='line' ? 18+index/Math.max(bars.length-1,1)*560 : 18+step*(index+.5);
 const base = today ? intraday.data?.previousClose || allBars[0]?.open : allBars[0]?.open;
 const diff = bars.length ? bars.at(-1)!.close-(base || bars[0].open) : 0;
 const color = diff>=0?'#f04452':'#3182f6';
 const path = bars.map((bar,i)=>`${i?'L':'M'}${x(i).toFixed(2)},${y(bar.close).toFixed(2)}`).join(' ');
 const extremeLabel=(kind:'high'|'low'|'flat',index:number)=>{
  const price=kind==='low'?bars[index].low:bars[index].high;
  const label=(kind==='high'?'최고가':kind==='low'?'최저가':'최고·최저가')+' '+formatPrice(price)+'원';
  const pointX=x(index),pointY=y(price);
  const top=kind==='low'?Math.min(84,(pointY+9)/chartHeight*100):Math.max(2,(pointY-31)/chartHeight*100);
  return <div className={'chart-extreme chart-extreme-label chart-extreme-'+kind} role="group" aria-label={label+' · '+bars[index].date} title={bars[index].date} style={{left:Math.max(3,Math.min(97,pointX/680*100))+'%',top:top+'%',transform:pointX>340?'translateX(-100%)':undefined}}>{label}</div>;
 };
 const extremePoint=(kind:'high'|'low'|'flat',index:number)=><circle className="chart-extreme-point" cx={x(index)} cy={y(kind==='low'?bars[index].low:bars[index].high)} r="3" fill={kind==='high'?'#b74b47':kind==='low'?'#3267a4':'#536c5e'} stroke="white" strokeWidth="1.5"/>;
 const choosePeriod=(p:typeof period)=>{setPeriod(p);reset();};
 useEffect(()=>{
   const element=svgRef.current;
   if(!element||typeof ResizeObserver==='undefined')return;
   const observer=new ResizeObserver(entries=>{
     const height=entries[0]?.contentRect.height;
     if(height&&height>=200)setChartHeight(Math.round(height));
   });
   observer.observe(element);
   return ()=>observer.disconnect();
 },[!!selected]);
 return <section className="price-chart-section" aria-label="주가 차트">
  <div className="price-chart-heading"><h3><Activity size={17} aria-hidden="true"/>주가 흐름</h3><div className="chart-mode-switch" aria-label="차트 형태"><button aria-label="선 그래프" aria-pressed={mode==='line'} onClick={()=>setMode('line')}><Activity size={17}/></button><button aria-label="봉 차트" aria-pressed={mode==='candle'} onClick={()=>setMode('candle')}><CandlestickChart size={17}/></button></div></div>
  <div className="price-chart-periods" role="group" aria-label="주가 차트 기간">{stock.code&&<button aria-pressed={today} onClick={()=>choosePeriod('오늘')}>실시간</button>}{pricePeriods.map(p=><button key={p} aria-pressed={period===p} onClick={()=>choosePeriod(p)}>{{'1주':'주간','1개월':'월간','3개월':'3개월','6개월':'6개월','1년':'연간'}[p]}</button>)}</div>
  {!selected ? <div className="chart-loading" role="status"><Activity size={28}/><p>{intraday.failed?'오늘 차트를 불러오지 못했어요. 다른 기간을 선택해 주세요.':'당일 차트 조회 중'}</p></div> : <>
  <div className="chart-scroll"><svg className="price-chart" ref={svgRef} viewBox={`0 0 680 ${chartHeight}`} data-window={windowDates?windowDates.from+"/"+windowDates.to:"all"} preserveAspectRatio="none" role="img" aria-labelledby={`${id}-title`} tabIndex={0}
   onDoubleClick={reset}
   onPointerDown={e=>{e.currentTarget.setPointerCapture?.(e.pointerId);pointers.current.set(e.pointerId,e.clientX);const box=e.currentTarget.getBoundingClientRect();setActive(Math.max(0,Math.min(bars.length-1,Math.round(((e.clientX-box.left)/box.width*680-18)/560*(bars.length-1)))));}}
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
    const bounds=e.currentTarget.getBoundingClientRect(); const position=(e.clientX-bounds.left)/bounds.width*680; if(today){let closest=0;for(let i=1;i<bars.length;i++)if(Math.abs(x(i)-position)<Math.abs(x(closest)-position))closest=i;setActive(closest);}else setActive(Math.max(0,Math.min(bars.length-1,Math.round((position-18)/560*(bars.length-1)))));}}
   onPointerLeave={()=>{if(!pointers.current.size)setActive(null);}} onBlur={()=>setActive(null)}
   onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setActive(i=>Math.max(0,Math.min(bars.length-1,(i??bars.length-1)+(e.key==='ArrowLeft'?-1:1))));}}}>
   <title id={`${id}-title`}>{stock.name} {period} 주가 {mode==='line'?'선':'캔들'} 차트 · {priceSourceName(today?'naver':source)} {today?'분봉':'일봉'}</title>
   <defs><linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".10"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
   {[0,1,2,3].map(i=>{const value=bottom+(top-bottom)*i/3;return <g key={i}><line x1="18" x2="578" y1={y(value)} y2={y(value)} stroke="#edf1f5"/></g>;})}
   {today&&<><rect x={x(bars.length-1)} y="12" width={Math.max(0,578-x(bars.length-1))} height={chartHeight-42} fill="#f8fafc"/><line x1={x(bars.length-1)} x2={x(bars.length-1)} y1="12" y2={chartHeight-30} stroke="#d8e0e9" strokeDasharray="3 4"/></>}
   {mode==='line'?<><path d={`${path} L${x(bars.length-1)},${chartHeight-30} L18,${chartHeight-30} Z`} fill={`url(#${id}-fill)`}/><path d={path} fill="none" stroke={color} strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/><circle className={today&&liveQuote.data?.marketStatus==='OPEN'?'live-chart-dot':''} cx={x(bars.length-1)} cy={y(bars.at(-1)!.close)} r="4" fill={color} stroke="white" strokeWidth="2"/></>:bars.map((bar,i)=>{const c=bar.close>=bar.open?'#ef746b':'#4f8de5';const width=Math.min(step*.58,12);return <g key={bar.date}><line x1={x(i)} x2={x(i)} y1={y(bar.high)} y2={y(bar.low)} stroke={c} strokeWidth="1.4"/><rect x={x(i)-width/2} y={Math.min(y(bar.open),y(bar.close))} width={width} height={Math.max(Math.abs(y(bar.open)-y(bar.close)),1.5)} fill={c} rx="1"/></g>;})}
   {max===min?extremePoint('flat',highIndex):<>{extremePoint('high',highIndex)}{extremePoint('low',lowIndex)}</>}
   {active!==null&&selected&&<g><line x1="18" x2="578" y1={y(selected.close)} y2={y(selected.close)} stroke="#bcc8d3" strokeDasharray="3 4"/><line x1={x(Math.min(active,bars.length-1))} x2={x(Math.min(active,bars.length-1))} y1="12" y2={chartHeight-30} stroke="#bcc8d3" strokeDasharray="3 4"/><circle cx={x(Math.min(active,bars.length-1))} cy={y(selected.close)} r="5" fill={color} stroke="white" strokeWidth="3"/></g>}

  </svg><div className="chart-price-axis" aria-label="가격축">{[0,1,2,3].map(i=>{const value=bottom+(top-bottom)*i/3;return <span key={i} style={{top:y(value)/chartHeight*100+'%'}}>{formatPrice(Math.round(value))}</span>;})}</div>
  <div className="chart-time-axis" aria-label={today?'시간축':'날짜축'}>{today&&!windowDates?['09:00','11:00','13:00','15:30'].map(time=><span key={time} style={{left:(18+(minutes(time)-540)/390*560)/680*100+'%'}}>{time}</span>):<><span style={{left:18/680*100+'%'}}>{bars[0].date}</span><span style={{left:578/680*100+'%'}}>{bars.at(-1)!.date}</span></>}</div>{max===min?extremeLabel('flat',highIndex):<>{extremeLabel('high',highIndex)}{extremeLabel('low',lowIndex)}</>}{active!==null&&selected&&<div className="chart-hover-tooltip" role="tooltip" style={{left:Math.max(3,Math.min(97,x(Math.min(active,bars.length-1))/680*100))+'%',transform:x(Math.min(active,bars.length-1))>340?'translateX(-100%)':undefined}}><time>{today?intraday.data?.date+' '+selected.date:selected.date}</time>{mode==='candle'?<><span>시가 <b>{formatPrice(selected.open)}원</b></span><span>고가 <b>{formatPrice(selected.high)}원</b></span><span>저가 <b>{formatPrice(selected.low)}원</b></span><span>종가 <b>{formatPrice(selected.close)}원</b></span></>:<span>가격 <b>{formatPrice(selected.close)}원</b></span>}{selected.volume!==undefined&&<span>거래량 <b>{selected.volume.toLocaleString('ko-KR')}주</b></span>}</div>}</div>
  <div className="price-chart-caption"><span>{mode==='line'?'종가 기준 선 그래프':'시가 대비 상승 · 하락'}</span><span>단위: 원 · {today?'분봉':period==='1년'?'주봉':'일봉'} · {priceSourceName(today?'naver':source)}</span></div>
  </>}
  {source==='naver'&&<p className="price-attribution"><a href={`https://finance.naver.com/item/main.naver?code=${stock.code}`} target="_blank" rel="noreferrer">출처: 네이버페이 증권</a></p>}
  {publicData&&<p className="price-attribution">출처 <a href={PUBLIC_PRICE_DATASET} target="_blank" rel="noreferrer">금융위원회 주식시세정보 · 공공데이터포털</a><span>원천 한국거래소(KRX) · 다음 영업일 갱신</span><a href={PUBLIC_PRICE_LICENSE} target="_blank" rel="noreferrer">공공누리 제4유형 (출처표시·상업적 이용금지·변경금지)</a></p>}
 </section>;
}
