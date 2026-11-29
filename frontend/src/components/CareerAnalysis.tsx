import { useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Download, FileText, Lightbulb, ShieldCheck } from 'lucide-react';
import type { Stock } from '../data';
import { Modal } from './Modal';

const roles = {
  '백엔드 개발': {
    focus: '서비스 확장과 시스템 안정성',
    preparation: '공식 채용공고의 기술 스택을 확인하고, 장애 대응·성능 개선 경험을 정리해 보세요.',
    question: '서비스가 성장할 때 안정성과 개발 속도 사이의 균형을 어떻게 잡고 있나요?',
  },
  '사업기획': {
    focus: '사업별 수익성과 신규 투자',
    preparation: '사업별 매출과 투자 계획을 비교하고, 가설을 지표로 검증한 경험을 정리해 보세요.',
    question: '신규 사업의 성과를 판단하는 핵심 지표와 검증 기간은 어떻게 정하나요?',
  },
  '마케팅': {
    focus: '고객 구성과 시장 확대',
    preparation: '주요 고객과 판매 채널을 확인하고, 고객 분석·캠페인 성과 측정 경험을 정리해 보세요.',
    question: '새로운 고객층에 접근할 때 어떤 지표로 마케팅 효과를 확인하나요?',
  },
};

const sources = [
  { name: 'DART 사업보고서', detail: '사업 구조 · 재무 · 직원 현황', url: 'https://dart.fss.or.kr/' },
  { name: 'KRX KIND IR 자료', detail: '기업설명회 · 투자 계획 · 기업 전략', url: 'https://kind.krx.co.kr/' },
  { name: 'KB경영연구소 리포트', detail: '산업 동향 · 경제·금융 이슈', url: 'https://www.kbfg.com/kbresearch/' },
];

