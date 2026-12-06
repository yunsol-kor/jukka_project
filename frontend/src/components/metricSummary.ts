export type SummaryMetric={key:string;value:string|null;period?:string|null;estimated?:boolean};
const numeric='[+-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?';
function value(rows:readonly SummaryMetric[],key:string){return rows.find(row=>row.key===key&&!row.estimated)?.value?.trim()||null;}
function number(rows:readonly SummaryMetric[],key:string,unit:string){
  const text=value(rows,key),match=text?.match(new RegExp('^('+numeric+')\\s*(?:'+unit+')?$'));
  if(!match)return null;
  const result=Number(match[1].replaceAll(',',''));
  return Number.isFinite(result)?result:null;
}
function money(rows:readonly SummaryMetric[],key:string){
  const raw=value(rows,key);
  if(!raw||raw.length>64)return null;
  const text=raw.replace(/\s*원$/,'').trim(),parts=text.split(/\s+/);
  if(parts.length>4||!parts.every(part=>/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:조|억|만|천)?$/.test(part)))return null;
  return text+' 원';
}
const format=(value:number)=>value.toLocaleString('ko-KR',{maximumFractionDigits:2});

/** Describe only the supplied values; no size/liquidity rating without a comparison. */
export function summarizeInvestmentMetrics(rows:readonly SummaryMetric[]){
  const cap=money(rows,'marketValue'),traded=money(rows,'accumulatedTradingValue');
  const volume=number(rows,'accumulatedTradingVolume','주'),yieldRate=number(rows,'dividendYieldRatio','%');
  if(cap&&traded)return `시가총액은 ${cap}이며, 표시된 거래대금은 ${traded}이에요.`;
  if(cap&&volume!==null&&volume>=0)return `시가총액은 ${cap}이고, 표시된 거래량은 ${format(volume)}주예요.`;
  if(traded)return `표시된 거래대금은 ${traded}이며, 거래가 활발한지는 평소 수준과 비교해야 해요.`;
  if(cap)return `시가총액은 ${cap}이며, 거래 규모는 추가 확인이 필요해요.`;
  if(volume!==null&&volume>=0)return `표시된 거래량은 ${format(volume)}주이며, 거래 기준 시점과 평소 수준을 함께 확인하세요.`;
  if(yieldRate!==null&&yieldRate>=0)return `표시된 배당수익률은 ${format(yieldRate)}%이며, 앞으로 같은 배당을 보장하는 수치는 아니에요.`;
  return '확인된 지표가 부족해 기업 규모와 거래 수준을 요약하기 어려워요.';
}

/** Use reported PER/PBR only, keeping estimates and missing observations separate. */
export function summarizeValuationMetrics(rows:readonly SummaryMetric[]){
  const per=number(rows,'per','배'),pbr=number(rows,'pbr','배'),eps=number(rows,'eps','원'),bps=number(rows,'bps','원');
  if(eps!==null&&eps<=0){
    if(per!==null&&per>0)return 'EPS는 0 이하인데 PER은 양수로 표시돼, 두 지표의 기준기간을 먼저 확인해야 해요.';
    return `주당 순이익이 ${eps<0?'마이너스여서':'0원이어서'} PER로 가치를 비교하기 어려워요.`;
  }
  if(bps!==null&&bps<=0)return '주당 순자산이 0 이하라 PBR로 가치를 비교하기 어려워요.';
  if(per!==null&&per>0&&pbr!==null&&pbr>0)return `제공된 지표에서 주가는 주당 이익의 ${format(per)}배, 장부상 순자산의 ${format(pbr)}배예요.`;
  if(per!==null&&per>0)return `주가는 주당 이익의 ${format(per)}배로 표시되며, 같은 업종과 과거 수준을 함께 비교하세요.`;
  if(pbr!==null&&pbr>0)return `주가는 장부상 순자산의 ${format(pbr)}배로 표시되며, 이 숫자만으로 저평가를 단정할 수는 없어요.`;
  if(per!==null&&per<=0||pbr!==null&&pbr<=0)return 'PER·PBR에 0 이하의 값이 있어 일반적인 배수 비교에 쓰기 어려워요.';
  return '확인된 PER·PBR이 부족해 이익·순자산 대비 주가 수준을 비교하기 어려워요.';
}
