import {render,screen,within,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import App from '../App';
import {CommunityBrief,RecentBrief} from '../components/StockBrief';

it('별칭으로 찾아 최근 본 종목을 복원하고 최근 7일 뉴스·공시를 차트 앞에 표시한다',async()=>{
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
  expect(screen.getByRole('button',{name:'최근 7일 뉴스·공시'})).toHaveAttribute('aria-pressed','true');
  const news=await screen.findByRole('link',{name:'지난주 실적 보도'});
  expect(await screen.findByRole('link',{name:'현금배당 결정'})).toBeVisible();
  expect(screen.getByText('11월 27일')).toBeVisible();
  expect(news.compareDocumentPosition(document.querySelector('#price-overview')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

it('커뮤니티 오류를 재조회하고 미확인 주장과 관련 공시 원문을 구분한다',async()=>{
  let failed=true;
  vi.spyOn(globalThis,'fetch').mockImplementation(async()=>failed?new Response(null,{status:502}):Response.json({
    collectedAt:'2026-12-01T08:00:00Z',filingsAvailable:true,sources:[{name:'토스증권',available:true,mode:'공개 게시글'}],
    groups:[{question:'배당 계획이 있나요?',label:'주주환원',posts:[{source:'토스증권',title:'배당 기준일 문의',url:'https://www.tossinvest.com/community/posts/123',excerpt:''}],filings:[{title:'현금배당 결정',url:'https://dart.fss.or.kr/'}]}],
  }));
  render(<CommunityBrief code="005930"/>);
  await screen.findByRole('alert');
  failed=false;await userEvent.click(screen.getByRole('button',{name:'커뮤니티 다시 조회'}));
  await waitFor(()=>expect(screen.getByText(/게시글 내용은 작성자의 의견/)).toBeVisible());
  expect(screen.getByRole('link',{name:'배당 기준일 문의'})).toHaveAttribute('href','https://www.tossinvest.com/community/posts/123');
  expect(screen.getByRole('link',{name:'현금배당 결정'})).toHaveAttribute('href','https://dart.fss.or.kr/');
});

it('일부 출처를 재조회하는 동안 기존 질문과 원문을 유지한다',async()=>{
  const partial={
    collectedAt:'2026-12-01T08:00:00Z',filingsAvailable:true,
    sources:[{name:'토스증권',available:false,mode:''},{name:'디시 주식갤러리',available:true,mode:'공개 게시글'}],
    groups:[{question:'실적 발표일은 언제인가요?',label:'실적',posts:[{source:'디시 주식갤러리',title:'삼성전자 실적 발표일',url:'https://example.org/post',excerpt:''}],filings:[]}]
  };
  let finish!: (response:Response)=>void;
  vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json(partial)).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  render(<CommunityBrief code="005930"/>);
  await userEvent.click(await screen.findByRole('button',{name:'커뮤니티 다시 조회'}));
  expect(screen.getByRole('button',{name:'커뮤니티 다시 조회'})).toBeDisabled();
  expect(screen.getByRole('link',{name:'삼성전자 실적 발표일'})).toBeVisible();
  finish(Response.json({...partial,sources:[{name:'토스증권',available:true,mode:'공개 게시글'}]}));
  await waitFor(()=>expect(screen.queryByRole('button',{name:'커뮤니티 다시 조회'})).toBeNull());
});
