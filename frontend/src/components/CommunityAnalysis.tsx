import {useEffect,useRef,useState} from 'react';
import {Sparkles,TrendingUp,TrendingDown,MessageCircle,ChevronDown} from 'lucide-react';
import {AnalysisMeta} from './AnalysisMeta';

type Source={title:string;url:string;source?:string;type?:'news'|'filing';date?:string};
type Claim={claim:string;sentiment:'호재 주장'|'악재 주장'|'의견·전망';reason:string;counterpoint:string;checkNext:string;postSources:number[];evidenceSources:number[];verification:'관련 자료 있음'|'미확인'};
type Analysis={code:string;summary:string;claims:Claim[];posts:Source[];evidence:Source[];coverage:{newsAvailable:boolean;filingsAvailable:boolean};sourceStatus:{name:string;available:boolean;analyzedCount?:number}[];createdAt:string};
const tones={
  '호재 주장':{label:'호재 주장',className:'positive',Icon:TrendingUp},
  '악재 주장':{label:'악재 주장',className:'negative',Icon:TrendingDown},
  '의견·전망':{label:'참고',className:'neutral',Icon:MessageCircle},
} as const;

export function CommunityAnalysis({code,disabled,trigger=0}:{code:string;disabled:boolean;trigger?:number}) {
  const [data,setData]=useState<Analysis>();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>{const ctl=request.current;request.current=null;ctl?.abort();},[]);
  async function analyze(){
    const ctl=new AbortController();
    request.current?.abort();request.current=ctl;
    const deadline=setTimeout(()=>ctl.abort(),70000);
    setBusy(true);setError('');
    try{
      const response=await fetch('/api/market?topic=communityAnalysis&code='+code,{method:'POST',signal:ctl.signal});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'AI 분석을 불러오지 못했어요.');
      if(result.code!==code||!Array.isArray(result.claims)||!Array.isArray(result.posts)||!Array.isArray(result.evidence)||!result.coverage)throw Error('AI 분석 형식을 확인하지 못했어요. 다시 시도해 주세요.');
      if(!ctl.signal.aborted)setData(result);
    }catch(reason){
      if(request.current===ctl)setError(ctl.signal.aborted?'분석 시간이 길어졌어요. 다시 시도해 주세요.':reason instanceof Error?reason.message:'AI 분석에 실패했어요.');
    }finally{
      clearTimeout(deadline);
      if(request.current===ctl)setBusy(false);
    }
  }
  useEffect(()=>{if(trigger>0)void analyze();},[trigger]);
  const claims=data?.claims.slice(0,3)??[];
  return <section className="community-ai" aria-label="커뮤니티 AI 요약" aria-busy={busy}>
    <div className="community-ai-heading"><div><span className="community-ai-eyebrow"><Sparkles size={14}/>AI 분석</span><h3>커뮤니티 요약</h3><p>주요 주장과 관련 근거</p></div>
      <button className="community-analyze-button" disabled={disabled||busy} onClick={analyze}><Sparkles size={15}/>{busy?'분석 중…':data?'새로 분석':error?'다시 시도':'AI 요약 보기'}</button>
    </div>
    {!data&&!busy&&!error&&<div className="community-ai-intro"><span className="community-intro-icon"><MessageCircle size={24}/></span><p>공개 게시글의 주요 주장 요약</p><small>네이버 증권 · 팍스넷 · 디시 게시글과 뉴스·공시 비교</small></div>}
    {busy&&<div className="community-ai-loading"><p role="status">핵심 호재·악재를 정리하고 있어요. 뉴스·공시도 함께 대조해요.</p>{!data&&<div className="community-insight-grid" aria-hidden="true">{[0,1,2].map(n=><div className="community-insight-skeleton" key={n}><i/><i/><i/></div>)}</div>}</div>}
    {error&&<p className="community-ai-error" role="alert">{error}</p>}
    {data&&(busy||error)&&<p className="analysis-update-note" role="status">이전 분석 결과예요. {busy?'새 자료로 갱신하고 있어요.':'갱신에 실패해 마지막 결과를 표시해요.'}</p>}
    {data&&<>
      <AnalysisMeta createdAt={data.createdAt}>공개 게시글 {data.posts.length}건 · 대조 자료 {data.evidence.length}건</AnalysisMeta>
      <div className="community-takeaway"><span>한 줄 요약</span><p>{data.summary}</p></div>
      {(!data.coverage.newsAvailable||!data.coverage.filingsAvailable)&&<p className="analysis-coverage-note">{[!data.coverage.newsAvailable?'뉴스':null,!data.coverage.filingsAvailable?'공시':null].filter(Boolean).join('·')} 대조 자료를 확보하지 못했어요. 관련 주장은 미확인 의견으로 읽어주세요.</p>}
      {claims.length>0?<>
        <div className="community-signal-strip" aria-label="의견 분류">{(Object.keys(tones) as Claim['sentiment'][]).map(sentiment=>{
          const tone=tones[sentiment];
          return <span className={tone.className} key={sentiment}><tone.Icon size={14}/>{tone.label}<b>{claims.filter(claim=>claim.sentiment===sentiment).length}</b></span>;
        })}</div>
        <div className="community-insight-grid">{claims.map((claim,index)=>{
          const tone=tones[claim.sentiment]??tones['의견·전망'];
          return <article className={'community-insight-card '+tone.className} aria-label={tone.label+': '+claim.claim} key={index}>
            <div className="community-card-labels"><span className="community-tone"><tone.Icon size={14}/>{tone.label}</span><span className="community-verification">{claim.verification==='미확인'?'미확인':'관련 자료 있음'}</span></div>
            <h4>{claim.claim}</h4><p className="community-card-reason">{claim.reason}</p>
            {!claim.evidenceSources.length&&<p className="analysis-unverified">게시글의 주장이에요. 연결된 뉴스·공시 근거는 없어요.</p>}
            <p className="analysis-check-next"><strong>다음 확인</strong>{claim.checkNext}</p>
            <details className="community-card-details"><summary>근거·확인할 점<ChevronDown size={14}/></summary>
              <dl><div><dt>불확실한 점</dt><dd>{claim.counterpoint}</dd></div></dl>
              <div className="community-ai-evidence">{claim.postSources.map(id=>data.posts[id-1]&&<a key={'post-'+id} href={data.posts[id-1].url} target="_blank" rel="noreferrer">{data.posts[id-1].source||'커뮤니티'} 원문 {id}</a>)}
                {claim.evidenceSources.map(id=>data.evidence[id-1]&&<a key={'evidence-'+id} href={data.evidence[id-1].url} target="_blank" rel="noreferrer">관련 {data.evidence[id-1].type==='filing'?'공시':'뉴스'} {id}</a>)}
                {!claim.evidenceSources.length&&<small>연결할 뉴스·공시 근거를 찾지 못했어요.</small>}
              </div>
            </details>
          </article>;
        })}</div>
      </>:<div className="community-ai-empty">사업·실적에 연결해 설명할 핵심 이슈가 없어요. 단순 잡담과 매매 인증은 요약에서 제외했어요.</div>}
      <div className="community-ai-footnote"><span>수집한 게시글 표본의 의견 분류예요. 전체 여론이나 사실 확정을 뜻하지 않아요.</span></div>
      <details className="community-analysis-scope"><summary>분석에 사용한 자료<ChevronDown size={14}/></summary>
        <p>게시글 {data.posts.length}건 · 뉴스·공시 {data.evidence.length}건의 제목과 발췌를 살펴봤어요. 관련 자료가 있어도 사실 확정을 뜻하지 않아요.</p>
        {data.sourceStatus?.some(source=>source.analyzedCount!==undefined)&&<p>{data.sourceStatus.filter(source=>(source.analyzedCount??0)>0).map(source=>source.name+' '+source.analyzedCount+'건').join(' · ')}</p>}
        {data.sourceStatus?.some(source=>!source.available)&&<p>{data.sourceStatus.filter(source=>!source.available).map(source=>source.name).join(', ')} 자료는 조회하지 못해 제외했어요.</p>}
      </details>
    </>}
  </section>;
}

export function FurtherResearch(){
  return <section className="further-research" aria-label="전문 리서치 자료"><h3>리포트와 기업 자료로 더 확인하기</h3>
    <p>아래는 원문을 찾아볼 수 있는 사이트예요. 이 링크의 리포트 본문은 위 AI 분석에 자동으로 포함되지 않아요.</p>
    <div><a href="https://markets.hankyung.com/consensus/" target="_blank" rel="noreferrer"><strong>한경 컨센서스</strong><span>증권사 기업·산업 리포트에서 실적 추정과 투자 논리 확인</span></a>
    <a href="https://kind.krx.co.kr/corpgeneral/companyAnalysisReport.do?method=listingForeignCompanyMain&searchGubun=companyAnalysisReport" target="_blank" rel="noreferrer"><strong>KIND 기업분석리포트</strong><span>한국거래소에서 제공하는 코스닥 기업분석 자료</span></a>
    <a href="https://m.irgo.co.kr/html/main.asp" target="_blank" rel="noreferrer"><strong>IRGO</strong><span>기업 IR 발표·실적 설명 자료 확인</span></a></div>
  </section>;
}
