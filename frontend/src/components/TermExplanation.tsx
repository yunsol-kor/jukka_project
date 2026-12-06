import {ArrowDown,ArrowUpRight,BookOpen,Lightbulb,Info,Calculator} from 'lucide-react';
import type {FinanceTerm} from '../financeTerms';

export function TermExplanation({term,id}:{term:FinanceTerm;id?:string}) {
  return <div className="term-explanation" id={id}>
    <div className="term-explanation-hero">
      <span className="term-category"><BookOpen size={13} aria-hidden="true"/>{term.category}</span>
      <div className="term-name"><strong>{term.name}</strong>{term.name!==term.fullName&&<span>{term.fullName}</span>}</div>
      <h3>{term.headline}</h3>
      <p>{term.description}</p>
    </div>
    <section className="term-example" aria-label="숫자로 보는 예시">
      <div className="term-section-heading"><h4><Calculator size={15} aria-hidden="true"/>예를 들어 볼까요?</h4><span>이해를 돕는 가상 예시</span></div>
      <dl className="term-example-inputs">{term.example.inputs.map(input=><div key={input.label}><dt>{input.label}</dt><dd>{input.value}</dd></div>)}</dl>
      <div className="term-example-arrow" aria-hidden="true"><ArrowDown size={16}/></div>
      <div className="term-example-result"><span>{term.example.calculation}</span><strong>{term.example.result}</strong><p>{term.example.meaning}</p></div>
    </section>
    <section className="term-reading" aria-label="지표를 읽는 방법"><h4><Lightbulb size={16} aria-hidden="true"/>이렇게 읽어 보세요</h4><p>{term.reading}</p></section>
    <aside className="term-caution" role="note"><Info size={16} aria-hidden="true"/><div><strong>이것만 기억하세요</strong><p>{term.caution}</p></div></aside>
    <div className="term-explanation-footer"><details><summary tabIndex={0}>계산식 보기</summary><p>{term.formula}</p></details>{term.source&&<a href={term.source} target="_blank" rel="noreferrer">계산 기준 확인<ArrowUpRight size={12} aria-hidden="true"/></a>}</div>
  </div>;
}
