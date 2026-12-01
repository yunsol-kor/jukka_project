import { useId } from 'react';
import type { Financial } from '../data';
export function FinancialChart({ data: raw }: { data: Omit<Financial,'net'>[] }) {
  const small = Math.max(...raw.flatMap(d=>[Math.abs(d.revenue),Math.abs(d.profit)])) < 1;
  const unit = small ? '억 원' : '조 원';
  const data = raw.map(d=>({...d,revenue:Number((d.revenue*(small?10000:1)).toFixed(4)),profit:Number((d.profit*(small?10000:1)).toFixed(4))}));
  const id = useId();
  const max = Math.max(...data.flatMap(d => [d.revenue, d.profit]), 1) * 1.15;
  const min = Math.min(...data.map(d => d.profit), 0);
  const y = (value: number) => 185 - (value - min) / (max - min) * 155;
  const zero = y(0), gap = 450 / data.length;
  return <><div className="chart-legend"><span><i className="dot revenue" />매출액</span><span><i className="dot profit" />영업이익</span><span className="chart-unit">단위: {unit}</span></div><svg className="financial-chart" viewBox="0 0 540 230" role="img" aria-labelledby={id}><title id={id}>기간별 매출액과 영업이익 비교. 상세 수치는 아래 표에서 확인할 수 있습니다.</title>{[0, 1, 2, 3].map(n => { const v = max * n / 3; return <g key={n}><line x1="42" x2="530" y1={y(v)} y2={y(v)} stroke="#edf0eb" strokeDasharray="4 5" /><text x="32" y={y(v) + 4} textAnchor="end" className="axis-label">{v.toFixed(0)}</text></g>; })}{min < 0 && <line x1="42" x2="530" y1={zero} y2={zero} stroke="#a7b6ac" />}{data.map((d, i) => { const x = 55 + (i + .5) * gap - 29; return <g key={d.label}><rect x={x} y={y(d.revenue)} width="30" height={Math.max(1, zero - y(d.revenue))} rx="5" fill={i === data.length - 1 ? '#27694e' : '#93b6a1'}><title>{d.label} 매출액 {d.revenue}{unit}</title></rect><rect x={x + 36} y={Math.min(y(d.profit), zero)} width="22" height={Math.max(1, Math.abs(zero - y(d.profit)))} rx="4" fill="#d1e7aa"><title>{d.label} 영업이익 {d.profit}{unit}</title></rect><text x={x + 28} y="216" textAnchor="middle" className="axis-label">{d.label}</text></g>; })}</svg><details className="data-disclosure"><summary>수치로 자세히 보기</summary><div className="table-scroll"><table aria-label="재무 실적 데이터"><thead><tr><th>기간</th><th>매출액</th><th>영업이익</th></tr></thead><tbody>{data.map(d => <tr key={d.label}><th>{d.label}</th><td>{d.revenue}</td><td>{d.profit}</td></tr>)}</tbody></table></div></details></>;
}
