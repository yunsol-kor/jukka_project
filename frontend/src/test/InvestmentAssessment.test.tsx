import {render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {InvestmentAssessment} from '../components/InvestmentAssessment';
const result={code:'005930',stance:'관망',summary:'가격과 실적을 더 확인해요.',horizon:'3~12개월',positives:[{text:'실제 이익이 있어요.',sources:[1]}],risks:[{text:'실적이 감소할 수 있어요.',sources:[1]}],conditions:['다음 실적을 확인하세요.'],missing:['비교 가능한 PER·PBR'],sources:[{title:'실적 자료',url:'https://example.com',date:'2026-09'}],createdAt:new Date().toISOString()};
it('버튼으로 판단을 요청하고 이유·위험·추가 확인과 경고를 보여준다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(result));const user=userEvent.setup();render(<InvestmentAssessment code="005930"/>);
 expect(fetcher).not.toHaveBeenCalled();await user.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 expect(await screen.findByText('관망')).toBeVisible();expect(screen.getByText(result.risks[0].text)).toBeVisible();expect(screen.getByText(/AI 판단은 틀릴 수/)).toBeVisible();
 expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('code=005930'),expect.objectContaining({method:'POST'}));
});
it('실패 시 재시도하고 자료 부족은 판단 보류로 구분한다',async()=>{
 vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({error:'분석 실패'},{status:502})).mockResolvedValueOnce(Response.json({...result,stance:'판단 보류',positives:[]}));const user=userEvent.setup();render(<InvestmentAssessment code="005930"/>);
 await user.click(screen.getByRole('button',{name:'투자 판단 보기'}));expect(await screen.findByRole('alert')).toHaveTextContent('분석 실패');await user.click(screen.getByRole('button',{name:'판단 다시 시도'}));expect(await screen.findByText('판단 보류')).toBeVisible();
});
it('기업 전환 시 요청을 취소하고 이전 결과를 표시하지 않는다',async()=>{
 let resolve!:(value:Response)=>void;const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(()=>new Promise<Response>(done=>{resolve=done;}));const user=userEvent.setup();const view=render(<InvestmentAssessment key="005930" code="005930"/>);
 await user.click(screen.getByRole('button',{name:'투자 판단 보기'}));view.rerender(<InvestmentAssessment key="000660" code="000660"/>);resolve(Response.json(result));
 expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);expect(screen.queryByText(result.summary)).toBeNull();
});
