import {ArrowUpRight,ShieldAlert,Sparkles,ChevronDown,ExternalLink} from 'lucide-react';

export type NewsReading={summary:string;facts?:string[];scenarios?:string[];risks?:string[];schedule?:string[]};
type Article={title:string;url:string};
export const newsCopy=(text:string)=>text.replace(/\s*\[[\d,\s]+\]/g,'').trim();
const references=(text:string,length:number)=>[...new Set([...text.matchAll(/\[([\d,\s]+)\]/g)].flatMap(match=>match[1].split(',').map(Number)).filter(id=>Number.isInteger(id)&&id>=1&&id<=length))];
export function NewsTakeaways({analysis,articles,createdAt,scope}:{analysis:NewsReading;articles:Article[];createdAt?:string;scope?:string}){
 const groups=[{title:'기대 요인',label:'기대 요인 · 조건부',tone:'positive',Icon:ArrowUpRight,rows:analysis.scenarios},{title:'위험 요인',label:'위험 요인',tone:'risk',Icon:ShieldAlert,rows:analysis.risks}];
 return <div className="news-reading">
  <div className="news-reading-meta"><span><Sparkles size={14}/>AI 요약</span>{createdAt&&Number.isFinite(Date.parse(createdAt))&&<time dateTime={createdAt}>{new Date(createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} 분석</time>}</div>
  <div className="news-reading-lead"><span>요약</span><p>{newsCopy(analysis.summary)}</p><NewsReferences text={analysis.summary} articles={articles}/></div>
  {scope&&<p className="analysis-scope">{scope}</p>}
  {!!analysis.facts?.length&&<section className="news-reading-facts" aria-label="기사에서 확인한 소식"><h4>기사에서 확인한 소식</h4><ul>{analysis.facts.slice(0,3).map((row,i)=><li key={i}>{newsCopy(row)}<NewsReferences text={row} articles={articles}/></li>)}</ul></section>}
  <div className="news-reading-grid">{groups.map(({title,label,tone,Icon,rows})=><section className={'news-impact '+tone} key={tone} aria-label={title}>
   <header><span className="news-impact-icon"><Icon size={19}/></span><div><small>{label}</small><h4>{title}</h4></div></header>
   {rows?.length?<ul>{rows.slice(0,2).map((row,i)=><li key={i}>{newsCopy(row)}<NewsReferences text={row} articles={articles}/></li>)}</ul>:<p className="news-impact-empty">확보한 기사에서 뚜렷한 근거를 찾지 못했어요.</p>}
  </section>)}</div>
  <p className="news-reading-note">보도에 대한 AI의 해석이에요. 실제 주가 영향은 달라질 수 있어요.</p>
  <details className="news-reading-evidence"><summary><span>확인된 사실·분석 근거 <small>{articles.length}개 기사</small></span><ChevronDown size={16}/></summary>
   {!!analysis.schedule?.length&&<section><h4>앞으로 확인할 일정</h4><ul>{analysis.schedule.map((row,i)=><li key={i}>{newsCopy(row)}</li>)}</ul></section>}
   <ol className="news-evidence-links">{articles.map((row,i)=><li key={row.url+i}><a href={row.url} target="_blank" rel="noreferrer"><span>{i+1}</span>{row.title}<ExternalLink size={12}/></a></li>)}</ol>
  </details>
 </div>;
}

function NewsReferences({text,articles}:{text:string;articles:Article[]}) {
 const ids=references(text,articles.length);
 return <span className="analysis-source-links">{ids.map(id=><a key={id} href={articles[id-1].url} target="_blank" rel="noreferrer" title={articles[id-1].title}>근거 기사 {id}<ExternalLink size={11}/></a>)}{!ids.length&&<small>문장별 연결 근거 미제공</small>}</span>;
}
