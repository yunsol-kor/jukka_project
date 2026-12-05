vi.mock('./marketCommunitySignals.js',()=>({marketCommunitySignals:vi.fn(async()=>({posts:[],sources:[]}))}));
vi.mock('./recentDisclosures.js',()=>({recentDisclosures:vi.fn(async()=>({rows:[]}))}));
import {afterEach,expect,it,vi} from 'vitest';
vi.mock('./marketHeadlines.js',()=>({marketHeadlines:async()=>({rows:[
 {title:'삼성전자 수주 확대',date:new Date(Date.now()-2*86400000).toISOString(),url:'https://news.example/new',publisher:'테스트'},
 {title:'삼성전자 과거 기사',date:new Date(Date.now()-20*86400000).toISOString(),url:'https://news.example/old',publisher:'테스트'},
 {title:'삼성전자 미래 기사',date:'2099-01-01',url:'https://news.example/future',publisher:'테스트'}
]})}));
vi.mock('./domesticMarket.js',()=>({stockNews:vi.fn(async()=>[]),ranking:vi.fn(async()=>({rows:[]}))}));
vi.mock('./services.js',()=>({shared:()=>false,redis:vi.fn()}));
vi.mock('./naverStocks.js',()=>({naverStockBars:async()=>Array.from({length:25},(_,i)=>({date:new Date(Date.now()-86400000).toISOString().slice(0,10),close:100+i,volume:i===24?4000:1000}))}));
import {researchSignals} from './researchSignals.js';
import {stockNews,ranking} from './domesticMarket.js';
import {briefPeriod} from './briefPeriod.js';
afterEach(()=>vi.useRealTimers());
it('기간 밖의 기사 제외, 실제 기사 범위와 5·20거래일 변화를 반환한다',async()=>{
 const result=await researchSignals(7);
 expect(result.rows.map(row=>row.url)).toEqual(['https://news.example/new']);
 expect(result.coverage.requestedDays).toBe(7);
 expect(result.coverage.dayCount).toBe(1);
 const price=result.priceContext.find(row=>row.code==='005930');
 expect(price.change5Sessions).toBe(Number(((124/119-1)*100).toFixed(2)));
 expect(price.change20Sessions).toBe(Number(((124/104-1)*100).toFixed(2)));
 expect(price.volume).toBe(4000);expect(price.averageVolume20).toBe(1000);expect(price.volumeRatio20).toBe(4);
});
it('기업 AI 분석도 화면과 같은 기간으로 페이지를 조회한다',async()=>{
 stockNews.mockResolvedValueOnce([{title:'삼성전자 실제 기업 기사',date:new Date(Date.now()-86400000).toISOString(),url:'https://news.example/company'}]);
 const result=await researchSignals(30,'005930');
 expect(stockNews).toHaveBeenLastCalledWith('005930',briefPeriod(Date.now(),30));
 expect(result.rows).toHaveLength(1);expect(result.rows[0].url).toBe('https://news.example/company');
});

it('최근 7일은 한국 자정 기준 첫날을 포함하고 그 전날 기사를 제외한다',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-03T14:00:00Z'));
 stockNews.mockResolvedValueOnce([
  {title:'삼성전자 첫날',date:'2026-11-27T00:00:00+09:00',url:'https://news.example/boundary'},
  {title:'삼성전자 기간 밖',date:'2026-11-26T23:59:59+09:00',url:'https://news.example/outside'},
 ]);
 const result=await researchSignals(7,'005930');
 expect(result.rows.map(row=>row.url)).toEqual(['https://news.example/boundary']);
 expect(result.coverage.dayCount).toBe(1);
});

it('종합 뉴스에 없는 거래활동 종목도 개별 뉴스와 시세가 확인되면 검토한다',async()=>{ranking.mockResolvedValue({rows:[{code:'399720',price:1000}]});stockNews.mockImplementation(async code=>code==='399720'?[{title:'가온칩스 신규 공급계약',date:new Date(Date.now()-86400000).toISOString(),url:'https://news.example/gaon'}]:[]);const result=await researchSignals(7);expect(stockNews).toHaveBeenCalledWith('399720',expect.any(Object),{maxPages:2});expect(result.priceContext.some(row=>row.code==='399720')).toBe(true);expect(result.rows.some(row=>row.url==='https://news.example/gaon')).toBe(true);expect(result.coverage.markets).toContain('KOSDAQ');});
