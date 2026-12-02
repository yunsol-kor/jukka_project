import {useEffect,useRef,useState} from 'react';
import {Sparkles,ChevronDown,CircleCheck,Eye,ShieldAlert,Clock3} from 'lucide-react';

type Finding={text:string;sources:number[]};
type Assessment={code:string;stance:'검토 가능'|'관망'|'주의'|'판단 보류';summary:string;horizon:string;positives:Finding[];risks:Finding[];conditions:string[];missing:string[];sources:{title:string;url:string;date?:string}[];createdAt:string};
const stances={'검토 가능':{className:'consider',Icon:CircleCheck},'관망':{className:'wait',Icon:Eye},'주의':{className:'caution',Icon:ShieldAlert},'판단 보류':{className:'insufficient',Icon:Clock3}};

export function InvestmentAssessment({code}:{code:string}){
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
  const tone=data?stances[data.stance]:null;
  return <section className="investment-assessment" aria-label="AI 투자 판단" aria-busy={busy}>
    <header className="investment-heading"><div><span className="investment-eyebrow"><Sparkles size={14}/>AI 투자 판단</span><h2>이 기업, 투자 검토해도 될까?</h2><p>실적·현재가·가격 지표·뉴스를 함께 살펴봐요.</p></div>
      <button className="investment-action" disabled={busy} onClick={assess}>{busy?'판단 중…':data?'다시 판단':error?'판단 다시 시도':'투자 판단 보기'}</button>
    </header>
    {busy&&<p className="investment-status" role="status">실적과 가격을 비교하고 투자 전 확인할 조건을 정리하고 있어요.</p>}
    {error&&<p className="investment-error" role="alert">{error}</p>}
    {data&&tone&&<>
      <div className={'investment-verdict '+tone.className}><span><tone.Icon size={21}/>{data.stance}</span><p>{data.summary}</p></div>
      <div className="investment-factors">
        <section><h3>기대 요인</h3>{data.positives.length?<ul>{data.positives.map((row,i)=><li key={i}>{row.text}</li>)}</ul>:<p>판단에 쓸 근거가 충분하지 않아요.</p>}</section>
        <section><h3>위험 요인</h3><ul>{data.risks.map((row,i)=><li key={i}>{row.text}</li>)}</ul></section>
        <section><h3>투자 전 확인</h3><ul>{data.conditions.map((row,i)=><li key={i}>{row}</li>)}</ul></section>
      </div>
      {!!data.missing?.length&&<p className="investment-missing">확인 부족: {data.missing.join(' · ')}</p>}
      <div className="investment-footnote"><span>{data.horizon} 검토 의견 · 개인의 투자기간과 감당할 손실 범위는 별도로 확인하세요.</span><time dateTime={data.createdAt}>{new Date(data.createdAt).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'})} 기준</time></div>
      <details className="investment-sources"><summary>판단 근거 확인<ChevronDown size={14}/></summary><ol>{data.sources.map((source,i)=><li key={source.url+i}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.date&&<small>{source.date}</small>}</li>)}</ol><p>공개된 실적과 뉴스·공시 제목·발췌 기준이며, 현금흐름·부채 전체와 개인의 재무상황을 모두 반영한 판단은 아니에요.</p></details>
    </>}
    <p className="investment-missing">AI 판단은 틀릴 수 있어요. 수익을 보장하지 않으며, 투자 결정 전 원문 자료와 손실 위험을 확인하세요.</p>
  </section>;
}
