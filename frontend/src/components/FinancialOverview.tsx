import { useState } from 'react';
import { ArrowRight, CircleHelp } from 'lucide-react';
import { formatPrice, type Term } from '../data';
import { filingPeriod, filingSource, type Filing } from '../companyFilings';
import { FinancialChart } from './FinancialChart';

export function FinancialOverview({ company, reports, onSources, onTerm }: {
  company: string;
  reports: Filing[];
  onSources: () => void;
  onTerm: (term: Term) => void;
}) {
  const [mode, setMode] = useState<'quarterly' | 'annual'>();
  const latest = reports.at(-1);
  const annual = reports.filter(report => !report.quarter);
  const quarterly = reports.filter(report => report.quarter);
  const canSwitch = annual.length > 0 && quarterly.length > 0;
  const selectedMode = canSwitch && mode ? mode : latest?.quarter ? 'quarterly' : 'annual';
  const history = selectedMode === 'quarterly' ? quarterly : annual;

  return <section className="overview-finance live-finance" id="financial-overview">
    <div className="financial-overview-heading">
      <div><h3>숫자로 보는 기업</h3>
        <p>{latest ? filingPeriod(latest) + ' · 연결 실적 · ' + filingSource(latest, company) : '연결 재무제표'}</p>
      </div>
      <button className="source-action" onClick={onSources}>재무 근거 살펴보기 <ArrowRight size={15}/></button>
    </div>
    <div className="metric-strip live-metrics" aria-label="핵심 실적">
      {(['매출액', '영업이익'] as const).map(term => {
        const amount = term === '매출액' ? latest?.revenue : latest?.profit;
        return <div key={term}>
          <span>{term}<button type="button" aria-label={term + ' 용어 설명'} onClick={() => onTerm(term)}><CircleHelp size={15}/></button></span>
          {amount === undefined ? <small>조회 가능한 수치 없음</small> : <strong>{formatPrice(Number(amount.toFixed(2)))} <small>조 원</small></strong>}
        </div>;
      })}
    </div>
    {history.length > 0 && <div className="finance-history">
      <div className="finance-history-heading"><h4>기간별 실적</h4>
        {canSwitch && <div className="segmented" aria-label="재무 기간">
          <button className={selectedMode==='quarterly'?'selected':''} aria-pressed={selectedMode==='quarterly'} onClick={() => setMode('quarterly')}>분기</button>
          <button className={selectedMode==='annual'?'selected':''} aria-pressed={selectedMode==='annual'} onClick={() => setMode('annual')}>연간</button>
        </div>}
      </div>
      <FinancialChart data={history.map(report => ({
        label: report.quarter ? report.year + ' Q' + report.quarter : String(report.year),
        revenue: report.revenue, profit: report.profit,
      }))}/>
    </div>}
    <div className="finance-glossary" aria-label="재무 용어">
      {(['PER', 'PBR'] as const).map(term => <button key={term} aria-label={term + ' 용어 설명'} onClick={() => onTerm(term)}><CircleHelp size={14}/>{term}</button>)}
    </div>
  </section>;
}
