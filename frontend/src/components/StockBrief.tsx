import {useEffect, useState} from 'react';
import {ChevronDown,RefreshCw} from 'lucide-react';
import type {DiscussionPost} from '../../../shared/communityQuestions.js';
import {CommunityAnalysis,FurtherResearch} from './CommunityAnalysis';

type Item = {title:string; url:string; date?:string; publisher?:string};
type Discussion = {label:string; posts:DiscussionPost[]; filings?:Item[]};
type Community = {groups:Discussion[]; sources:{name:string;available:boolean;mode:string;url?:string;count?:number;retainedCount?:number;message?:string}[]; keywords?:{text:string;count:number}[]; collectedAt:string; filingsAvailable:boolean};
type Resource<T> = {url:string; loading:boolean; data?:T; failed?:boolean};

function useResource<T>(url:string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Resource<T>>({url, loading:true});
  useEffect(() => {
    const ctl = new AbortController();
    let active = true;
    const deadline = setTimeout(() => ctl.abort(), 30000);
    setState(previous => previous.url === url ? {...previous, loading:true, failed:false} : {url, loading:true});
    fetch(url, {signal:ctl.signal}).then(async response => {
      if (!response.ok) throw Error();
      const data = await response.json();
      if (active) setState({url, data, loading:false});
    }).catch(() => {
      if (active) setState(previous => ({...previous, failed:true, loading:false}));
    }).finally(() => clearTimeout(deadline));
    return () => { active = false; clearTimeout(deadline); ctl.abort(); };
  }, [url, attempt]);
  return {...(state.url === url ? state : {loading:true, data:undefined, failed:false}), retry:() => setAttempt(n => n + 1)};
}

const itemDate = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', month:'long', day:'numeric'});
const collectionTime = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'});

function RetryButton({label, busy, onClick}:{label:string; busy:boolean; onClick:()=>void}) {
  return <button type="button" className="brief-action" aria-label={label+' 다시 조회'} disabled={busy} onClick={onClick}>
    <RefreshCw size={14} aria-hidden="true"/>{busy ? '조회 중…' : '다시 조회'}
  </button>;
}

function BriefColumn({code, news, days}:{code:string; news:boolean; days:number}) {
  const topic = news ? 'news' : 'disclosures';
  const {data, failed, loading, retry} = useResource<{rows:Item[]}>('/api/market?code='+code+'&topic='+topic+'&days='+days);
  const [expanded, setExpanded] = useState(false);
  const rows = data?.rows;
  const label = news ? '뉴스' : '공시';
  const hasError = failed || (data && !Array.isArray(rows));
  return <section aria-label={label}>
    <h3>{label}</h3>
    {hasError ? <div className="brief-feedback"><p role="status">{label}를 불러오지 못했어요.</p><RetryButton label={label} busy={loading} onClick={retry}/></div>
      : !rows ? <p role="status">불러오는 중…</p>
      : !rows.length ? <p>최근 {days}일간 조회된 {label}가 없어요.</p>
      : <><ul className="brief-items">{(expanded ? rows : rows.slice(0,3)).map(row => {
        const stamp = row.date ? Date.parse(row.date) : NaN;
        return <li key={row.url}>
          <a href={row.url} target="_blank" rel="noreferrer">{row.title}</a>
          <div className="brief-meta">{Number.isFinite(stamp) && <time dateTime={row.date}>{itemDate.format(stamp)}</time>}
            {(row.publisher || !news) && <span>{row.publisher || '전자공시시스템'}</span>}</div>
        </li>;
      })}</ul>{rows.length > 3 && <button className="brief-more" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? label+' 접기' : label+' '+(rows.length-3)+'건 더 보기'}</button>}</>}
  </section>;
}

export function RecentBrief({code,days=7}:{code:string;days?:number}) {
  return <div className="brief-columns-stock"><BriefColumn key={code+days+'news'} code={code} days={days} news/><BriefColumn key={code+days+'filings'} code={code} days={days} news={false}/></div>;
}

export function CommunityBrief({code,trigger=0}:{code:string;trigger?:number}) {
  const {data, failed, loading, retry} = useResource<Community>('/api/market?topic=community&code='+code);
  const valid = data && Array.isArray(data.sources) && Array.isArray(data.groups)
    && data.groups.every(group=>group && Array.isArray(group.posts) && typeof group.label==='string');
  const error = failed || (data && !valid);
  const groups = valid ? data.groups : [];
  const sources = valid ? data.sources : [];
  const postCount=groups.reduce((count,group)=>count+group.posts.length,0);
  const unavailable = sources.filter(source => !source.available);
  const stamp = Date.parse(data?.collectedAt ?? '');

  return <div className="discussion-brief">
    {error && <div className="brief-feedback"><p role="alert">{postCount?'자료를 갱신하지 못했어요. 마지막 자료로 요약할 수 있어요.':'커뮤니티 자료를 불러오지 못했어요.'}</p><RetryButton label="커뮤니티" busy={loading} onClick={retry}/></div>}
    {loading && <p role="status" className="brief-loading">{data ? '자료를 새로 확인하고 있어요…' : '커뮤니티 자료를 모으고 있어요…'}</p>}
    {valid && <>
      {postCount>0?<CommunityAnalysis key={code} code={code} disabled={loading} trigger={trigger}/>:!loading&&<div className="community-ai-empty">
        {sources.length>0&&unavailable.length===sources.length?<><p role="alert">커뮤니티 자료에 연결하지 못했어요.</p><RetryButton label="커뮤니티" busy={loading} onClick={retry}/></>:<p>이 기업을 요약할 공개 글이 아직 없어요.</p>}
      </div>}
      <details className="community-source-scope"><summary><span>자료 출처 <small>{sources.filter(source=>source.available).length}곳 · {postCount}개 글</small></span><ChevronDown size={14}/></summary>
        {Number.isFinite(stamp)&&<time dateTime={data?.collectedAt}>{collectionTime.format(stamp)} 수집</time>}
        <ul>{sources.map(source=><li key={source.name}>
          {source.url?<a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>:<span>{source.name}</span>}
          <span>{source.available?(source.retainedCount??source.count??0)+'개 글':'조회 지연'}</span>
        </li>)}</ul>
        {unavailable.length>0&&<p>일부 출처의 자료를 확보하지 못했어요. 확인된 자료만 요약해요.</p>}
        {(postCount>0||unavailable.length!==sources.length)&&<RetryButton label="커뮤니티" busy={loading} onClick={retry}/>}
      </details>
      <details className="community-research-links"><summary>전문 리포트 더 보기<ChevronDown size={14}/></summary><FurtherResearch/></details>
    </>}
  </div>;
}
