export type FlowDay={date:string;individual:number|null;foreign:number|null;institution:number|null};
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
