import {expect,it,vi} from 'vitest';
import {parseNaverFinancials} from './naverFinancials.js';
import market from '../api/market.js';

const fixture={financeInfo:{trTitleList:[
  {key:'202512',isConsensus:'N'},{key:'202612',isConsensus:'Y'},
  {key:'202412',isConsensus:'N'}],rowList:[
  {title:'매출액',columns:{202512:{value:'1,234'},202612:{value:'9,999'},202412:{value:'-'}}},
  {title:'영업이익',columns:{202512:{value:'-165'},202612:{value:'100'},202412:{value:'-'}}}
]}};
it('실제 실적만 표시하고 억 원을 조 원으로 변환하며 4분기와 연간을 구분한다',()=>{
 const annual=parseNaverFinancials(fixture,'069540',true);
 expect(annual).toHaveLength(1);
 expect(annual[0]).toMatchObject({year:2025,revenue:.1234,profit:-.0165,source:'naver'});
 expect(annual[0].quarter).toBeUndefined();
 expect(parseNaverFinancials(fixture,'069540',false)[0].quarter).toBe(4);
});
it('고정 기업 목록 밖의 재무 API도 키 없이 제공하고 제공처를 보존한다',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>Response.json(fixture)));
 const response={setHeader(){},json(value){this.value=value;},status(value){this.code=value;return this;}};
 try {
  await market({method:'GET',query:{topic:'financials',code:'069540'},headers:{}},response);
  expect(response.value.rows).toHaveLength(2);
  expect(response.value.rows.every(row=>row.source==='naver')).toBe(true);
 } finally {vi.unstubAllGlobals();}
});
