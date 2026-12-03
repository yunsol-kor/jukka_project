const dayMs=86400000;

// These thresholds are screening rules, not probabilities or a fitted forecasting model.
export const entryRules={change20Sessions:20,deviation20Sessions:15};

export function pricePosition(price) {
  if(!price||!Number.isFinite(price.rangePosition))return {label:'가격 위치 미확인',tone:'insufficient',description:'가격 범위 차이가 없거나 시세 자료가 부족해요.'};
  const range=`최근 ${price.sessions}거래일`;
  if(price.rangePosition<=20){
    const falling=price.change20Sessions<0&&price.deviation20Sessions<0;
    return {label:'저점권',tone:'low',description:`${range} 가격 범위의 하위 20% 구간이에요. `+(falling?'하락 흐름이 이어지고 있어 반등 여부는 확인이 필요해요.':'이 기간의 낮은 가격 구간이지만, 향후 반등을 뜻하지는 않아요.')};
  }
  if(price.rangePosition>=80)return {label:'고점권',tone:'high',description:`${range} 가격 범위의 상위 20% 구간이에요. 추가 상승과 조정 가능성을 함께 살펴봐야 해요.`};
  return {label:'중간 구간',tone:'middle',description:`${range} 가격 범위의 중간 20~80% 구간이에요. 가격 위치만으로 진입 방향을 정하기 어려워요.`};
}

export function entryPriceContext(bars,now=Date.now()) {
  if(!Array.isArray(bars))return null;
  const unique=new Map();
  for(const bar of bars){
    const stamp=Date.parse(bar?.date);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(bar?.date)||!Number.isFinite(stamp)||stamp>now
      ||![bar.close,bar.high,bar.low].every(value=>Number.isFinite(value)&&value>0)
      ||bar.high<bar.close||bar.low>bar.close||bar.low>bar.high)continue;
    unique.set(bar.date,bar);
  }
  const rows=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-30);
  const last=rows.at(-1);
  if(rows.length<21||now-Date.parse(last.date)>7*dayMs)return null;
  const average20=rows.slice(-20).reduce((sum,row)=>sum+row.close,0)/20;
  const rangeHigh=Math.max(...rows.map(row=>row.high)),rangeLow=Math.min(...rows.map(row=>row.low));
  const round=value=>Number(value.toFixed(2));
  const result={asOf:last.date,lastClose:last.close,sessions:rows.length,change20Sessions:round((last.close/rows.at(-21).close-1)*100),
    deviation20Sessions:round((last.close/average20-1)*100),average20:round(average20),rangeHigh,rangeLow,
    rangePosition:rangeHigh>rangeLow?round((last.close-rangeLow)/(rangeHigh-rangeLow)*100):null};
  return {...result,position:pricePosition(result)};
}

export function entryAssessment(stance,price,missing=[]) {
  const base={price,rules:entryRules};
  if(stance==='판단 보류'||!price)return {...base,label:'판단 보류',tone:'insufficient',headline:'지금 진입할 만한지 판단할 자료가 부족해요.',
    reason:!price?'최근 20거래일 변화를 계산할 시세를 확보하지 못했어요.':missing.length?missing.join('·')+'을 추가로 확인해야 해요.':'기업의 진입 검토 근거가 충분하지 않아요. 아래 가격 위치는 시세 기준으로 별도 확인할 수 있어요.',
    next:'가격 흐름과 최근 실제 실적을 확보한 뒤 다시 확인하세요.'};
  if(stance==='주의')return {...base,label:'진입 주의',tone:'caution',headline:'현재는 진입 전에 위험 요인을 먼저 확인하세요.',
    reason:'기업 검토에서 주의할 근거가 확인됐어요. 최근 가격 하락만으로 매수 기회라고 보지 않아요.',next:'아래 위험 요인이 해소되는지 공시와 실적으로 확인하세요.'};
  if(price.change20Sessions>=entryRules.change20Sessions||price.deviation20Sessions>=entryRules.deviation20Sessions)return {...base,label:'추격 주의',tone:'caution',
    headline:'최근 많이 오른 구간이에요. 진입을 서두르지 마세요.',
    reason:`최근 20거래일 ${price.change20Sessions>=0?'+':''}${price.change20Sessions}% 움직였고, 20일 평균과의 차이는 ${price.deviation20Sessions>=0?'+':''}${price.deviation20Sessions}%예요.`,
    next:'가격 급등을 뒷받침하는 실적·공시가 있는지 확인하고, 조정 시 감당할 손실 범위를 점검하세요.'};
  if(stance==='검토 가능')return {...base,label:'조건부 진입 검토',tone:'consider',headline:'추가 확인을 전제로 진입을 검토할 수 있어요.',
    reason:'기업의 검토 조건을 충족했고, 설정한 단기 급등 주의 기준에는 해당하지 않아요. 저점이나 향후 상승이 확인됐다는 뜻은 아니에요.',
    next:'아래 투자 전 확인 조건과 본인의 손실 감내 범위를 확인하세요.'};
  return {...base,label:'관망',tone:'wait',headline:'지금은 진입을 서두르기보다 더 확인하세요.',
    reason:'현재 자료만으로 진입에 유리한 조건이 충분하다고 보기 어려워요. 가격이 낮아 보이는 것만으로 저점이라고 판단하지 않아요.',
    next:'다음 실적·공시에서 기대 요인과 위험이 어떻게 달라지는지 확인하세요.'};
}
