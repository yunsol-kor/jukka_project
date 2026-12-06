import {useEffect,useRef,useState} from 'react';
import {Sparkles,ChevronDown,CircleCheck,Eye,ShieldAlert,Clock3} from 'lucide-react';
import {AnalysisMeta} from './AnalysisMeta';
import {recommendationLabel} from '../lib/recommendationLabels';
import type {CurrentQuote} from '../marketPrices';

type Finding={text:string;sources:number[]};
type CheckItem={title:string;check:string;positiveSignal:string;warningSignal:string;sources:number[]};
type Entry={label:string;tone:'consider'|'wait'|'caution'|'insufficient';headline:string;reason:string;next:string;price:null|{asOf:string;lastClose:number;sessions?:number;position?:{label:string;tone:string;description:string};change20Sessions:number;deviation20Sessions:number;rangePosition:number|null;rangeLow:number;rangeHigh:number};rules:{change20Sessions:number;deviation20Sessions:number}};
type Assessment={code:string;stance:'검토 가능'|'관망'|'주의'|'판단 보류';entry?:Entry;summary:string;horizon:string;positives:Finding[];risks:Finding[];conditions:string[];checklist?:CheckItem[];missing:string[];sources:{title:string;url:string;date?:string}[];createdAt:string};
const stances={'검토 가능':{className:'consider',Icon:CircleCheck},'관망':{className:'wait',Icon:Eye},'주의':{className:'caution',Icon:ShieldAlert},'판단 보류':{className:'insufficient',Icon:Clock3}};

export function InvestmentAssessment({code,currentQuote,quoteDelayed=false,trigger=0}:{code:string;currentQuote?:CurrentQuote;quoteDelayed?:boolean;trigger?:number}){
  const [data,setData]=useState<Assessment>(),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>{const old=request.current;request.current=null;old?.abort();},[]);
  async function assess(){
    const ctl=new AbortController();request.current?.abort();request.current=ctl;
    const deadline=setTimeout(()=>ctl.abort(),70000);setBusy(true);setError('');
    try{
      const response=await fetch('/api/market?topic=investmentAssessment&code='+code,{method:'POST',signal:ctl.signal});
      const value=await response.json();
      if(!response.ok)throw Error(value.error||'투자 판단을 불러오지 못했어요.');
      if(value.code!==code||!Object.hasOwn(stances,value.stance)||!Array.isArray(value.positives)||!Array.isArray(value.risks)||!Array.isArray(value.conditions)||!Array.isArray(value.sources))throw Error('투자 판단 형식을 확인하지 못했어요.');
      if(!ctl.signal.aborted)setData(value);
    }catch(reason){if(request.current===ctl)setError(ctl.signal.aborted?'분석 시간이 길어졌어요. 다시 시도해 주세요.':reason instanceof Error?reason.message:'투자 판단에 실패했어요.');}
    finally{clearTimeout(deadline);if(request.current===ctl)setBusy(false);}
  }
  useEffect(()=>{if(trigger>0)void assess();},[trigger]);
  const tone=data?stances[data.stance]:null;
  return <section className="investment-assessment" aria-label="AI 투자 판단" aria-busy={busy}>
    <header className="investment-heading"><div><span className="investment-eyebrow"><Sparkles size={14}/>AI 투자 판단</span><h2>매수 시점 분석</h2><p>가격 위치·실적·위험 요인 분석</p></div>
      <button className="investment-action" disabled={busy} onClick={assess}>{busy?'판단 중…':data?'다시 판단':error?'판단 다시 시도':'투자 판단 보기'}</button>
    </header>
    {busy&&<p className="investment-status" role="status">실적과 가격을 비교하고 투자 전 확인할 조건을 정리하고 있어요.</p>}
    {error&&<p className="investment-error" role="alert">{error}</p>}
    {data&&(busy||error)&&<p className="analysis-update-note" role="status">이전 분석 결과예요. {busy?'새 자료로 갱신하고 있어요.':'갱신에 실패해 마지막 결과를 표시해요.'}</p>}
    {data&&tone&&<>
      {data.entry?<EntryView entry={data.entry} currentQuote={currentQuote} quoteDelayed={quoteDelayed}/>:<div className={'investment-verdict '+tone.className}><span><tone.Icon size={21}/>{recommendationLabel(data.stance)}</span><p>{data.summary}</p></div>}
      <div className="investment-key-reasons">
        <section><h3>긍정 요인</h3>{data.positives.length?data.positives.slice(0,2).map((row,i)=><p key={i}>{row.text}<FindingSources ids={row.sources} sources={data.sources}/></p>):<p>아직 충분한 근거가 없어요.</p>}</section>
        <section><h3>주의 요인</h3>{data.risks.length?data.risks.slice(0,2).map((row,i)=><p key={i}>{row.text}<FindingSources ids={row.sources} sources={data.sources}/></p>):<p>확인된 위험이 없다고 안전한 투자를 뜻하지는 않아요.</p>}</section>
      </div>
      <details className="analysis-extra"><summary>판단 상세 펼치기</summary><section className="investment-checklist" aria-label="매수 전 확인"><h3>매수 전 확인</h3>
        <p>{data.entry?.next||'아래 확인 조건을 참고하세요.'}</p>
        {data.checklist?.length?<ol>{data.checklist.slice(0,3).map((row,i)=><li key={i}><h4>{row.title}</h4><p>{row.check}</p><dl><div><dt>기대가 이어지려면</dt><dd>{row.positiveSignal}</dd></div><div><dt>다시 조심해야 할 때</dt><dd>{row.warningSignal}</dd></div></dl><FindingSources ids={row.sources} sources={data.sources}/></li>)}</ol>:<ul>{(data.conditions.length?data.conditions:['최근 실적과 공시를 추가로 확인하세요.']).map((row,i)=><li key={i}>{row}</li>)}</ul>}
      </section>
      {!!data.missing?.length&&<p className="investment-missing">확인 부족: {data.missing.join(' · ')}</p>}
      </details><details className="investment-more"><summary>상세 분석·수치·근거 보기<ChevronDown size={16}/></summary>
        {data.entry&&<section><h3>기업 검토 의견 · {recommendationLabel(data.stance)}</h3><p>{data.summary}</p></section>}
        {data.entry&&<EntryDetails entry={data.entry}/>}
        <section><h3>분석에 사용한 원문</h3><ol>{data.sources.map((source,i)=><li key={source.url+i}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.date&&<small>{source.date}</small>}</li>)}</ol><p>실적과 뉴스·공시 제목·발췌 기준 · {data.horizon} 기업 검토 의견</p></section>
      </details>
      <AnalysisMeta createdAt={data.createdAt}>공개 자료 기준</AnalysisMeta>
    </>}
    <p className="investment-missing">AI 해석입니다. 투자 전 원문과 위험을 확인하세요.</p>
  </section>;
}

