import {useState} from 'react';
import {recommendationLabel} from '../lib/recommendationLabels';
import {ChevronDown,ArrowUpRight} from 'lucide-react';
import {byCode,company,type Company} from '../domestic';
import {CompanyLogo} from './CompanyLogo';
import {NewsTakeaways,newsCopy} from './NewsTakeaways';
import type {Result} from './MarketNews';
const percent=(value:number|null)=>value===null?'자료 없음':value+'%';

export function MarketNewsResult({result,onSelect}:{result:Result;onSelect:(c:Company)=>void}){
 const [limit,setLimit]=useState(2);
 const analysis=result.analysis;if(!analysis)return null;
 const companies=analysis.companies.filter(row=>byCode.has(row.code));
 const scope=result.coverage?`요청 기간 ${result.coverage.requestedDays}일 · 실제 기사 ${result.coverage.articleCount}건 / ${result.coverage.dayCount}일치 · 주가 자료 ${result.coverage.priceCount}종목${result.coverage.from&&result.coverage.to?' · 기사 기간 '+new Date(result.coverage.from).toLocaleDateString('ko-KR')+' ~ '+new Date(result.coverage.to).toLocaleDateString('ko-KR'):''}`:undefined;
 return <section className="news-analysis-result" aria-label="시장 AI 요약">
  <NewsTakeaways analysis={analysis} articles={result.rows} createdAt={result.createdAt} scope={scope}/>
  <section className="news-candidates"><header><div><h2>관련 기업</h2><p>기사와 연결된 기업 및 위험 요인</p></div><span>{companies.length}개 기업</span></header>
   <div className="news-candidate-grid">{companies.slice(0,limit).map(row=>{
    const item=byCode.get(row.code)!,price=result.priceContext?.find(value=>value.code===row.code);
    return <article className="news-candidate" key={row.code}>
     <header><CompanyLogo code={row.code}/><button onClick={()=>onSelect(company(item))}><strong>{item.name}</strong><small>{row.code}</small></button><span className={'news-stance '+(row.stance==='관심 후보'?'positive':['주의','주의 필요'].includes(row.stance||'')?'risk':'neutral')}>{recommendationLabel(row.stance||'관망')}</span></header>
     <p className="news-candidate-reason">{newsCopy(row.reason)}</p>
     <dl className="news-candidate-factors"><div><dt>기대</dt><dd>{newsCopy(row.catalyst||'추가 확인 필요')}</dd></div><div><dt>주의</dt><dd>{newsCopy(row.risk||'추가 확인 필요')}</dd></div></dl>
     <details className="news-candidate-details"><summary>확인할 조건·근거<ChevronDown size={14}/></summary>
      <dl><dt>기대 유지 조건</dt><dd>{row.condition||'추가 확인 필요'}</dd><dt>재검토 조건</dt><dd>{row.invalidation||'추가 확인 필요'}</dd></dl><p>{row.horizon||'관찰 기간 확인 필요'}</p>
      {price?<p className="news-candidate-price">{price.asOf} 일봉 기준 · 5거래일 {percent(price.change5Sessions)} · 20거래일 {percent(price.change20Sessions)}</p>:<p>주가 자료가 없어 뉴스와 추가 자료를 더 지켜봐야 해요.</p>}
      <div>{row.sources?.map(number=>{const article=result.rows[number-1];return article&&<a key={number} href={article.url} target="_blank" rel="noreferrer">근거 기사 {number}<ArrowUpRight size={12}/></a>})}</div>
     </details>
    </article>;
   })}</div>
   {!companies.length&&<p className="news-candidate-empty">기사에서 연결 근거가 충분한 기업을 찾지 못했어요.</p>}
   {companies.length>limit&&<button className="news-candidates-more" onClick={()=>setLimit(6)}>관련 기업 더 보기<ChevronDown size={15}/></button>}
  </section>
 </section>;
}
