import {UserRound,Globe2,Landmark} from 'lucide-react';
export const compositionColors=['#488a72','#6c9fd3','#c6a263','#8b83b4','#79afb0','#aa8b87'];
export function FlowComparison({rows}:{rows:{key:string;label:string;value:number|null}[]}){
 const valid=rows.filter(r=>typeof r.value==='number'&&Number.isFinite(r.value));
 const max=Math.max(1,...valid.map(r=>Math.abs(r.value!)));
 const icons=[UserRound,Globe2,Landmark];
 return <div className="flow-comparison"><div className="flow-chart-labels" aria-hidden="true"><span>순매도</span><span>0</span><span>순매수</span></div><dl className="flow-chart-rows">{rows.map((row,i)=>{const n=typeof row.value==='number'&&Number.isFinite(row.value)?row.value:null,Icon=icons[i%icons.length];return <div key={row.key}><dt><span className="flow-actor-icon"><Icon size={18} aria-hidden="true"/></span>{row.label}</dt><dd className="flow-bar-track" role="img" aria-label={row.label+' '+(n===null?'자료 미확인':n===0?'순매수 0주':Math.abs(n).toLocaleString('ko-KR')+'주 '+(n>0?'순매수':'순매도'))}><i className="flow-zero"/>{n!==null&&n!==0&&<i className={n>0?'flow-bar buy':'flow-bar sell'} style={{left:(n<0?50-Math.abs(n)/max*48:50)+'%',width:Math.abs(n)/max*48+'%'}}/>}{n===null&&<span>미확인</span>}</dd><dd className={n===null||n===0?'price-flat':n>0?'price-up':'price-down'}>{n===null?'—':(n>0?'+':'')+n.toLocaleString('ko-KR')}<small>{n===null?'자료 없음':n===0?'주 · 순매수 0':'주 '+(n>0?'순매수':'순매도')}</small></dd></div>;})}</dl><p className="flow-chart-note">동일한 눈금으로 비교 · 단위: 주</p></div>;
}
export function RevenueDonut({rows}:{rows:{name:string;percent:number}[]}){
 const total=rows.reduce((n,r)=>n+r.percent,0);
 if(rows.length<2||rows.some(r=>!Number.isFinite(r.percent)||r.percent<0||r.percent>100)||total<99.9||total>100)return null;
 let offset=0;
 return <figure className="revenue-donut"><svg viewBox="0 0 180 180" role="img" aria-label={'매출 비중: '+rows.map(r=>r.name+' '+r.percent.toFixed(2)+'%').join(', ')}><circle cx="90" cy="90" r="65" fill="none" stroke="#f0f3f1" strokeWidth="22"/>{rows.map((r,i)=>{const start=offset;offset+=r.percent;return <circle key={i} cx="90" cy="90" r="65" pathLength="100" fill="none" stroke={compositionColors[i%compositionColors.length]} strokeWidth="22" strokeDasharray={r.percent+' '+(100-r.percent)} strokeDashoffset={-start} transform="rotate(-90 90 90)"><title>{r.name+' '+r.percent.toFixed(2)+'%'}</title></circle>;})}</svg><figcaption><strong>매출 비중</strong><span>사업별 구성</span></figcaption></figure>;
}
export function ChangeMagnitude({value,scale=30}:{value:number;scale?:number}){if(!Number.isFinite(value))return null;return <span className="change-magnitude" aria-hidden="true"><i className={value>=0?'gain':'loss'} style={{width:Math.min(100,Math.abs(value)/Math.max(1,scale)*100)+'%'}}/></span>;}