const signed=(value:number)=>(value>=0?'+':'')+value.toFixed(2)+'%';
const entryTitles:Record<string,string>={'조건부 진입 검토':'조건을 확인한 뒤 진입을 검토하세요.','추격 주의':'많이 오른 만큼, 서두르지 마세요.','진입 주의':'지금은 위험 요인부터 확인하세요.','관망':'지금은 조금 더 지켜보세요.','판단 보류':'아직 진입을 판단할 자료가 부족해요.'};
function EntryView({entry,currentQuote,quoteDelayed}:{entry:Entry;currentQuote?:CurrentQuote;quoteDelayed:boolean}) {
  const Icon=entry.tone==='consider'?CircleCheck:entry.tone==='caution'?ShieldAlert:entry.tone==='insufficient'?Clock3:Eye;
  const price=entry.price;
  const quote=currentQuote&&Number.isFinite(currentQuote.price)&&currentQuote.price>0&&Number.isFinite(Date.parse(currentQuote.timestamp))?currentQuote:undefined;
  const displayedPrice=quote?.price??price?.lastClose;
  const position=price&&displayedPrice!==undefined&&price.rangeHigh>price.rangeLow?(displayedPrice-price.rangeLow)/(price.rangeHigh-price.rangeLow)*100:null;
  const boundedPosition=position===null?null:Math.max(0,Math.min(100,position));
  const positionLabel=position===null?'위치 미확인':position<0?'기간 저점 이탈':position>100?'기간 고점 돌파':position<=20?'저점권':position>=80?'고점권':'중간 구간';
  const fromLow=price&&displayedPrice!==undefined?(displayedPrice/price.rangeLow-1)*100:null;
  const fromHigh=price&&displayedPrice!==undefined?(displayedPrice/price.rangeHigh-1)*100:null;
  return <section className="entry-assessment" aria-label="지금 진입 검토">
    <div className={'investment-verdict entry-verdict '+entry.tone}><span><Icon size={18}/>{recommendationLabel(entry.label)}</span><h3>{entryTitles[entry.label]||entry.headline}</h3><p>{entry.reason}</p></div>
    {(price||quote)&&<div className="entry-position-simple" aria-label="현재 가격 위치">
      <div className="entry-position-heading"><h3>{quote?'현재가':'확인된 종가'}</h3><span className="entry-period-badge">최근 {price?.sessions??30}거래일 기준</span></div>
      <div className="entry-current-quote"><strong>{(quote?.price??price!.lastClose).toLocaleString('ko-KR')}<small>원</small></strong>{quote&&Number.isFinite(quote.change)&&Number.isFinite(quote.difference)&&<span className={quote.difference>0?'quote-rise':quote.difference<0?'quote-fall':'quote-flat'}>전일 대비 {quote.difference>0?'+':''}{quote.difference.toLocaleString('ko-KR')}원 ({signed(quote.change)})</span>}</div>
      {quote?<small className="entry-quote-time">{quote.source==='kis'?'한국투자증권':'네이버페이 증권'} · {new Date(quote.timestamp).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} 기준{quoteDelayed?' · 갱신 지연':''}</small>:<small className="entry-quote-time">현재가를 확보하지 못해 {price!.asOf} 종가를 표시해요.</small>}
      {price&&<>
       <div className="entry-position-score"><div><span>가격 범위 내 위치</span><strong>{position===null?'—':position.toFixed(1)}{position!==null&&<small>%</small>}</strong></div><span className={'entry-position-label '+(position!==null&&position>=80?'high':position!==null&&position<=20?'low':'middle')}>{positionLabel}</span></div>
       {boundedPosition!==null&&<><meter min={0} max={100} value={boundedPosition} aria-label={'최근 '+(price.sessions??30)+'거래일 가격 범위 내 위치'} aria-valuetext={'가격 범위의 하단에서 '+position!.toFixed(1)+'% 위치'}/><div className="entry-range-labels"><span>하단 {price.rangeLow.toLocaleString('ko-KR')}원</span><span>상단 {price.rangeHigh.toLocaleString('ko-KR')}원</span></div></>}
       <p className="entry-position-explainer">0%는 기간 최저가, 100%는 기간 최고가예요. 상승 확률이 아니에요.</p>
       {fromLow!==null&&fromHigh!==null&&<dl className="entry-distance"><div><dt>기간 최저가 대비</dt><dd>{signed(fromLow)}</dd></div><div><dt>기간 최고가 대비</dt><dd>{signed(fromHigh)}</dd></div></dl>}
       <p>{quote?'현재가를 최근 가격 범위와 비교했어요. 저점권에서도 하락할 수 있고 고점권에서도 더 오를 수 있어요.':price.position?.description||'가격 위치는 최근 일봉 범위 기준이에요.'}</p><small>가격 범위: 최근 {price.sessions??30}거래일 · {price.asOf}까지의 일봉{quote?' / 현재가로 위치 계산':' / 종가로 위치 계산'}</small>
      </>}
    </div>}
  </section>;
}

