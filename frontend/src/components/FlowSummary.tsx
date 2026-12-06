import {Activity,Flag} from 'lucide-react';
import {summarizeFlow,analyzeFlow,type FlowDay,type FlowPrice} from './investmentSummary';

export function FlowSummary({days,history,prices}:{days:FlowDay[];history?:FlowDay[];prices?:FlowPrice[]}) {
  if(!days.length)return null;
  const summary=summarizeFlow(days);
  const analysis=analyzeFlow(days,{history,prices});
  const direction=summary.combined===null||summary.combined===0?'neutral':summary.combined>0?'buy':'sell';
  return <section className="flow-inline-summary" aria-label="수급 요약" data-direction={direction}>
    <div className="flow-summary-copy">
      <h4><Activity size={18} aria-hidden="true"/>수급으로 보는 투자 판단<span className="flow-analysis-label">자료 기반 해석</span></h4>
      <p>{analysis.headline}</p>
      <div className="flow-analysis-description">{analysis.interpretation}</div>
    </div>
    {summary.combined!==null&&<div className="flow-summary-total">
      <span>외국인·기관 합산</span>{' '}
      <strong>{summary.combined>0?'+':''}{summary.combined.toLocaleString('ko-KR')}<span>주</span></strong>
    </div>}
    <div className="flow-analysis-evidence" aria-label="수급 판단 근거">
      <span>{summary.context} · {analysis.from===analysis.to?analysis.to:analysis.from+' ~ '+analysis.to}</span>
      {analysis.observedDays>1&&<span>조회된 {analysis.observedDays}거래일 중 합산 매수 {analysis.buyDays}일 · 매도 {analysis.sellDays}일</span>}
      {analysis.priceChange!==null&&<span>같은 기간 종가 {analysis.priceChange>0?'+':''}{analysis.priceChange.toFixed(2)}%</span>}
      {analysis.volumeRatio!==null&&<span>거래량 대비 합산 {analysis.volumeRatio<0?'순매도':'순매수'} {Math.abs(analysis.volumeRatio)>0&&Math.abs(analysis.volumeRatio)<.01?'0.01% 미만':Math.abs(analysis.volumeRatio).toFixed(2)+'%'}</span>}
    </div>
    <div className="flow-analysis-next"><Flag size={15} aria-hidden="true"/><div><strong>판단 전 확인할 점</strong><p>{analysis.next}</p></div></div>
    <details className="flow-analysis-facts"><summary>해석 기준 · 실제 수급</summary><p>{summary.text}</p><p>선택한 거래일의 수급과 같은 날짜의 종가·거래량을 비교해요. 합산 수량이 거래량의 1% 미만이면 규모가 작다고 표시하는 참고 기준을 사용해요. 이후 흐름이 이어지는지도 함께 확인해야 해요.</p></details>
  </section>;
}
