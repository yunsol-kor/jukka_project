import { useState } from 'react';
import { ArrowRight, CircleHelp, BarChart3, Wallet, ChartColumn } from 'lucide-react';
import { formatPrice, type Term } from '../data';
import { filingPeriod, filingSource, type Filing } from '../companyFilings';
import { FinancialChart } from './FinancialChart';

export function FinancialOverview({ company, reports, loading, error, onRetry, onSources, onTerm }: {
  company: string;
  reports: Filing[];
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onSources: (report:Filing) => void;
  onTerm: (term: Term) => void;
}) {
  const [mode, setMode] = useState<'quarterly' | 'annual'>();
  const newest = reports.at(-1);
  const annual = reports.filter(report => !report.quarter);
  const quarterly = reports.filter(report => report.quarter);
  const canSwitch = annual.length > 0 && quarterly.length > 0;
  const selectedMode = canSwitch && mode ? mode : newest?.quarter ? 'quarterly' : 'annual';
  const history = selectedMode === 'quarterly' ? quarterly : annual;
  const latest = history.at(-1);

  return <section className="overview-finance live-finance" id="financial-overview">
    <div className="financial-overview-heading">
      <div><h3><BarChart3 size={17} aria-hidden="true"/>재무 실적</h3>
        <p>{latest ? (latest.periodEnd ? latest.periodEnd+' 마감' : filingPeriod(latest)) + (latest.source==='naver'?' · 실적 · ':' · 연결 실적 · ') + filingSource(latest, company) : '재무 실적'}</p>
      </div>
      {latest && <button className="source-action" onClick={()=>onSources(latest)}>재무 자료 출처 <ArrowRight size={15}/></button>}
    </div>
    {loading && <p role="status">재무 자료 조회 중…</p>}
    {error && <p role="alert">{error} {reports.length>0&&'아래는 확보된 마지막 자료예요.'} <button onClick={onRetry}>재무 다시 조회</button></p>}
    {!loading&&!error&&!reports.length&&<p role="status">제공처에 등록된 매출·영업이익 자료가 없어요. <button onClick={onRetry}>재무 다시 조회</button></p>}
    <div className="metric-strip live-metrics" aria-label="핵심 실적">
      {(['매출액', '영업이익'] as const).map(term => {
        const amount = term === '매출액' ? latest?.revenue : latest?.profit;
        return <div key={term}>
          <span><span className="financial-metric-icon">{term==='매출액'?<Wallet size={15} aria-hidden="true"/>:<ChartColumn size={15} aria-hidden="true"/>}</span>{term}<button type="button" aria-label={term + ' 용어 설명'} onClick={() => onTerm(term)}><CircleHelp size={15}/></button></span>
          {amount === undefined ? <small>{loading?'조회 중…':'자료 없음'}</small> : <strong>{formatPrice(Number((Math.abs(amount)<1?amount*10000:amount).toFixed(2)))} <small>{Math.abs(amount)<1?'억 원':'조 원'}</small></strong>}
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
      {(['PER', 'PBR','ROE','영업이익률'] as const).map(term => <button key={term} aria-label={term + ' 용어 설명'} onClick={() => onTerm(term)}><CircleHelp size={14}/>{term}</button>)}
    </div>
  </section>;
}