function EntryDetails({entry}:{entry:Entry}) {
 return <>
  {entry.price&&<section><h3>가격 수치</h3><dl className="entry-price-metrics"><div><dt>최근 20거래일 변화</dt><dd>{signed(entry.price.change20Sessions)}</dd></div><div><dt>20일 평균과의 차이</dt><dd>{signed(entry.price.deviation20Sessions)}</dd></div></dl><p>{entry.price.asOf} 종가 {entry.price.lastClose.toLocaleString('ko-KR')}원 · 기간 최저 {entry.price.rangeLow.toLocaleString('ko-KR')}원 / 최고 {entry.price.rangeHigh.toLocaleString('ko-KR')}원</p></section>}
  <section><h3>판단 기준과 한계</h3><p>최근 최대 30거래일 가격 범위의 하위 20%는 저점권, 상위 20%는 고점권이에요. 21거래일 이상 자료가 있는 종목은 확보한 기간을 사용해요.</p><p>20거래일 상승률 {entry.rules.change20Sessions}% 이상 또는 20일 평균보다 {entry.rules.deviation20Sessions}% 이상 높으면 추격 주의로 표시해요.</p><p>서비스의 주의 표시 기준이며, 향후 수익률을 예측하는 검증된 모형은 아니에요. 저점권에서도 더 하락할 수 있고, 고점권에서도 더 상승할 수 있어요.</p></section>
 </>;
}

function FindingSources({ids,sources}:{ids:number[];sources:Assessment['sources']}) {
  return <span className="analysis-source-links">{[...new Set(ids)].filter(id=>Number.isInteger(id)&&id>=1&&id<=sources.length).map(id=><a key={id} href={sources[id-1].url} target="_blank" rel="noreferrer" aria-label={'근거 '+id+': '+sources[id-1].title}>근거 {id}</a>)}</span>;
}