export function CareerAnalysis({ stock }: { stock: Stock }) {
  const [role, setRole] = useState<keyof typeof roles>('백엔드 개발');
  const [reportOpen, setReportOpen] = useState(false);
  const info = roles[role];
  const latest = stock.annual.at(-1)!;
  const previous = stock.annual.at(-2)!;
  const growth = ((latest.revenue - previous.revenue) / previous.revenue * 100).toFixed(1);
  const margin = (latest.profit / latest.revenue * 100).toFixed(1);
  const sector = stock.sector.split(' · ')[0];
  const sourceLinks = <div className="career-sources">{sources.map(source => <a key={source.name} href={source.url} target="_blank" rel="noreferrer"><span><b>{source.name}</b><small>{source.detail}</small></span><ArrowUpRight size={16} /></a>)}</div>;

  return <section className="career-analysis" aria-label="취업 기업분석">
    <div className="career-toolbar"><div><span className="career-eyebrow"><BriefcaseBusiness size={14} /> CAREER RESEARCH</span><h3>기업을 읽고, 내 직무와 연결해요.</h3><p>재무에서 전략, 산업 흐름까지 면접 준비의 실마리를 찾아보세요.</p></div><button className="primary-button" onClick={() => setReportOpen(true)}><Download size={15} />취업 분석 PDF</button></div>
    <div className="career-role"><label htmlFor="career-role">지원 직무</label><select id="career-role" value={role} onChange={event => setRole(event.target.value as keyof typeof roles)}>{Object.keys(roles).map(value => <option key={value}>{value}</option>)}</select><span>직무에 따라 준비 포인트가 달라져요</span></div>
    <div className="career-notice"><ShieldCheck size={15} /><p>화면 검토용 예시입니다. 재무는 기존 데모 수치이며, IR·산업 리포트·채용공고의 실제 내용은 아직 연결하지 않았어요.</p></div>
    <div className="career-grid"><div className="career-main">
      <section className="panel career-card"><div className="section-heading"><h3><span className="career-number">01</span> 숫자로 읽는 기업의 변화</h3><span className="tiny-tag">2024 · 연결 · 예시</span></div><div className="career-metrics"><div><span>매출액</span><strong>{latest.revenue}<small>조 원</small></strong></div><div><span>전년 대비 매출</span><strong>{Number(growth) >= 0 ? '+' : ''}{growth}<small>%</small></strong></div><div><span>영업이익률</span><strong>{margin}<small>%</small></strong></div></div><div className="career-takeaway"><Lightbulb size={17} /><p>매출과 이익의 변화가 어떤 사업에서 발생했는지 찾아보세요. 회사 전체의 실적과 지원 조직의 상황은 다를 수 있어요.</p></div></section>
      <section className="panel career-card"><div className="section-heading"><h3><span className="career-number">02</span> IR로 읽는 기업의 다음 전략</h3><span className="tiny-tag">조사 가이드</span></div><p className="career-description">{stock.name}의 발표 자료에서 사업 방향과 실행 계획을 찾아보세요.</p><ul className="career-checklist"><li>주력 제품·서비스와 주요 고객은 누구인가요?</li><li>신규 사업·투자 계획의 목표와 시점은 무엇인가요?</li><li>계획의 실행 여부를 어떤 숫자로 확인할 수 있나요?</li></ul><div className="career-takeaway"><BriefcaseBusiness size={17} /><p><b>내 직무와 연결하기 · {info.focus}</b>{info.preparation}</p></div><a className="text-link" href="https://kind.krx.co.kr/" target="_blank" rel="noreferrer">KIND에서 IR 자료 찾기 <ArrowUpRight size={14} /></a></section>
      <section className="panel career-card"><div className="section-heading"><h3><span className="career-number">03</span> 산업 흐름에서 찾는 면접 포인트</h3><span className="tiny-tag">조사 가이드</span></div><p className="career-description">{sector} 산업을 중심으로 아래 주제를 조사해 보세요.</p><div className="career-topics"><span>시장 수요와 경쟁 구도</span><span>기술·정책 변화</span><span>비용 구조와 투자 부담</span></div><p className="career-description">리포트의 발행일과 대상 시장을 확인하고, 산업 전체의 전망과 개별 기업의 성과를 구분해 읽어보세요.</p><a className="text-link" href="https://www.kbfg.com/kbresearch/" target="_blank" rel="noreferrer">KB경영연구소에서 리포트 찾기 <ArrowUpRight size={14} /></a></section>
      <section className="panel career-card"><div className="section-heading"><h3><span className="career-number">04</span> 채용공고와 연결하는 준비 질문</h3><span className="tiny-tag">{role}</span></div><p className="career-question">“{info.question}”</p><p className="career-description">면접 준비용 질문 예시예요. 실제 공고의 담당 업무·필수 역량·우대사항을 확인한 뒤 내 경험과 연결해 보세요.</p><div className="career-status"><span>공시 수치 · 데모</span><span>직무 해석 · 예시</span><span>채용공고 · 미연동</span></div></section>
    </div><aside className="career-aside"><section className="panel career-report-card"><FileText size={25} strokeWidth={1.4} /><h3>면접 전에,<br />한 장으로 정리</h3><p>기업과 재무부터 직무 준비 질문까지.<br />필요한 내용을 보고서로 모아보세요.</p><div className="career-paper"><small>JUKKA · CAREER REPORT</small><strong>{stock.name}</strong><span>{role} · 예시 보고서</span><ol><li>기업과 핵심 재무</li><li>IR 전략 확인 체크리스트</li><li>산업 동향 조사 포인트</li><li>직무와 면접 준비 질문</li></ol></div><button className="primary-button" onClick={() => setReportOpen(true)}>보고서 미리보기 <ArrowUpRight size={15} /></button><small>미리보기 → 인쇄에서 PDF로 저장</small></section><section className="panel career-card"><div className="section-heading"><h3>직접 확인할 원문 자료</h3></div>{sourceLinks}<p className="career-source-note">제공처 홈페이지로 이동합니다. 개별 문서의 근거 링크는 아직 연결하지 않았어요.</p></section></aside></div>
    {reportOpen && <Modal title="취업 분석 보고서 미리보기" onClose={() => setReportOpen(false)}><article className="career-report"><span className="career-eyebrow">JUKKA · CAREER REPORT</span><h2>{stock.name} 취업 기업분석</h2><p>{role} · 재무 기준 2024.12 · 데모 보고서</p><div className="career-notice"><p>실제 공시·IR·채용공고와 대조되지 않은 예시 수치와 조사 가이드입니다. 확정된 기업 전략이나 채용 요건이 아닙니다.</p></div><h3>01. 기업과 핵심 재무</h3><p>{stock.name} · {stock.code} · {sector}</p><p>매출액 {latest.revenue}조 원 / 영업이익 {latest.profit}조 원 / 매출 성장률 {growth}% / 영업이익률 {margin}%</p><h3>02. IR에서 확인할 전략</h3><p>주력 사업과 고객, 신규 투자 계획의 목표·시점, 계획을 검증할 지표를 확인하세요. 실제 IR 자료는 미연동입니다.</p><h3>03. 산업 흐름 조사</h3><p>{sector} 산업의 시장 수요·경쟁 구도, 기술·정책 변화, 비용 구조를 조사하세요. 산업 리포트의 실제 내용을 요약한 것이 아닙니다.</p><h3>04. {role} 준비 포인트</h3><p>{info.preparation}</p><blockquote>{info.question}</blockquote><h3>직접 확인할 자료</h3>{sourceLinks}<p className="career-source-note">링크는 제공처 홈페이지이며 개별 근거 문서가 아닙니다. 원문 자료를 재배포하지 않습니다.</p></article><div className="career-print-controls"><p>인쇄 창의 대상을 ‘PDF로 저장’으로 선택하세요.</p><button className="primary-button" onClick={() => window.print()}><Download size={15} />인쇄 / PDF로 저장</button></div></Modal>}
  </section>;
}
