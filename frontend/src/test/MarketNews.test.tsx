import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {MarketNews} from '../components/MarketNews';
const result={rows:[],createdAt:new Date().toISOString(),analysis:{summary:'실제 뉴스의 영향 분석이에요.',facts:[],scenarios:[],risks:[],schedule:[],companies:[]}};
it('HTTP 200의 분석 오류도 표시하고 재시도 후 실제 요약을 보여준다',async()=>{
 let calls=0;vi.spyOn(globalThis,'fetch').mockImplementation(async input=>String(input).includes('marketDigest')?(++calls===1?Response.json({rows:[],error:'선택 기간에 기사가 없어요.'}):Response.json(result)):Response.json({rows:[]}));
 const user=userEvent.setup();render(<MarketNews onSelect={vi.fn()}/>);await user.click(screen.getByRole('button',{name:'AI 분석하기'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('선택 기간에 기사가 없어요.');await user.click(screen.getByRole('button',{name:'뉴스 분석 다시 시도'}));expect(await screen.findByText(result.analysis.summary)).toBeVisible();
});
it('화면 이탈 시 분석을 취소하고 로딩을 구분한다',async()=>{
 let signal:AbortSignal|undefined;vi.spyOn(globalThis,'fetch').mockImplementation(async(input,options)=>{if(String(input).includes('marketDigest')){signal=options?.signal||undefined;return new Promise<Response>(()=>{});}return Response.json({rows:[]});});
 const user=userEvent.setup();const view=render(<MarketNews onSelect={vi.fn()}/>);await user.click(screen.getByRole('button',{name:'AI 분석하기'}));expect(screen.getByText(/뉴스와 주가 자료를 모아/)).toBeVisible();view.unmount();expect(signal?.aborted).toBe(true);
});
it('핵심과 호재·주의를 먼저 보여주고 기업 조건과 원문은 펼쳐서 읽는다',async()=>{
 const data={...result,rows:[{title:'반도체 실제 기사',url:'https://example.com/source'}],analysis:{...result.analysis,summary:'실적 개선 기대가 있지만 수요 확인이 필요해요. [1]',scenarios:['공급 계약이 매출 증가로 이어질 수 있어요. [1]'],risks:['고객 수요가 줄어들 수 있어요. [1]'],facts:['공급 계약 체결이 보도됐어요. [1]'],companies:['005930','000660','035420'].map(code=>({code,reason:'공급 계약 보도와 연결된 기업이에요.',stance:'관망',catalyst:'매출 증가 가능성',risk:'수요 감소 가능성',condition:'다음 실적 공개 때 확인하세요.',invalidation:'고객 수요 감소 시 재검토하세요.',sources:[1]}))}};
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async input=>Response.json(String(input).includes('marketDigest')?data:{rows:[]}));
 const onSelect=vi.fn(),user=userEvent.setup();render(<MarketNews onSelect={onSelect}/>);
 await user.click(screen.getByRole('button',{name:'최근 7일'}));await user.click(screen.getByRole('button',{name:'AI 분석하기'}));
 expect(await screen.findByText('실적 개선 기대가 있지만 수요 확인이 필요해요.')).toBeVisible();
 expect(within(screen.getByRole('region',{name:'호재로 볼 수 있는 점'})).getByText('공급 계약이 매출 증가로 이어질 수 있어요.')).toBeVisible();
 expect(within(screen.getByRole('region',{name:'악재·주의할 점'})).getByText('고객 수요가 줄어들 수 있어요.')).toBeVisible();
 expect(screen.getByText('공급 계약 체결이 보도됐어요.')).not.toBeVisible();
 await user.click(screen.getByText(/확인된 사실·분석 근거/));expect(screen.getByRole('link',{name:/반도체 실제 기사/})).toHaveAttribute('href','https://example.com/source');
 expect(document.querySelectorAll('.news-candidate')).toHaveLength(2);
 await user.click(screen.getAllByText('확인할 조건·근거')[0]);expect(screen.getAllByText('다음 실적 공개 때 확인하세요.')[0]).toBeVisible();
 await user.click(screen.getByRole('button',{name:/삼성전자/}));expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({code:'005930'}));
 await user.click(screen.getByRole('button',{name:/관련 기업 더 보기/}));expect(document.querySelectorAll('.news-candidate')).toHaveLength(3);
 expect(fetcher.mock.calls.some(([url])=>String(url).includes('marketDigest&days=7'))).toBe(true);
 expect(document.querySelector('.market-original-news')).not.toHaveAttribute('open');
});
