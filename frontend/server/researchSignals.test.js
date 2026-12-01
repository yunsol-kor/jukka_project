import {expect,it,vi} from 'vitest';
vi.mock('./marketHeadlines.js',()=>({marketHeadlines:async()=>({rows:[
 {title:'삼성전자 수주 확대',date:new Date(Date.now()-2*86400000).toISOString(),url:'https://news.example/new',publisher:'테스트'},
 {title:'삼성전자 과거 기사',date:new Date(Date.now()-20*86400000).toISOString(),url:'https://news.example/old',publisher:'테스트'}
]})}));
vi.mock('./domesticMarket.js',()=>({stockNews:async()=>[]}));
vi.mock('./services.js',()=>({shared:()=>false,redis:vi.fn()}));
vi.mock('./naverStocks.js',()=>({naverStockBars:async()=>Array.from({length:25},(_,i)=>({date:'2026-12-01',close:100+i}))}));
import {researchSignals} from './researchSignals.js';
it('기간 밖의 기사 제외, 실제 기사 범위와 5·20거래일 변화를 반환한다',async()=>{
 const result=await researchSignals(7);
 expect(result.rows.map(row=>row.url)).toEqual(['https://news.example/new']);
 expect(result.coverage.requestedDays).toBe(7);
 expect(result.coverage.dayCount).toBe(1);
 const price=result.priceContext.find(row=>row.code==='005930');
 expect(price.change5Sessions).toBe(Number(((124/119-1)*100).toFixed(2)));
 expect(price.change20Sessions).toBe(Number(((124/104-1)*100).toFixed(2)));
});
