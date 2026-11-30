import { render,screen,within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';
import App from '../App';
import { IdentityProvider } from '../account';
it('미국 종목과 운영 이메일 상태를 표시한다', async()=>{
  const user=userEvent.setup();
  render(<App/>);
  await user.click(screen.getByRole('button',{name:'해외 주식'}));
  await user.selectOptions(screen.getByLabelText('기업 선택'),'MSFT');
  expect(screen.getByText(/NASDAQ/)).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'주간 리포트'}));
  expect(screen.getByText('현재 이메일 구독을 사용할 수 없어요.')).toBeInTheDocument();
});
it('Google 연결 환경에서 인증 시작 링크를 제공한다',async()=>{
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>new Response(JSON.stringify(String(input)==='/api/account'?{enabled:true,user:null,shared:false,mail:false}:{rows:[]})));
  render(<IdentityProvider><App/></IdentityProvider>);
  const login=screen.getByRole('button',{name:'로그인'});
  await userEvent.click(login);
  const dialog=screen.getByRole('dialog',{name:'주카에 로그인'});
  expect(dialog.parentElement?.parentElement).toBe(document.body);
  expect(screen.getByRole('button',{name:'닫기'})).toHaveFocus();
  expect(screen.getByRole('link',{name:'Google 계정으로 계속하기'})).toHaveAttribute('href','/api/account?action=login');
  await userEvent.keyboard('{Escape}');
  expect(login).toHaveFocus();
});

it('API 검색 결과를 키보드로 선택하고 기준일이 있는 종가를 표시한다',async()=>{
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    const path=String(input);
    if(path.startsWith('/api/stocks?q='))return Response.json({rows:[{code:'247540',name:'Ecopro BM',market:'KOSDAQ',mic:'XKOS'}]});
    if(path.includes('code=247540'))return Response.json({bars:[{date:'2026-11-27',open:100000,high:105000,low:99000,close:103000}]});
    return Response.json({});
  });
  const user=userEvent.setup();
  render(<App/>);
  await user.type(screen.getByRole('combobox',{name:'종목 검색'}),'247540');
  await screen.findByRole('option',{name:/Ecopro BM/});
  await user.keyboard('{Enter}');
  expect(screen.getByRole('heading',{name:'Ecopro BM'})).toBeInTheDocument();
  expect(await screen.findByText('2026-11-27 종가 · Twelve Data')).toBeInTheDocument();
});

it('홈에서 리서치 메뉴를 제거하고 종목별 Yahoo Finance 링크를 제공한다',()=>{
  render(<App/>);
  expect(within(screen.getByRole('navigation',{name:'주 메뉴'})).queryByText('리서치')).not.toBeInTheDocument();
  expect(screen.queryByText('공시 변경점')).not.toBeInTheDocument();
  expect(screen.queryByText('실적 예상 비교')).not.toBeInTheDocument();
  expect(screen.getByRole('link',{name:'Yahoo Finance 시세 보기'})).toHaveAttribute('href','https://finance.yahoo.com/quote/005930.KS/');
});

it('이전 연간 보고서와 같은 기간의 OpenDART 분기 자료가 있을 때 최신 분기 원문을 표시한다',async()=>{
  const url='https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261117000000';
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>Response.json(String(input).includes('topic=financials')
    ? {rows:[{year:2025,revenue:333.61,profit:43.6,url},{year:2026,quarter:3,revenue:195.25,profit:107.44,url}]} : {}));
  render(<App/>);
  await userEvent.click(screen.getByRole('button',{name:/재무 근거 살펴보기/}));
  const dialog=screen.getByRole('dialog');
  expect(await within(dialog).findByRole('link',{name:'2026년 3분기 보고서 원문'})).toHaveAttribute('href',url);
  expect(within(dialog).getByText('195.25조 원')).toBeInTheDocument();
});

it('전체 종목 조회 실패를 결과 없음과 구분하고 다시 조회한다',async()=>{
  let failed=true;
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    if(!String(input).startsWith('/api/stocks?q=')) return Response.json({});
    if(failed)return new Response(null,{status:503});
    return Response.json({rows:[{code:'086520',name:'에코프로',market:'KOSDAQ',mic:'XKOS'}],source:'data-go-kr'});
  });
  render(<App/>);
  await userEvent.type(screen.getByRole('combobox',{name:'종목 검색'}),'에코프로');
  expect(await screen.findByText('전체 종목 조회에 연결할 수 없어요.')).toBeInTheDocument();
  expect(screen.queryByText('검색 결과가 없어요')).not.toBeInTheDocument();
  failed=false;
  await userEvent.click(screen.getByRole('button',{name:'다시 조회'}));
  expect(await screen.findByRole('option',{name:/에코프로/})).toBeInTheDocument();
});
