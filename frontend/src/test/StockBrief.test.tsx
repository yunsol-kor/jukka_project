import {act,render,screen,within,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import App from '../App';
import {CommunityBrief,RecentBrief} from '../components/StockBrief';
import {NewsInsights} from '../components/NewsInsights';

it('별칭으로 찾아 최근 본 종목을 복원하고 최근 7일 뉴스·공시를 차트 아래에 표시한다',async()=>{
  window.history.replaceState({},'','/');
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    const url=String(input);
    if(url.includes('topic=news&days=7'))return Response.json({rows:[{title:'지난주 실적 보도',date:'2026-11-26T15:30:00Z',url:'https://example.org/news'}]});
    if(url.includes('topic=disclosures'))return Response.json({rows:[{title:'현금배당 결정',date:'2026-12-01',url:'https://dart.fss.or.kr/'}]});
    return Response.json({rows:[]});
  });
  const user=userEvent.setup();
  const view=render(<App/>);
  await user.type(screen.getByRole('combobox',{name:'종목 검색'}),'삼전{Enter}');
  expect(screen.getByRole('region',{name:'종목 브리핑'})).toBeVisible();
  await userEvent.click(screen.getByText('자료 출처 · 뉴스·공시 원문'));
  const news=await screen.findByRole('link',{name:'지난주 실적 보도'});
  expect(await screen.findByRole('link',{name:'현금배당 결정'})).toBeVisible();
  expect(within(screen.getByRole('region',{name:'종목 브리핑'})).getByText('11월 27일')).toBeVisible();
  expect(document.querySelector('#price-overview')!.compareDocumentPosition(news) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  view.unmount();render(<App/>);
  await user.click(screen.getByRole('combobox',{name:'종목 검색'}));
  expect(screen.getByText('최근 본 종목')).toBeVisible();
  const list=screen.getByRole('listbox');
  expect(within(list).getAllByRole('option')).toHaveLength(1);
  await user.click(within(list).getByRole('option',{name:/삼성전자/}));
  expect(screen.getByRole('heading',{name:'삼성전자'})).toBeVisible();
});

it('빈 뉴스와 공시 연결 오류를 구분하고 재조회한 공시를 펼친다',async()=>{
  let fail=true;
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    if(String(input).includes('topic=news')) return Response.json({rows:[]});
    if(fail) return new Response(null,{status:503});
    return Response.json({rows:[1,2,3,4].map(n=>({title:'공시 '+n,url:'https://example.org/'+n,date:'2026-11-28'}))});
  });
  render(<RecentBrief code="005930"/>);
  expect(await screen.findByText('최근 7일간 조회된 뉴스가 없어요.')).toBeVisible();
  expect(await screen.findByText('공시를 불러오지 못했어요.')).toBeVisible();
  fail=false;
  await userEvent.click(screen.getByRole('button',{name:'공시 다시 조회'}));
  expect(screen.queryByRole('link',{name:'공시 4'})).toBeNull();
  await userEvent.click(await screen.findByRole('button',{name:'공시 1건 더 보기'}));
  expect(screen.getByRole('link',{name:'공시 4'})).toBeVisible();
  await userEvent.click(screen.getByRole('button',{name:'공시 접기'}));
  expect(screen.queryByRole('link',{name:'공시 4'})).toBeNull();
});

it('커뮤니티 오류를 재조회하고 원문 나열 없이 AI 요약 시작 화면을 보여준다',async()=>{
  let failed=true;
  vi.spyOn(globalThis,'fetch').mockImplementation(async()=>failed?new Response(null,{status:502}):Response.json({
    collectedAt:'2026-12-01T08:00:00Z',filingsAvailable:true,sources:[{name:'네이버 증권',available:true,mode:'공개 종목토론'}],
    groups:[{question:'배당 계획이 있나요?',label:'주주환원',posts:[{source:'네이버 증권',title:'배당 기준일 문의',url:'https://example.org/post',excerpt:'날것의 커뮤니티 내용'}],filings:[{title:'현금배당 결정',url:'https://dart.fss.or.kr/'}]}],
  }));
  render(<CommunityBrief code="005930"/>);
  await screen.findByRole('alert');
  failed=false;await userEvent.click(screen.getByRole('button',{name:'커뮤니티 다시 조회'}));
  expect(await screen.findByRole('button',{name:'AI 요약 보기'})).toBeEnabled();
  expect(screen.queryByText('배당 기준일 문의')).toBeNull();
  expect(screen.queryByText('날것의 커뮤니티 내용')).toBeNull();
  expect(screen.queryByRole('heading',{name:'주요 질문'})).toBeNull();
});

