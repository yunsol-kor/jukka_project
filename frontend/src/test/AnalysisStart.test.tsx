import {render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {UnifiedAnalysis} from '../components/UnifiedAnalysis';
it('뉴스 분석 실패 원인을 표시하고 재시도로 정상 결과를 연다',async()=>{
  let attempts=0;
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    if(String(input).includes('topic=digest'))return ++attempts===1?Response.json({error:'근거 기사가 연결된 요약을 생성하지 못했어요. 다시 분석해 주세요.'},{status:502}):Response.json({analysis:{summary:'실제 기사에 근거한 요약입니다. [1]'},rows:[{title:'기사',url:'https://example.com'}]});
    return Response.json({groups:[],sources:[],rows:[]});
  });
  render(<UnifiedAnalysis code="005930"/>);await userEvent.click(screen.getByRole('button',{name:'뉴스 분석하기'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('근거 기사가 연결된 요약을 생성하지 못했어요.');
  await userEvent.click(screen.getByRole('button',{name:'뉴스 분석 다시 시도'}));
  expect(await screen.findByText('실제 기사에 근거한 요약입니다. [1]')).toBeVisible();expect(attempts).toBe(2);
});
it('실행 전에는 세 분석 카드를 고르고 해당 항목의 설명·실행 버튼을 확인한다',async()=>{const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({groups:[],sources:[],rows:[]}));render(<UnifiedAnalysis code="005930"/>);expect(screen.getByRole('group',{name:'분석 항목'})).toHaveClass('analysis-launch-grid');expect(screen.queryByRole('region',{name:'분석 안내'})).toBeNull();expect(screen.getByRole('button',{name:'종목 분석하기'})).toBeVisible();expect(screen.getByRole('button',{name:'종목 분석'})).toHaveAttribute('aria-pressed','true');expect(fetcher.mock.calls.some(([,options])=>options?.method==='POST')).toBe(false);await userEvent.click(screen.getByRole('button',{name:'뉴스 분석'}));expect(screen.getByRole('button',{name:'뉴스 분석'})).toHaveAttribute('aria-pressed','true');expect(screen.getByRole('button',{name:'뉴스 분석하기'})).toBeVisible();expect(screen.getByRole('button',{name:'종목 분석하기'})).toBeVisible();expect(fetcher.mock.calls.some(([,options])=>options?.method==='POST')).toBe(false);});
