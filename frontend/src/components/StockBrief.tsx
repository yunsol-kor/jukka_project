import {useEffect, useState} from 'react';
import {ArrowUpRight, RefreshCw} from 'lucide-react';

type Item = {title:string; url:string; date?:string; publisher?:string};
type Discussion = {label:string; question:string; posts:{source:string;title:string;url:string;excerpt:string}[]; filings:Item[]};
type Community = {groups:Discussion[]; sources:{name:string;available:boolean;mode:string}[]; collectedAt:string; filingsAvailable:boolean};
type Resource<T> = {url:string; loading:boolean; data?:T; failed?:boolean};

function useResource<T>(url:string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Resource<T>>({url, loading:true});
  useEffect(() => {
    const ctl = new AbortController();
    let active = true;
    const deadline = setTimeout(() => ctl.abort(), 30000);
    setState(previous => previous.url === url ? {...previous, loading:true} : {url, loading:true});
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

function BriefColumn({code, news}:{code:string; news:boolean}) {
  const topic = news ? 'news' : 'disclosures';
  const {data, failed, loading, retry} = useResource<{rows:Item[]}>('/api/market?code='+code+'&topic='+topic+'&days=7');
  const [expanded, setExpanded] = useState(false);
  const rows = data?.rows;
  const label = news ? '뉴스' : '공시';
  const hasError = failed || (data && !Array.isArray(rows));
  return <section aria-label={label}>
    <h3>{label}</h3>
    {hasError ? <div className="brief-feedback"><p role="status">{label}를 불러오지 못했어요.</p><RetryButton label={label} busy={loading} onClick={retry}/></div>
      : !rows ? <p role="status">불러오는 중…</p>
      : !rows.length ? <p>최근 7일간 조회된 {label}가 없어요.</p>
      : <><ul className="brief-items">{(expanded ? rows : rows.slice(0,3)).map(row => {
        const stamp = row.date ? Date.parse(row.date) : NaN;
        return <li key={row.url}>
          <a href={row.url} target="_blank" rel="noreferrer">{row.title}</a>
          <div className="brief-meta">{Number.isFinite(stamp) && <time dateTime={row.date}>{itemDate.format(stamp)}</time>}
            {(row.publisher || !news) && <span>{news ? row.publisher : '전자공시시스템'}</span>}</div>
        </li>;
      })}</ul>{rows.length > 3 && <button className="brief-more" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? label+' 접기' : label+' '+(rows.length-3)+'건 더 보기'}</button>}</>}
  </section>;
}

export function RecentBrief({code}:{code:string}) {
  return <div className="brief-columns-stock"><BriefColumn code={code} news/><BriefColumn code={code} news={false}/></div>;
}

export function CommunityBrief({code}:{code:string}) {
  const {data, failed, loading, retry} = useResource<Community>('/api/market?topic=community&code='+code);
  const valid = data && Array.isArray(data.sources) && Array.isArray(data.groups);
  const error = failed || (data && !valid);
  const groups = valid ? data.groups : [];
  const sources = valid ? data.sources : [];
  const unavailable = sources.filter(source => !source.available);
  const needsRetry = error || unavailable.length > 0 || (groups.length > 0 && !data?.filingsAvailable);
  const stamp = Date.parse(data?.collectedAt ?? '');

  return <div className="discussion-brief">
    <div className="brief-toolbar">
      <div><h3>주요 질문</h3>{Number.isFinite(stamp) && <time dateTime={data?.collectedAt}>{collectionTime.format(stamp)} 수집</time>}</div>
      {needsRetry && <RetryButton label="커뮤니티" busy={loading} onClick={retry}/>}
    </div>
    {error && <p role="alert">{groups.length ? '새 자료를 불러오지 못했어요. 마지막 조회 결과를 표시해요.' : '커뮤니티 분석을 불러오지 못했어요.'}</p>}
    {loading && <p role="status" className="brief-loading">{data ? '다시 조회 중…' : '공개 게시글을 확인하는 중…'}</p>}
    {valid && <>
      <ul className="discussion-sources" aria-label="조회 출처">{sources.map(source => <li key={source.name}>
        <a href={source.name === '토스증권' ? 'https://www.tossinvest.com/stocks/A'+code+'/community' : 'https://gall.dcinside.com/board/lists/?id=neostock'} target="_blank" rel="noreferrer">
          {source.name}<ArrowUpRight size={12} aria-hidden="true"/>
        </a><span>{source.available ? source.mode : '조회 실패'}</span>
      </li>)}</ul>
      {!groups.length && <p>{unavailable.length === sources.length ? '게시글을 불러오지 못했어요.' : '조회한 게시글에 이 종목의 주요 질문이 없어요.'}</p>}
      {groups.length > 0 && <p className="discussion-note">게시글 내용은 작성자의 의견이에요. 관련 공시에서 사실관계를 확인하세요.</p>}
      {groups.map(group => <section className="discussion-topic" key={group.label}>
        <div className="brief-meta"><span>{group.label}</span><span>게시글 {group.posts.length}건</span></div>
        <h4>{group.question}</h4>
        <ul className="brief-items">{group.posts.map(post => <li key={post.url}>
          <a href={post.url} target="_blank" rel="noreferrer">{post.title}</a>
          <div className="brief-meta"><span>{post.source}</span></div>
          {post.excerpt && !post.excerpt.startsWith(post.title) && <p>{post.excerpt}</p>}
        </li>)}</ul>
        {group.filings.length > 0 ? <div className="discussion-filings"><strong>관련 공시 · 최근 7일</strong>
          {group.filings.map(row => <a key={row.url} href={row.url} target="_blank" rel="noreferrer">{row.title}</a>)}</div>
          : data.filingsAvailable && <small>최근 7일간 같은 주제의 공시가 없어요.</small>}
      </section>)}
      {groups.length > 0 && !data.filingsAvailable && <p role="status">관련 공시를 불러오지 못했어요.</p>}
    </>}
  </div>;
}