it('출처 재조회 중 AI 시작 화면을 유지하고 재조회 버튼을 잠근다',async()=>{
  const partial={
    collectedAt:'2026-12-01T08:00:00Z',filingsAvailable:true,
    sources:[{name:'팍스넷',available:false,mode:''},{name:'디시 주식갤러리',available:true,mode:'공개 게시글'}],
    groups:[{question:'실적 발표일은 언제인가요?',label:'실적',posts:[{source:'디시 주식갤러리',title:'삼성전자 실적 발표일',url:'https://example.org/post',excerpt:''}],filings:[]}]
  };
  let finish!: (response:Response)=>void;
  vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json(partial)).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  render(<CommunityBrief code="005930"/>);
  await screen.findByRole('button',{name:'AI 요약 보기'});
  await userEvent.click(screen.getByText('자료 출처'));
  await userEvent.click(screen.getByRole('button',{name:'커뮤니티 다시 조회'}));
  expect(screen.getByRole('button',{name:'커뮤니티 다시 조회'})).toBeDisabled();
  expect(screen.getByRole('button',{name:'AI 요약 보기'})).toBeDisabled();
  finish(Response.json({...partial,sources:[{name:'팍스넷',available:true,mode:'공개 종목토론'}]}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'AI 요약 보기'})).toBeEnabled());
});

const communitySource={name:'네이버 증권',available:true,mode:'공개 종목토론'};
const communityPost={source:'네이버 증권',title:'삼성전자 배당 기준일은 언제인가요?',url:'https://example.org/q',excerpt:''};

it('자료가 있으면 요약 버튼만 제공하고 빈 응답과 전체 출처 실패를 구분한다',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({sources:[communitySource],groups:[{
    label:'주주환원',posts:[communityPost],questions:[{text:communityPost.title,url:communityPost.url}],filings:[],
  }],filingsAvailable:true}));
  const view=render(<CommunityBrief code="005930"/>);
  expect(await screen.findByRole('button',{name:'AI 요약 보기'})).toBeEnabled();
  expect(screen.queryByText(communityPost.title)).toBeNull();
  fetcher.mockResolvedValueOnce(Response.json({sources:[communitySource],groups:[],filingsAvailable:true}));
  view.rerender(<CommunityBrief code="000660"/>);
  expect(await screen.findByText('이 기업을 요약할 공개 글이 아직 없어요.')).toBeVisible();
  fetcher.mockResolvedValueOnce(Response.json({sources:[{...communitySource,available:false}],groups:[],filingsAvailable:false}));
  view.rerender(<CommunityBrief code="035420"/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('커뮤니티 자료에 연결하지 못했어요.');
  expect(screen.getByRole('button',{name:'커뮤니티 다시 조회'})).toBeEnabled();
  expect(screen.queryByText('이 기업을 요약할 공개 글이 아직 없어요.')).toBeNull();
});

it('질문·공시 필드가 없는 기존 캐시도 오류 없이 요약할 수 있다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({sources:[communitySource],groups:[{
    label:'주주환원',question:'임의로 만든 질문인가요?',posts:[communityPost],
  }],filingsAvailable:false}));
  render(<CommunityBrief code="005930"/>);
  expect(await screen.findByRole('button',{name:'AI 요약 보기'})).toBeEnabled();
  expect(screen.queryByText('임의로 만든 질문인가요?')).toBeNull();
});

it('키워드와 질문이 없는 게시글도 목록으로 나열하지 않는다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({sources:[communitySource],groups:[{
    label:'주주환원',posts:[{...communityPost,title:'삼성전자 배당 발표'}],
  }],filingsAvailable:true}));
  render(<CommunityBrief code="005930"/>);
  expect(await screen.findByRole('button',{name:'AI 요약 보기'})).toBeEnabled();
  expect(screen.queryByText('삼성전자 배당 발표')).toBeNull();
  expect(screen.queryByRole('heading',{name:'주요 키워드'})).toBeNull();
  expect(screen.queryByRole('list',{name:'주요 질문 목록'})).toBeNull();
});

