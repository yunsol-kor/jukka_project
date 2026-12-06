import {AnimatedIndexNumber,useMarketTilt} from './MarketMotion';
import {useId,useState} from 'react';
import {ArrowUpRight,ArrowRight,Sparkles,Newspaper,Activity,RefreshCw,Pause,Play} from 'lucide-react';
import {useFeed} from '../useFeed';
import {formatUpdate} from './formatUpdate';
export type IndexPoint={date:string;value:number};
type IndexSnapshot={code:string;name:string;value:number;change:number|null;changePercent:number|null;asOf:string;status:string;history:IndexPoint[];intraday:IndexPoint[]};
type Period='day'|'week'|'month'|'year';
export function indexSeries(index:IndexSnapshot,period:Period){if(period==='day')return index.intraday;const last=index.history.at(-1);if(!last)return [];const date=new Date(last.date+'T00:00:00Z');if(period==='week')date.setUTCDate(date.getUTCDate()-7);else{const day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()-(period==='month'?1:12));date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));}return index.history.filter(p=>p.date>date.toISOString().slice(0,10));}
const number=(n:number)=>n.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2});
const signed=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
function shortDate(date:string,intraday:boolean){return intraday?date.slice(11,16):date.slice(5,10).replace('-','.');}
function IndexLine({index,period}:{index:IndexSnapshot;period:Period}){const id=useId(),[active,setActive]=useState<number|null>(null),points=indexSeries(index,period);if(points.length<2)return <div className="home-index-empty">구간 자료 미제공</div>;const values=points.map(p=>p.value),low=Math.min(...values),high=Math.max(...values),padding=Math.max((high-low)*.14,.1),min=low-padding,max=high+padding,x=(i:number)=>5+i/(points.length-1)*250,y=(value:number)=>77-(value-min)/(max-min)*67,path=points.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(p.value).toFixed(1)).join(' '),color=(index.changePercent??0)>=0?'#e4857d':'#7ba4da',chosen=active===null?null:points[Math.min(active,points.length-1)];const select=(event:React.PointerEvent<SVGSVGElement>)=>{const box=event.currentTarget.getBoundingClientRect();setActive(Math.max(0,Math.min(points.length-1,Math.round((event.clientX-box.left)/box.width*(points.length-1)))));};return <div className="home-index-chart"><svg viewBox="0 0 260 88" preserveAspectRatio="none" role="img" aria-label={index.name+' '+({day:'실시간',week:'주간',month:'월간',year:'연간'}[period])+' 추이'} data-points={points.length} onPointerMove={select} onPointerDown={select} onPointerLeave={()=>setActive(null)}><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".16"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>{[15,45,76].map(v=><line key={v} x1="5" x2="255" y1={v} y2={v} stroke="#edf2ee"/>)}<path d={path+' L255,85 L5,85 Z'} fill={'url(#'+id+')'}/><path key={path} className="market-index-line" d={path} fill="none" stroke={color} strokeWidth="2.1" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>{chosen&&<><line x1={x(Math.min(active!,points.length-1))} x2={x(Math.min(active!,points.length-1))} y1="5" y2="85" stroke="#bccfc2" strokeDasharray="2 3"/><circle cx={x(Math.min(active!,points.length-1))} cy={y(chosen.value)} r="3" fill={color} stroke="white" strokeWidth="1.5"/></>}</svg>{chosen&&<div className="home-index-tooltip" role="tooltip" style={{left:Math.max(5,Math.min(95,active!/(points.length-1)*100))+'%',transform:active!>points.length/2?'translateX(-100%)':undefined}}><span>{chosen.date.slice(0,10)} {period==='day'?shortDate(chosen.date,true):''}</span><b>{number(chosen.value)} pt</b></div>}<div className="home-index-dates"><span>{shortDate(points[0].date,period==='day')}</span><span>{shortDate(points.at(-1)!.date,period==='day')}</span></div></div>;}
export function HomeMarketHero({onPicks,onNews}:{onPicks?:()=>void;onNews?:()=>void}) {
  const marketRef=useMarketTilt();
  const [period,setPeriod]=useState<Period>('day');
  const [attempt,retry]=useState(0);
  const [motionPaused,setMotionPaused]=useState(false);
  const feed=useFeed<{indices:IndexSnapshot[];fetchedAt:string}>('/api/stocks?topic=overview&attempt='+attempt,60000);
  const indices=Array.isArray(feed.data?.indices)?feed.data.indices:[];

  return <section className="home-market-hero" aria-label="국내 시장 한눈에" data-motion={motionPaused?'paused':'running'}>
    <div className="home-hero-atmosphere" aria-hidden="true">
      <span className="home-hero-glow home-hero-glow-mint"/>
      <span className="home-hero-glow home-hero-glow-gold"/>
      <svg className="home-hero-contours" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M200 390C380 390 310 40 540 40S730 220 880 110"/>
        <path d="M170 410C350 410 280 20 530 20S740 190 890 80"/>
        <path d="M140 430C320 430 250 0 520 0S750 160 900 50"/>
      </svg>
    </div>
    <div className="home-hero-copy">
      <span className="home-hero-eyebrow"><span/>JUKKA MARKET</span>
      <h1>시장의 흐름,<br/><span>투자의 근거.</span></h1>
      <p>주가 · 뉴스 · 커뮤니티<br/>흩어진 정보를 하나의 흐름으로.</p>
      <div className="home-hero-actions">
        {onPicks&&<button onClick={onPicks}><Sparkles size={15} aria-hidden="true"/>투자 아이디어 찾기<ArrowUpRight size={16} aria-hidden="true"/></button>}
        {onNews&&<button className="home-hero-secondary" onClick={onNews}><Newspaper size={14} aria-hidden="true"/>시장 뉴스<ArrowRight size={14} aria-hidden="true"/></button>}
      </div>
      <span className="home-hero-date">{new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'})}</span>
    </div>
    <div className="home-market-visual" ref={marketRef}>
      <div className="home-market-visual-heading">
        <span><Activity size={14} aria-hidden="true"/>국내 시장</span>
        <div className="home-index-periods" role="group" aria-label="시장 지수 기간">
          {([['day','실시간'],['week','주간'],['month','월간'],['year','연간']] as const).map(([key,label])=><button key={key} aria-pressed={period===key} onClick={()=>setPeriod(key)}>{label}</button>)}
        </div>
      </div>
      <div className="home-index-cards">
        {['KOSPI','KOSDAQ'].map(code=>{
          const index=indices.find(i=>i.code===code);
          return <article className="home-index-card" key={code}>
            <header><span className={'home-index-symbol '+code.toLowerCase()}>{code==='KOSPI'?'K':'Q'}</span><div><h2>{code==='KOSPI'?'코스피':'코스닥'}</h2><small>{code}</small></div><span className="home-index-session">{index?.status==='OPEN'?'장중':index?.status==='CLOSE'?'마감':''}</span></header>
            <div className="home-index-value">
              {index?<AnimatedIndexNumber value={index.value}/>:<strong>—</strong>}
              {index?.changePercent!==null&&index?.changePercent!==undefined&&<span className={index.changePercent>=0?'price-up':'price-down'}>{signed(index.changePercent)}<small>전일 대비</small></span>}
            </div>
            {index?<IndexLine index={index} period={period}/>:<div className="home-index-empty">{feed.failed?'연결 지연':'지수 조회 중'}</div>}
            {index&&<time className="home-index-time">{formatUpdate(index.asOf)} 기준</time>}
          </article>;
        })}
      </div>
      <div className="home-market-source">
        <button className="home-hero-motion-toggle" aria-label={motionPaused?'배너 모션 재생':'배너 모션 일시정지'} aria-pressed={motionPaused} title={motionPaused?'배너 모션 재생':'배너 모션 일시정지'} onClick={()=>setMotionPaused(value=>!value)}>
          {motionPaused?<Play size={10} aria-hidden="true"/>:<Pause size={10} aria-hidden="true"/>}
        </button>
        <a href="https://stock.naver.com/domestic" target="_blank" rel="noreferrer">네이버페이 증권 제공</a>
        {feed.failed&&<button onClick={()=>retry(n=>n+1)}><RefreshCw size={11} aria-hidden="true"/>다시 조회</button>}
      </div>
    </div>
  </section>;
}
