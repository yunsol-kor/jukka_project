import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {InvestmentAssessment} from '../components/InvestmentAssessment';
const result={code:'005930',stance:'관망',summary:'가격과 실적을 더 확인해요.',horizon:'3~12개월',positives:[{text:'실제 이익이 있어요.',sources:[1]}],risks:[{text:'실적이 감소할 수 있어요.',sources:[1]}],conditions:['다음 실적을 확인하세요.'],missing:['비교 가능한 PER·PBR'],sources:[{title:'실적 자료',url:'https://example.com',date:'2026-09'}],createdAt:new Date().toISOString()};
it('버튼으로 판단을 요청하고 이유·위험·추가 확인과 경고를 보여준다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(result));const user=userEvent.setup();render(<InvestmentAssessment code="005930"/>);
 expect(fetcher).not.toHaveBeenCalled();await user.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 expect(await screen.findByText('더 지켜보기')).toBeVisible();expect(screen.getByText(result.risks[0].text)).toBeVisible();expect(screen.getByText(/AI 해석입니다/)).toBeVisible();
 expect(screen.getAllByRole('link',{name:'근거 1: 실적 자료'})).toHaveLength(2);
 expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('code=005930'),expect.objectContaining({method:'POST'}));
});

it('갱신 실패 후 남는 결과는 이전 분석임을 표시한다',async()=>{
 vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json(result)).mockResolvedValueOnce(Response.json({error:'갱신 실패'},{status:502}));
 render(<InvestmentAssessment code="005930"/>);
 await userEvent.click(screen.getByRole('button',{name:'투자 판단 보기'}));await screen.findByText(result.summary);
 await userEvent.click(screen.getByRole('button',{name:'다시 판단'}));await screen.findByRole('alert');
 expect(screen.getByText(/이전 분석 결과예요/)).toBeVisible();expect(screen.getByText(result.summary)).toBeVisible();
});

it('기업 검토 의견보다 진입 주의와 실제 가격 위치·판단 기준을 먼저 보여준다',async()=>{
 const entry={label:'추격 주의',tone:'caution',headline:'최근 많이 오른 구간이에요. 진입을 서두르지 마세요.',reason:'최근 20거래일 +30% 움직였어요.',next:'실적과 공시를 확인하세요.',price:{asOf:'2026-12-03',lastClose:130,change20Sessions:30,deviation20Sessions:20,rangePosition:95,rangeLow:98,rangeHigh:132},rules:{change20Sessions:20,deviation20Sessions:15}};
 vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({...result,stance:'검토 가능',entry}));
 render(<InvestmentAssessment code="005930"/>);
 await userEvent.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 expect(await screen.findByText('추격 주의')).toBeVisible();
 expect(screen.getByText('많이 오른 만큼, 서두르지 마세요.')).toBeVisible();
 expect(Number(screen.getByRole('meter',{name:'최근 30거래일 가격 범위 내 위치'}).getAttribute('value'))).toBeCloseTo(94.1176,3);
 expect(screen.getByText('94.1')).toBeVisible();
 expect(screen.getByText('기업 검토 의견 · 검토 가능')).not.toBeVisible();
 expect(screen.getByText('최근 20거래일 변화')).not.toBeVisible();
 await userEvent.click(screen.getByText('상세 분석·수치·근거 보기'));
 expect(screen.getByText('기업 검토 의견 · 검토 가능')).toBeVisible();
 expect(screen.getByText(/향후 수익률을 예측하는 검증된 모형은 아니에요/)).toBeVisible();
});

