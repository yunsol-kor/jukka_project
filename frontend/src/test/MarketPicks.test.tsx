import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {MarketPicks} from '../components/MarketPicks';
const candidate={code:'005930',stance:'관심 후보',reason:'신규 수주 관련 보도를 확인할 만해요.',condition:'수주가 실적으로 이어지는지 확인하세요.',risk:'실적 반영이 늦어질 수 있어요.',sources:[1],invalidation:'수주 취소 시 전망이 달라져요.'};
const payload=()=>({analysis:{companies:[candidate]},rows:[{title:'수주 관련 기사',url:'https://example.com/news',date:new Date().toISOString()}],priceContext:[{code:'005930',lastClose:100000,asOf:new Date().toISOString()}]});
it('홈에서 AI 후보와 불확실성 안내, 조건·위험·근거를 보여주고 상세로 연결한다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(payload()));const select=vi.fn();const user=userEvent.setup();render(<MarketPicks onSelect={select}/>);
 expect(screen.queryByText(/미래 전망은 AI의 추정/)).toBeNull();
 await user.click(await screen.findByRole('button',{name:'삼성전자 투자 검토'}));
 expect(select).toHaveBeenCalledWith(expect.objectContaining({code:'005930'}));
 expect(screen.getByText(candidate.risk)).toBeVisible();expect(screen.getByText(candidate.condition)).toBeVisible();
 await user.click(screen.getByText('근거·상세 보기'));expect(screen.getByRole('link',{name:'근거 기사 1'})).toHaveAttribute('href','https://example.com/news');
 expect(fetcher.mock.calls[0][0]).toContain('marketDigest&days=7');
});
it('중복·없는 종목·가격 없는 종목·잘못된 근거·미래 자료를 제외하고 주의 종목을 구분한다',async()=>{
 const data=payload();data.analysis.companies.push(candidate,{...candidate,code:'999999'},{...candidate,code:'000660',stance:'주의'},{...candidate,code:'035420'},{...candidate,code:'005380',sources:[999]},{...candidate,code:'051910',sources:[2]});
 data.rows.push({title:'미래 기사',url:'https://example.com/future',date:'2099-01-01'});
 data.priceContext.push(...['000660','005380','051910'].map(code=>({code,lastClose:100,asOf:new Date().toISOString()})));
 vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(data));render(<MarketPicks onSelect={vi.fn()}/>);
 await screen.findByRole('button',{name:'삼성전자 투자 검토'});expect(document.querySelectorAll('.market-pick-card')).toHaveLength(2);expect(document.querySelectorAll('.market-pick-card')[1]).toHaveTextContent('주의해서 보기');
});
it('빈 응답을 예시 추천으로 채우지 않고 실패 시 재시도한다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({error:'연결 실패'},{status:502})).mockResolvedValueOnce(Response.json({rows:[]}));const user=userEvent.setup();render(<MarketPicks onSelect={vi.fn()}/>);
 expect(await screen.findByRole('alert')).toHaveTextContent('연결 실패');await user.click(screen.getByRole('button',{name:'후보 새로고침'}));
 expect(await screen.findByText(/현재 자료에서 근거가 연결된 후보를/)).toBeVisible();expect(fetcher).toHaveBeenCalledTimes(2);
});
it('화면을 떠나면 요청을 취소한다',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(()=>new Promise(()=>{}));const view=render(<MarketPicks onSelect={vi.fn()}/>);view.unmount();
 await waitFor(()=>expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true));
});

it('검증된 여러 후보를 최대 여섯 개 표시하고 쉬운 분류 이름으로 필터링한다',async()=>{const data=payload(),codes=['005930','000660','035420','005380','051910','373220','068270'];data.analysis.companies=codes.map((code,i)=>({...candidate,code,stance:i%2?'관망':'관심 후보'}));data.priceContext=codes.map(code=>({code,lastClose:100000,asOf:new Date().toISOString()}));const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(data));render(<MarketPicks onSelect={vi.fn()}/>);await screen.findByRole('button',{name:'삼성전자 투자 검토'});expect(document.querySelectorAll('.market-pick-card')).toHaveLength(6);expect(screen.getByRole('button',{name:/살펴볼 종목 4/})).toBeVisible();await userEvent.click(screen.getByRole('button',{name:/더 지켜보기 2/}));expect(document.querySelectorAll('.market-pick-card')).toHaveLength(2);expect(fetcher).toHaveBeenCalledTimes(1);});
it('후보가 하나면 근거 충족 수량을 설명하고 개수를 임의로 채우지 않는다',async()=>{vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(payload()));render(<MarketPicks onSelect={vi.fn()}/>);await screen.findByRole('button',{name:'삼성전자 투자 검토'});expect(document.querySelector('.picks-scope')).toBeNull();expect(document.querySelector('.picks-overview')).toBeNull();expect(document.querySelectorAll('.market-pick-card')).toHaveLength(1);});

it('커뮤니티 단독 후보는 더 지켜보기·미확인 의견으로 구분하고 실제 게시글로 연결한다',async()=>{const data=payload();const value={...data,rows:data.rows.map(row=>({...row,type:'community',stockCode:'005930'}))};vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(value));render(<MarketPicks onSelect={vi.fn()}/>);expect(await screen.findByText('커뮤니티 관찰 · 미확인 의견')).toBeVisible();expect(document.querySelector('.market-pick-title')).toHaveTextContent('더 지켜보기');await userEvent.click(screen.getByText('근거·상세 보기'));expect(screen.getByRole('link',{name:'근거 게시글 1'})).toHaveAttribute('href','https://example.com/news');});
