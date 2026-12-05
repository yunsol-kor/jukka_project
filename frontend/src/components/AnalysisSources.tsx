import { ArrowUpRight, FileText } from 'lucide-react';
import { formatPrice } from '../data';
import { filingDocument, filingPeriod, filingSource, filingTitle, type Filing } from '../companyFilings';

export function AnalysisSources({ company, report }: { company: string; report?: Filing }) {
  return <div className="evidence-content">
    {report ? <>
      <div className="source-summary">
        <FileText size={21} aria-hidden="true"/>
        <div><h3>{company} · {filingPeriod(report)}</h3><p>{filingSource(report, company)} · {filingDocument(report)}</p></div>
      </div>
      {report.reportName&&<p className="source-report-name">{report.reportName}</p>}
      <dl>
        <div><dt>재무 기준</dt><dd>{report.source==='naver' ? (report.periodEnd+' 마감 · '+(report.quarter?'분기':'연간')+' 실적') : report.basis==='cumulative'?'누적 연결 실적':report.quarter?'분기 연결 실적':'연간 연결 실적'}</dd></div>
        {report.source==='dart'&&<div><dt>사업연도</dt><dd>{report.businessYear??report.year}년</dd></div>}{report.periodStart&&report.periodEnd&&<div><dt>보고기간</dt><dd>{report.periodStart} ~ {report.periodEnd}</dd></div>}
        <div><dt>매출액</dt><dd>{formatPrice(Number((Math.abs(report.revenue)<1?report.revenue*10000:report.revenue).toFixed(2)))}{Math.abs(report.revenue)<1?'억 원':'조 원'}</dd></div>
        <div><dt>영업이익</dt><dd>{formatPrice(Number((Math.abs(report.profit)<1?report.profit*10000:report.profit).toFixed(2)))}{Math.abs(report.profit)<1?'억 원':'조 원'}</dd></div>
        {report.date && <div><dt>{report.dateLabel ?? '발표일'}</dt><dd><time dateTime={report.date}>{report.date}</time></dd></div>}
      </dl>
      <a className="report-source" href={report.url} target="_blank" rel="noreferrer">
        {filingTitle(report)} 원문 <ArrowUpRight size={17} aria-hidden="true"/>
      </a>
    </> : <p className="data-empty">연결 재무제표를 조회할 수 없어요. DART에서 종목명을 검색해 보세요.</p>}
    <div className="source-secondary">
      <a href="https://opendart.fss.or.kr/" target="_blank" rel="noreferrer">OpenDART 공시 데이터 <ArrowUpRight size={13} aria-hidden="true"/></a>
      <a href="https://dart.fss.or.kr/" target="_blank" rel="noreferrer">DART 공시 검색 <ArrowUpRight size={13} aria-hidden="true"/></a>
    </div>
  </div>;
}