it('질문 요청 중 종목을 바꾸면 늦게 도착한 이전 종목 응답을 무시한다',async()=>{
  let finish!: (response:Response)=>void;
  vi.spyOn(globalThis,'fetch').mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}))
    .mockResolvedValueOnce(Response.json({sources:[communitySource],groups:[],filingsAvailable:true}));
  const view=render(<CommunityBrief code="005930"/>);
  expect(screen.getByRole('status')).toHaveTextContent('커뮤니티 자료를 모으고');
  view.rerender(<CommunityBrief code="000660"/>);
  await screen.findByText('이 기업을 요약할 공개 글이 아직 없어요.');
  await act(async()=>finish(Response.json({sources:[communitySource],groups:[{label:'배당',posts:[communityPost]}]})));
  expect(screen.queryByText(communityPost.title)).toBeNull();
});

it('브리핑 기간을 뉴스·공시·AI 요약에 전달하고 기업을 바꾸면 이전 분석 요청을 취소한다',async()=>{
  let analysisSignal:AbortSignal|undefined;
  vi.spyOn(globalThis,'fetch').mockImplementation(async(input,options)=>{
    if(String(input).includes('topic=digest')){
      analysisSignal=options?.signal as AbortSignal;
      return new Promise(()=>{});
    }
    return Response.json({rows:[{title:'현재 기업 기사',url:'https://example.org/current'}]});
  });
  const view=render(<NewsInsights stock={{code:'005930',name:'삼성전자'}}/>);
  await userEvent.selectOptions(screen.getByRole('combobox',{name:'브리핑 기간'}),'30');
  await waitFor(()=>expect(fetch).toHaveBeenCalledWith('/api/market?code=005930&topic=news&days=30',expect.anything()));
  expect(fetch).toHaveBeenCalledWith('/api/market?code=005930&topic=disclosures&days=30',expect.anything());
  await userEvent.click(screen.getByRole('button',{name:'뉴스 분석'}));
  await userEvent.click(await screen.findByRole('button',{name:'이 기업 뉴스 AI 요약'}));
  expect(fetch).toHaveBeenCalledWith('/api/market?code=005930&topic=digest&days=30',expect.objectContaining({method:'POST'}));
  view.rerender(<NewsInsights key="000660" stock={{code:'000660',name:'SK하이닉스'}}/>);
  expect(analysisSignal?.aborted).toBe(true);
  expect(screen.queryByText('삼성전자 뉴스')).toBeNull();
});

it('네이버·팍스넷 출처와 리포트를 접어두고 펼쳤을 때만 보여준다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({
    sources:[
      {name:'팍스넷',url:'https://www.paxnet.co.kr/tbbs/list?id=005930',available:true,mode:'공개 종목토론',count:2,retainedCount:1},
      {name:'네이버 증권',url:'https://stock.naver.com/domestic/stock/005930/discussion',available:true,mode:'공개 종목토론',count:3,retainedCount:2},
    ],filingsAvailable:true,groups:[{label:'주주환원',questions:[],filings:[],posts:[
      {source:'팍스넷',title:'삼성전자 배당 전망',url:'https://www.paxnet.co.kr/tbbs/view?id=005930&seq=123',excerpt:''},
      {source:'네이버 증권',title:'삼성전자 자사주 소각 이야기',url:'https://stock.naver.com/domestic/stock/005930/discussion/456',excerpt:''},
    ]}],
  }));
  render(<CommunityBrief code="005930"/>);
  expect(await screen.findByRole('button',{name:'AI 요약 보기'})).toBeEnabled();
  expect(screen.getByRole('link',{name:'네이버 증권'})).not.toBeVisible();
  expect(screen.getByRole('link',{name:/한경 컨센서스/})).not.toBeVisible();
  await userEvent.click(screen.getByText('자료 출처'));
  expect(screen.getByRole('link',{name:'네이버 증권'})).toHaveAttribute('href','https://stock.naver.com/domestic/stock/005930/discussion');
  expect(screen.getByRole('link',{name:'팍스넷'})).toHaveAttribute('href','https://www.paxnet.co.kr/tbbs/list?id=005930');
  expect(screen.queryByRole('link',{name:'삼성전자 배당 전망'})).toBeNull();
  await userEvent.click(screen.getByText('전문 리포트 더 보기'));
  expect(screen.getByRole('link',{name:/한경 컨센서스/})).toBeVisible();
});
