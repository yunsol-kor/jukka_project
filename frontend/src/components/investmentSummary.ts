export type FlowDay={date:string;individual:number|null;foreign:number|null;institution:number|null};
export type FlowPrice={date:string;close:number;volume?:number};
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function summarizeFlow(days:FlowDay[]){
 const total=(key:'foreign'|'institution')=>days.length&&days.every(d=>finite(d[key]))?days.reduce((n,d)=>n+d[key]!,0):null;
 const foreign=total('foreign'),institution=total('institution');
 const context=days.length>1?'최근 '+days.length+'거래일':'최근 거래일';
 if(!days.length)return {tone:'neutral',title:'수급 자료 미확인',text:'투자주체별 거래 자료가 없어 수급 방향을 판단할 수 없습니다.',foreign,institution,combined:null,context};
 if(foreign===null||institution===null){const key=foreign===null?'기관':'외국인',value=foreign===null?institution:foreign;return {tone:'neutral',title:'일부 수급 자료 미확인',text:value===null?'외국인·기관 자료가 부족해 합산 수급을 판단할 수 없습니다.':key+'의 '+(value>0?'순매수':value<0?'순매도':'매수·매도 균형')+'는 확인되나, 상대 투자주체의 자료가 없어 합산 판단은 보류합니다.',foreign,institution,combined:null,context};}
 const combined=foreign+institution;
 let text='';
 if(foreign<0&&institution>0)text=combined<0?'기관은 순매수했지만 외국인의 순매도 규모가 더 큽니다.':combined>0?'외국인은 순매도했지만 기관의 순매수 규모가 더 큽니다.':'기관 순매수와 외국인 순매도가 상쇄돼 두 투자주체의 합산 순매수는 0주입니다.';
 else if(foreign>0&&institution<0)text=combined>0?'기관은 순매도했지만 외국인의 순매수 규모가 더 큽니다.':combined<0?'외국인은 순매수했지만 기관의 순매도 규모가 더 큽니다.':'외국인 순매수와 기관 순매도가 상쇄돼 두 투자주체의 합산 순매수는 0주입니다.';
 else if(foreign>0&&institution>0)text='외국인과 기관이 함께 순매수했습니다.';
 else if(foreign<0&&institution<0)text='외국인과 기관이 함께 순매도했습니다.';
 else if(combined===0)text='외국인과 기관 모두 순매수 0주로, 매수·매도 수량이 균형을 이룹니다.';
 else text=(foreign===0?'기관':'외국인')+'은 '+(combined>0?'순매수':'순매도')+', '+(foreign===0?'외국인':'기관')+'은 순매수 0주로 확인됩니다.';
 return {tone:combined>0?'buy':combined<0?'sell':'neutral',title:combined>0?'외국인·기관 매수 우위':combined<0?'외국인·기관 매도 우위':'외국인·기관 수급 균형',text,foreign,institution,combined,context};
}

type FlowContext={history?:FlowDay[];prices?:FlowPrice[]};
type FlowJudgment={headline:string;interpretation:string;next:string;priceChange:number|null;volumeRatio:number|null;buyDays:number;sellDays:number;observedDays:number;from:string;to:string};

