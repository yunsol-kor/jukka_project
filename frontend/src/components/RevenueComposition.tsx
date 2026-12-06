import {Cpu,Smartphone,Monitor,Car,Ship,Building2,Layers,ChevronDown} from 'lucide-react';
import {compositionColors,RevenueDonut} from './InvestmentVisuals';
type Row={name:string;percent:number;amount?:number|null;amountUnit?:string};
function RevenueIcon({name}:{name:string}){const Icon=/반도체|메모리|칩/.test(name)?Cpu:/모바일|스마트폰|휴대폰|통신기기/.test(name)?Smartphone:/가전|디스플레이|TV|텔레비전/.test(name)?Monitor:/자동차|차량|모빌리티/.test(name)?Car:/조선|선박|해운/.test(name)?Ship:/건설|부동산/.test(name)?Building2:Layers;return <span className="revenue-item-icon"><Icon size={16} aria-hidden="true"/></span>;}
export function RevenueComposition({rows}:{rows:Row[]}) {
  const indexed=rows.filter(r=>r&&typeof r.name==='string'&&r.name.trim()&&Number.isFinite(r.percent)).map((r,i)=>({...r,index:i}));
  const primary=[...indexed].sort((a,b)=>Math.abs(b.percent)-Math.abs(a.percent)).slice(0,3);
  if(!indexed.length)return <p className="revenue-empty" role="status">제공된 매출 구성 자료가 없습니다</p>;
  const min=Math.min(0,...indexed.map(r=>r.percent)),max=Math.max(100,...indexed.map(r=>r.percent)),zero=-min/(max-min)*100;
  const amount=(row:Row)=>typeof row.amount==='number'&&Number.isFinite(row.amount)
    ? row.amount.toLocaleString('ko-KR',{maximumFractionDigits:2})+' '+(row.amountUnit||'원') : null;

  return <div className="compact-revenue revenue-uniform">
    <div className="revenue-composition"><RevenueDonut rows={indexed}/><ul aria-label="주요 매출 구성">
      {primary.map(row=><li key={row.index} aria-label={row.name+' 매출 비중 '+row.percent.toFixed(2)+'%'}>
        <div className="revenue-segment">
          <div className="revenue-item-heading"><RevenueIcon name={row.name}/><span>{row.name}</span><strong>{row.percent.toFixed(2)}%</strong></div>
          <span className="revenue-track" aria-hidden="true"><i className="revenue-baseline" style={{left:zero+'%'}}/><i style={{left:(row.percent<0?(row.percent-min)/(max-min)*100:zero)+'%',width:Math.abs(row.percent)/(max-min)*100+'%',background:compositionColors[row.index%compositionColors.length]}}/></span>
          {amount(row)!==null&&<small className="revenue-inline-amount">매출액 {amount(row)}</small>}
        </div>
      </li>)}
    </ul></div>
    <details className="revenue-all"><summary>{indexed.length>3?'전체 구성 '+indexed.length+'개 보기':'구성 수치 자세히 보기'}<ChevronDown size={14} aria-hidden="true"/></summary>
      <dl>{indexed.map(row=><div key={row.index}><dt>{row.name}</dt><dd>{row.percent.toFixed(2)}%{amount(row)!==null&&<small>매출액 {amount(row)}</small>}</dd></div>)}</dl>
      {min<0&&<p>원문에 포함된 음수 조정 항목을 함께 표시합니다.</p>}
    </details>
  </div>;
}
