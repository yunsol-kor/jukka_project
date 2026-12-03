import {act,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {CommunityAnalysis,FurtherResearch} from '../components/CommunityAnalysis';

const value={code:'005930',summary:'공급계약 소문은 계약 공시 확인이 필요해요.',createdAt:'2026-12-02T01:00:00Z',
  coverage:{newsAvailable:true,filingsAvailable:false},sourceStatus:[{name:'팍스넷',available:false}],
  posts:[{title:'공급계약 소문 글',url:'https://example.org/post',source:'네이버 증권'}],evidence:[],
  claims:[{claim:'신규 공급계약이 있다는 주장',sentiment:'호재 주장',verification:'미확인',reason:'계약이 체결되면 매출에 영향을 줄 수 있어요.',
    counterpoint:'계약 체결 여부를 확인하지 못했어요.',checkNext:'계약 공시를 확인해야 해요.',postSources:[1],evidenceSources:[]}],
};

it('호재와 짧은 설명을 먼저 보여주고 반대 근거·원문·분석 범위는 접어둔다',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(value));
  render(<CommunityAnalysis code="005930" disabled={false}/>);
  expect(fetcher).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button',{name:'AI 요약 보기'}));
  expect(await screen.findByText(value.summary)).toBeVisible();
  expect(fetcher).toHaveBeenCalledWith('/api/market?topic=communityAnalysis&code=005930',expect.objectContaining({method:'POST'}));
  const positive=screen.getByRole('article',{name:'호재 주장: '+value.claims[0].claim});
  expect(within(positive).getByText('미확인')).toBeVisible();
  expect(within(positive).getByText(value.claims[0].reason)).toBeVisible();
  expect(within(positive).getByText(value.claims[0].checkNext)).toBeVisible();
  expect(within(positive).getByText(value.claims[0].counterpoint)).not.toBeVisible();
  expect(screen.queryByText('공급계약 소문 글')).toBeNull();
  await userEvent.click(within(positive).getByText('근거·확인할 점'));
  expect(within(positive).getByText(value.claims[0].counterpoint)).toBeVisible();
  expect(within(positive).getByRole('link',{name:'네이버 증권 원문 1'})).toHaveAttribute('href','https://example.org/post');
  expect(screen.getByText(/공시 대조 자료를 확보하지 못했어요/)).toBeVisible();
  await userEvent.click(screen.getByText('분석에 사용한 자료'));
  expect(screen.getByText(/팍스넷 자료는 조회하지 못해 제외/)).toBeVisible();
  expect(screen.getByText(/공시 대조 자료를 확보하지 못했어요/)).toBeVisible();
});

it('AI 실패를 표시하고 재시도하며 게시글이 없을 때 분석 요청을 막는다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({error:'AI 요청 한도에 도달했어요.'},{status:429})).mockResolvedValueOnce(Response.json(value));
  const view=render(<CommunityAnalysis code="005930" disabled={false}/>);
  await userEvent.click(screen.getByRole('button',{name:'AI 요약 보기'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('AI 요청 한도');
  await userEvent.click(screen.getByRole('button',{name:'다시 시도'}));
  expect(await screen.findByText(value.summary)).toBeVisible();
  view.rerender(<CommunityAnalysis key="empty" code="000660" disabled/>);
  expect(screen.getByRole('button',{name:'AI 요약 보기'})).toBeDisabled();
});

it('분석 도중 종목을 바꾸면 이전 요청을 취소하고 늦은 응답을 표시하지 않는다',async()=>{
  let finish!:(response:Response)=>void;
  let signal:AbortSignal|undefined;
  vi.spyOn(globalThis,'fetch').mockImplementation((_input,options)=>{signal=options?.signal as AbortSignal;return new Promise(resolve=>{finish=resolve;});});
  const view=render(<CommunityAnalysis key="005930" code="005930" disabled={false}/>);
  await userEvent.click(screen.getByRole('button',{name:'AI 요약 보기'}));
  expect(screen.getByRole('status')).toHaveTextContent('뉴스·공시도 함께 대조');
  view.rerender(<CommunityAnalysis key="000660" code="000660" disabled={false}/>);
  expect(signal?.aborted).toBe(true);
  await act(async()=>finish(Response.json(value)));
  expect(screen.queryByText(value.summary)).toBeNull();
});

it('이전 형식의 긴 결과도 핵심 카드 세 개까지만 보여주고 빈 분류를 나열하지 않는다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({...value,claims:[0,1,2,3,4].map(n=>({...value.claims[0],claim:'핵심 내용 '+n}))}));
  render(<CommunityAnalysis code="005930" disabled={false}/>);
  await userEvent.click(screen.getByRole('button',{name:'AI 요약 보기'}));
  expect(await screen.findAllByRole('article')).toHaveLength(3);
  expect(screen.queryByText('핵심 내용 3')).toBeNull();
  expect(screen.queryByText('이 표본에서 근거를 연결해 분류할 내용이 없어요.')).toBeNull();
});

it('전문 리포트 링크를 표시하고 AI가 해당 본문을 읽었다고 표시하지 않는다',()=>{
  render(<FurtherResearch/>);
  expect(screen.getByRole('link',{name:/한경 컨센서스/})).toHaveAttribute('href','https://markets.hankyung.com/consensus/');
  expect(screen.getByRole('link',{name:/KIND 기업분석리포트/})).toHaveAttribute('href',expect.stringContaining('kind.krx.co.kr'));
  expect(screen.getByText(/리포트 본문은 위 AI 분석에 자동으로 포함되지 않아요/)).toBeVisible();
});
