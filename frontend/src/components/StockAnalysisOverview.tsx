import {BarChart3,ChevronDown,CircleCheck,CircleHelp,Eye,FileText,Flag,ShieldAlert,TrendingUp} from 'lucide-react';
import {recommendationLabel} from '../lib/recommendationLabels';
export type AnalysisSource={title:string;url:string;date?:string;source?:string};
export type AnalysisFinding={text:string;sources:number[]};
type PriceContext={asOf:string;lastClose:number;sessions?:number;rangeLow:number;rangeHigh:number;change20Sessions?:number;deviation20Sessions?:number};
export type StockAssessment={code:string;stance:string;summary:string;entry?:{label:string;tone?:string;headline?:string;reason:string;next:string;price?:PriceContext|null};positives:AnalysisFinding[];risks:AnalysisFinding[];conditions:string[];checklist?:{title:string;check:string;positiveSignal:string;warningSignal:string;sources:number[]}[];sources:AnalysisSource[];createdAt:string};
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
function Sources({ids,rows}:{ids:number[];rows:AnalysisSource[]}){return <span className="analysis-source-links">{[...new Set(ids)].filter(i=>Number.isInteger(i)&&i>0&&rows[i-1]&&/^https?:\/\//.test(rows[i-1].url)).map(i=><a key={i} href={rows[i-1].url} target="_blank" rel="noreferrer" aria-label={'근거 '+i+': '+rows[i-1].title}>근거 {i}</a>)}</span>;}
const percent=(value:number)=>(value>0?'+':'')+value.toFixed(1)+'%';
export function StockAnalysisOverview({data,busy}:{data?:StockAssessment;busy:boolean}){
 if(!data)return <div className="stock-analysis-intro" aria-label="종목 분석 시작"><span className="stock-intro-icon"><BarChart3 size={24} aria-hidden="true"/></span><p>{busy?'뉴스와 실적을 살펴보고 있어요.':'주가와 실적을 바탕으로 종목을 살펴보세요.'}</p></div>;
 const entry=data.entry,label=recommendationLabel(entry?.label||data.stance);
 const tone=entry?.tone||({관망:'wait',주의:'caution','판단 보류':'insufficient','검토 가능':'consider'}[data.stance]||'wait');
 const Icon=tone==='consider'?CircleCheck:tone==='caution'?ShieldAlert:tone==='insufficient'?CircleHelp:Eye;
 const price=entry?.price;
 const validRange=Boolean(price&&finite(price.rangeLow)&&finite(price.rangeHigh)&&finite(price.lastClose)&&price.rangeLow>0&&price.lastClose>0&&price.rangeHigh>price.rangeLow&&price.lastClose>=price.rangeLow&&price.lastClose<=price.rangeHigh);
 const position=validRange?(price!.lastClose-price!.rangeLow)/(price!.rangeHigh-price!.rangeLow)*100:null;
 const movement=[{label:'최근 20거래일 변화',value:price?.change20Sessions},{label:'20일 평균과 차이',value:price?.deviation20Sessions}];
 const hasMovement=movement.some(row=>finite(row.value));
 const scale=Math.max(10,Math.ceil(Math.max(...movement.map(row=>finite(row.value)?Math.abs(row.value):0))/10)*10);
 const next=entry?.next||data.conditions[0];
 const positives=data.positives.filter(row=>typeof row?.text==='string'&&row.text.trim()),risks=data.risks.filter(row=>typeof row?.text==='string'&&row.text.trim());
 return <div className="stock-analysis-overview" aria-label="종목 분석 한눈에 보기">
  <section className={'stock-verdict '+tone} aria-label="한 줄 결론"><div className="stock-verdict-mark"><Icon size={22} aria-hidden="true"/><strong>{label}</strong></div><div><span className="stock-eyebrow">한 줄 결론 · AI 해석</span><p>{data.summary}</p>{busy&&<small role="status">마지막 결과를 보며 새 자료를 확인 중이에요.</small>}</div></section>
  <div className="stock-visuals">
   <section className="stock-price-position" aria-label="분석 기준 가격 위치"><h3><BarChart3 size={16} aria-hidden="true"/>가격 위치 <small>{price?.sessions?'최근 '+price.sessions+'거래일':''}</small></h3>{position!==null?<><div className="stock-range-chart" role="img" aria-label={'분석 기준 종가는 최근 '+(price?.sessions||30)+'거래일 가격 범위의 하단에서 '+position.toFixed(1)+'% 위치'}><div className="stock-range-track"/><div className="stock-range-marker" style={{left:position+'%'}}><span style={{transform:position<20?'translateX(0)':position>80?'translateX(-100%)':'translateX(-50%)'}}>분석 기준</span><i/></div></div><div className="stock-range-ends"><span>기간 최저 <b>{price!.rangeLow.toLocaleString('ko-KR')}원</b></span><span>기간 최고 <b>{price!.rangeHigh.toLocaleString('ko-KR')}원</b></span></div><small className="stock-visual-meta">{price!.asOf} 종가 기준</small></>:<p className="stock-visual-empty">가격 범위 자료 미확인</p>}</section>
   <section className="stock-movement" aria-label="최근 가격 변화"><h3><TrendingUp size={16} aria-hidden="true"/>최근 흐름</h3>{hasMovement?<><div className="stock-change-chart" role="img" aria-label={movement.map(row=>row.label+' '+(finite(row.value)?percent(row.value):'미확인')).join(', ')}>{movement.map(row=><div className="stock-change-row" key={row.label}><span>{row.label}</span><div className="stock-change-track"><i className="stock-change-zero"/>{finite(row.value)&&<i className={row.value>=0?'stock-change-bar rise':'stock-change-bar fall'} style={{left:(row.value<0?50-Math.abs(row.value)/scale*50:50)+'%',width:Math.abs(row.value)/scale*50+'%'}}/>}</div><strong className={!finite(row.value)||row.value===0?'price-flat':row.value>0?'price-up':'price-down'}>{finite(row.value)?percent(row.value):'—'}</strong></div>)}</div><div className="stock-change-axis"><span>-{scale}%</span><span>0</span><span>+{scale}%</span></div></>:<p className="stock-visual-empty">변화율 자료 미확인</p>}</section>
  </div>
  <div className="stock-key-cards">
   <section className="stock-key-card positive" aria-label="긍정 요인"><h3><CircleCheck size={17} aria-hidden="true"/>좋은 점</h3><p className="stock-key-text">{positives[0]?.text||'확인된 긍정 근거가 없어요.'}</p>{positives[0]&&<Sources ids={positives[0].sources||[]} rows={data.sources}/>}</section>
   <section className="stock-key-card caution" aria-label="주의 요인"><h3><ShieldAlert size={17} aria-hidden="true"/>주의할 점</h3><p className="stock-key-text">{risks[0]?.text||'확인된 주의 요인이 없어요.'}</p>{risks[0]&&<Sources ids={risks[0].sources||[]} rows={data.sources}/>}</section>
   <section className="stock-key-card next" aria-label="다음 확인"><h3><Flag size={17} aria-hidden="true"/>다음 확인</h3><p className="stock-key-text">{next||'추가 확인 항목이 없어요.'}</p></section>
  </div>
  <details className="stock-analysis-details"><summary><FileText size={15} aria-hidden="true"/>근거·상세 보기<ChevronDown size={15} aria-hidden="true"/></summary>{entry?.reason&&entry.reason!==data.summary&&<p>{entry.reason}</p>}<div className="stock-detail-findings"><section><h4>긍정 근거</h4>{positives.length?<ul>{positives.map((row,i)=><li key={i}>{row.text}<Sources ids={row.sources||[]} rows={data.sources}/></li>)}</ul>:<p>확인된 긍정 근거가 없어요.</p>}</section><section><h4>주의 근거</h4>{risks.length?<ul>{risks.map((row,i)=><li key={i}>{row.text}<Sources ids={row.sources||[]} rows={data.sources}/></li>)}</ul>:<p>확인된 주의 요인이 없어요.</p>}</section></div>{!!data.checklist?.length&&<ul>{data.checklist.map((row,i)=><li key={i}><strong>{row.title}</strong><p>{row.check}</p><small>긍정 신호: {row.positiveSignal}</small><small>재검토 신호: {row.warningSignal}</small><Sources ids={row.sources||[]} rows={data.sources}/></li>)}</ul>}{!!data.conditions.length&&<ul>{data.conditions.map((text,i)=><li key={i}>{text}</li>)}</ul>}</details>
 </div>;
}