it('실적 부족으로 판단 보류해도 확인 가능한 저점권 위치와 하락 경고를 먼저 보여준다',async()=>{
 const entry={label:'판단 보류',tone:'insufficient',headline:'진입 판단 자료가 부족해요.',reason:'실적을 추가로 확인해야 해요.',next:'최근 실적을 확인하세요.',price:{asOf:'2026-12-03',sessions:25,lastClose:60,change20Sessions:-40,deviation20Sessions:-38,rangePosition:5,rangeLow:58,rangeHigh:102,position:{label:'저점권',tone:'low',description:'최근 25거래일 하위 20% 구간이지만 하락 흐름이 이어지고 있어요.'}},rules:{change20Sessions:20,deviation20Sessions:15}};
 vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({...result,stance:'판단 보류',entry}));
 render(<InvestmentAssessment code="005930"/>);await userEvent.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 expect(await screen.findByText('저점권')).toBeVisible();expect(screen.getByText(entry.price.position.description)).toBeVisible();
 expect(Number(screen.getByRole('meter',{name:'최근 25거래일 가격 범위 내 위치'}).getAttribute('value'))).toBeCloseTo(4.5454,3);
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

it('확인할 자료는 상세에서 펼쳐 보고 기대와 위험을 두 개씩 표시한다',async()=>{
 const check={title:'분기 실적의 성장 지속',check:'다음 분기 보고서의 매출과 영업이익을 같은 기간 기준으로 비교하세요.',positiveSignal:'매출과 영업이익이 함께 개선되면 실적 기대를 유지할 근거가 돼요.',warningSignal:'매출은 늘어도 영업이익이 줄면 수익성 가정을 재검토하세요.',sources:[1]};
 vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({...result,positives:[...result.positives,{text:'추가 사업 근거예요.',sources:[1]}],risks:[...result.risks,{text:'추가 위험 근거예요.',sources:[1]}],checklist:[check]}));
 render(<InvestmentAssessment code="005930"/>);await userEvent.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 await userEvent.click(await screen.findByText('판단 상세 펼치기'));
 const checklist=await screen.findByRole('region',{name:'매수 전 확인'});
 expect(within(checklist).getByText(check.check)).toBeVisible();expect(within(checklist).getByText(check.positiveSignal)).toBeVisible();expect(within(checklist).getByText(check.warningSignal)).toBeVisible();
 expect(screen.getByText('추가 사업 근거예요.')).toBeVisible();expect(screen.getByText('추가 위험 근거예요.')).toBeVisible();
 expect(within(checklist).getByRole('link',{name:'근거 1: 실적 자료'})).toHaveAttribute('href','https://example.com');
});

it('현재가와 전일 대비를 표시하고 시세 갱신은 분석 재요청 없이 반영한다',async()=>{
 const entry={label:'관망',tone:'wait',headline:'더 확인하세요.',reason:'확인할 자료가 있어요.',next:'실적을 확인하세요.',price:{asOf:'2026-12-02',lastClose:200000,change20Sessions:10,deviation20Sessions:5,rangePosition:50,rangeLow:180000,rangeHigh:220000},rules:{change20Sessions:20,deviation20Sessions:15}};
 const quote={price:201000,change:.5,difference:1000,marketStatus:'OPEN',timestamp:'2026-12-03T03:00:00Z',source:'naver' as const};
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({...result,entry}));
 const view=render(<InvestmentAssessment code="005930" currentQuote={quote}/>);
 await userEvent.click(screen.getByRole('button',{name:'투자 판단 보기'}));
 expect(await screen.findByText('201,000')).toBeVisible();expect(screen.getByText('전일 대비 +1,000원 (+0.50%)')).toBeVisible();
 expect(screen.getByText('하단 180,000원')).toBeVisible();expect(screen.getByText(/가격 범위: 최근 30거래일 · 2026-12-02까지의 일봉/)).toBeVisible();
 expect(screen.getByText('52.5')).toBeVisible();expect(screen.getByText(/상승 확률이 아니에요/)).toBeVisible();
 view.rerender(<InvestmentAssessment code="005930" currentQuote={{...quote,price:199000,difference:-1000,change:-.5}} quoteDelayed/>);
 expect(screen.getByText('199,000')).toBeVisible();expect(screen.getByText('전일 대비 -1,000원 (-0.50%)')).toBeVisible();expect(screen.getByText(/갱신 지연/)).toBeVisible();
 expect(screen.getByText('47.5')).toBeVisible();
 expect(fetcher).toHaveBeenCalledTimes(1);
 view.rerender(<InvestmentAssessment code="005930"/>);
 expect(screen.getByText('확인된 종가')).toBeVisible();expect(screen.getByText('200,000')).toBeVisible();expect(screen.queryByText('현재가')).toBeNull();
});
