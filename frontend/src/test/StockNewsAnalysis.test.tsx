import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {StockNewsAnalysis} from '../components/StockNewsAnalysis';
const stock={code:'005930',name:'삼성전자'};
const rows=Array.from({length:9},(_,i)=>({title:'기업 기사 '+i,url:'https://example.com/'+i,publisher:'언론사',date:'invalid'}));
it('요약을 기사보다 앞에 놓고 근거와 같은 번호를 유지하며 초기 기사 수를 제한한다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({rows})).mockResolvedValueOnce(Response.json({rows,analysis:{summary:'수주 영향을 확인해요. [1]',scenarios:['매출 증가 가능성 [1]'],risks:['지연 위험 [2]']}}));const user=userEvent.setup();render(<StockNewsAnalysis stock={stock} days={14}/>);
 await screen.findByRole('link',{name:/기업 기사 0/});expect(document.querySelectorAll('.stock-news-card')).toHaveLength(6);
 expect(document.querySelector('.stock-news-summary')!.compareDocumentPosition(document.querySelector('.stock-news-grid')!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 await user.click(screen.getByRole('button',{name:'이 기업 뉴스 AI 요약'}));expect(await screen.findByText('수주 영향을 확인해요.')).toBeVisible();expect(within(screen.getByRole('region',{name:'악재·주의할 점'})).getByText('지연 위험')).toBeVisible();
 await user.click(screen.getByText(/확인된 사실·분석 근거/));expect(screen.getByRole('link',{name:'근거 기사 2'})).toHaveAttribute('href','https://example.com/1');
 expect(document.querySelector('.stock-news-originals')).not.toHaveAttribute('open');
 await user.click(screen.getByText('분석에 사용한 기사'));
 expect(fetcher.mock.calls[1][0]).toContain('digest&days=14');await user.click(screen.getByRole('button',{name:/기사 더 보기/}));expect(document.querySelectorAll('.stock-news-card')).toHaveLength(9);
 expect(within(document.querySelector('.stock-news-grid') as HTMLElement).getAllByText('날짜 미제공')).toHaveLength(9);
});
it('뉴스 조회 실패를 재시도하고 기사 없음 상태를 구분한다',async()=>{
 vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response('',{status:502})).mockResolvedValueOnce(Response.json({rows:[]}));const user=userEvent.setup();render(<StockNewsAnalysis stock={stock} days={7}/>);
 await screen.findByRole('alert');await user.click(screen.getByRole('button',{name:'뉴스 다시 조회'}));expect(await screen.findByText('선택한 기간에 조회된 기사가 없어요.')).toBeVisible();expect(screen.getByRole('button',{name:'이 기업 뉴스 AI 요약'})).toBeDisabled();
});
