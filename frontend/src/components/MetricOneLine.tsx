import {summarizeInvestmentMetrics,summarizeValuationMetrics,type SummaryMetric} from './metricSummary';
export function MetricOneLine({rows,valuation=false}:{rows:readonly SummaryMetric[];valuation?:boolean}){
  return <p className={'metric-one-line'+(valuation?' metric-one-line-valuation':'')}><span className="metric-one-line-label">한 줄 요약</span><span>{valuation?summarizeValuationMetrics(rows):summarizeInvestmentMetrics(rows)}</span></p>;
}