/** A transparent reading of supplied observations, not an AI prediction or a trade signal. */
export function analyzeFlow(days:FlowDay[],{history=days,prices=[]}:FlowContext={}):FlowJudgment {
  const summary=summarizeFlow(days);
  const selected=[...days].sort((a,b)=>a.date.localeCompare(b.date));
  const from=selected[0]?.date||'',to=selected.at(-1)?.date||'';
  const selectedDates=new Set(selected.map(day=>day.date));
  const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
  const validSelection=selected.length>0&&selectedDates.size===selected.length&&selected.every(day=>validDate(day.date));
  const recent=[...new Map(history.filter(day=>validDate(day.date)&&day.date<=to).map(day=>[day.date,day])).values()]
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const complete=recent.filter(day=>finite(day.foreign)&&finite(day.institution));
  const buyDays=complete.filter(day=>day.foreign!+day.institution!>0).length;
  const sellDays=complete.filter(day=>day.foreign!+day.institution!<0).length;
  const result:FlowJudgment={headline:'수급 자료를 더 확인한 뒤 판단하세요.',interpretation:'',next:'외국인·기관 자료가 모두 확인된 뒤 주가 흐름과 함께 살펴보세요.',priceChange:null,volumeRatio:null,buyDays,sellDays,observedDays:complete.length,from,to};
  if(!validSelection||summary.combined===null) {
    result.interpretation=validSelection?summary.text:'같은 거래일이 중복되거나 기준일이 불분명해 수급 판단을 보류해요.';
    return result;
  }

  const bars=[...prices].filter(bar=>validDate(bar.date)&&finite(bar.close)&&bar.close>0).sort((a,b)=>a.date.localeCompare(b.date));
  const byDate=new Map(bars.map(bar=>[bar.date,bar]));
  const aligned=selected.map(day=>byDate.get(day.date));
  const allAligned=aligned.every((bar):bar is FlowPrice=>Boolean(bar));
  const base=bars.filter(bar=>bar.date<from).at(-1);
  // Require matching observations for every selected day. Never substitute a live quote
  // or the nearest available date for a missing historical close or volume.
  if(allAligned&&base) {
    const last=aligned.at(-1)!;
    const baseDistance=(Date.parse(from)-Date.parse(base.date))/86400000;
    if(baseDistance<=7)result.priceChange=Number(((last.close/base.close-1)*100).toFixed(2));
  }
  if(allAligned&&aligned.every(bar=>finite(bar.volume)&&bar.volume>0)) {
    const volume=aligned.reduce((sum,bar)=>sum+bar.volume!,0);
    const ratio=summary.combined/volume*100;
    if(Math.abs(ratio)<=100)result.volumeRatio=ratio;
  }

  const net=summary.combined,change=result.priceChange;
  if(net===0) {
    result.headline='수급만으로는 매수·매도 방향을 정하기 어려워요.';
    result.interpretation='외국인·기관의 합산 수급이 균형이어서 한쪽 방향의 근거로 삼기에는 부족해요.';
    result.next='두 투자주체가 같은 방향으로 움직이는지, 주가와 거래량에도 변화가 생기는지 확인하세요.';
  } else if(net<0) {
    result.headline='매수 판단을 서두르기보다 수급 개선을 확인하세요.';
    result.interpretation='외국인·기관 합산으로는 매도 우위예요. 한쪽의 매수만으로 전체 수급이 좋아졌다고 해석하기는 어려워요.';
    result.next='외국인 매도가 줄거나 합산 수급이 매수로 바뀌는지, 같은 기간 주가도 안정되는지 확인하세요.';
    if(summary.foreign!<=0&&summary.institution!<=0)result.interpretation='외국인·기관 모두 매수 쪽의 뚜렷한 지지 근거가 확인되지 않아, 수급 측면에서는 신중한 검토가 필요해요.';
    if(change!==null&&change<0) {
      result.headline='매도 우위와 주가 하락이 겹쳐 신중한 확인이 필요해요.';
      result.interpretation='같은 기간 합산 순매도와 종가 하락이 함께 나타났어요. 새로운 매수 근거로 보기에는 수급과 가격 흐름의 개선 확인이 먼저예요.';
    } else if(change!==null&&change>0) {
      result.headline='주가는 올랐지만 수급이 엇갈려 더 지켜볼 필요가 있어요.';
      result.interpretation='합산 순매도에도 같은 기간 종가는 올랐어요. 두 투자주체의 매도만으로 전체 매수세가 약하거나 주가가 하락할 것이라고 단정할 수 없어요.';
    }
  } else {
    result.headline='수급은 매수 쪽이에요. 주가 흐름도 함께 확인하세요.';
    result.interpretation='외국인·기관 합산 매수는 살펴볼 근거예요. 다만 하루 또는 짧은 기간의 매수만으로 상승 추세가 이어진다고 판단하기는 어려워요.';
    result.next='다음 거래일에도 합산 매수가 이어지는지, 주가 상승에 거래량이 함께 늘어나는지 확인하세요.';
    if(change!==null&&change<0) {
      result.headline='매수세는 있지만 주가 회복까지 확인해야 해요.';
      result.interpretation='합산 매수에도 같은 기간 종가는 하락했어요. 매수 수량을 늘렸다는 사실과 실제 가격 회복은 구분해서 볼 필요가 있어요.';
      result.next='하락이 멈추고 주가가 회복되는지, 외국인·기관의 합산 매수도 이어지는지 확인하세요.';
    } else if(change!==null&&change>0) {
      result.headline='매수 우위와 주가 상승이 함께 나타났어요.';
      result.interpretation='같은 기간 수급과 종가가 같은 방향으로 움직여 살펴볼 근거가 있어요. 이후에도 매수와 가격 흐름이 이어지는지 확인해야 해요.';
    }
  }
  // A small net figure relative to matched volume is not evidence of a strong flow.
  if(net!==0&&result.volumeRatio!==null&&Math.abs(result.volumeRatio)<1) {
    result.headline='수급 방향만으로 판단하기엔 거래량 대비 규모도 봐야 해요.';
    result.interpretation='외국인·기관 합산 '+(net>0?'순매수':'순매도')+' 수량은 같은 기간 거래량의 1% 미만이에요. 방향만으로 강한 매수세나 매도 압력을 단정하기보다, 이후의 수급과 주가 흐름을 더 확인하세요.';
    if(change!==null&&change!==0) {
      const size=Math.abs(result.volumeRatio)<.01?'0.01% 미만':Math.abs(result.volumeRatio).toFixed(2)+'%';
      result.headline='주가는 '+(change>0?'올랐지만':'내렸지만')+', 합산 '+(net>0?'순매수':'순매도')+' 비중은 작아요.';
      result.interpretation='외국인·기관 합산 수량은 같은 기간 거래량의 '+size+'이에요. 주가 변화를 이 '+(net>0?'순매수':'순매도')+'만으로 설명하기에는 근거가 부족해요.';
      result.next='합산 '+(net>0?'매수':'매도')+' 비중이 커지는지와 '+(change>0?'상승이 이어지는지':'하락이 멈추는지')+'를 거래량과 함께 확인하세요.';
    }
  }
  return result;
}
