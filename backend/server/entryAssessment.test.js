import {expect,it} from 'vitest';
import {entryPriceContext,entryAssessment,pricePosition} from './entryAssessment.js';

const now=Date.parse('2026-12-03T08:00:00Z');
const bars=(prices=Array.from({length:60},()=>100))=>prices.map((close,i)=>({date:new Date(now-(59-i)*86400000).toISOString().slice(0,10),close,high:close+2,low:close-2}));

it('중복 날짜를 제거하고 순서와 무관하게 20거래일 변화·30거래일 범위를 계산한다',()=>{
 const prices=Array.from({length:60},(_,i)=>100+i);
 const rows=bars(prices);const result=entryPriceContext([...rows.reverse(),rows[0]],now);
 expect(result).toMatchObject({asOf:'2026-12-03',lastClose:159,rangeLow:128,rangeHigh:161,sessions:30});
 expect(result.change20Sessions).toBe(Number(((159/139-1)*100).toFixed(2)));
 expect(result.deviation20Sessions).toBe(Number(((159/149.5-1)*100).toFixed(2)));
});

it('30거래일보다 오래된 최고·최저가는 현재 가격 위치 계산에서 제외한다',()=>{
 const rows=bars();rows[0]={...rows[0],high:10000,low:1};
 const result=entryPriceContext(rows,now);
 expect(result).toMatchObject({sessions:30,rangeHigh:102,rangeLow:98,rangePosition:50});
});

it('긍정적인 기업 의견이어도 급등했으면 추격 주의로 표시한다',()=>{
 const price=entryPriceContext(bars([...Array(59).fill(100),130]),now);
 const result=entryAssessment('검토 가능',price);
 expect(result.label).toBe('추격 주의');expect(result.headline).toContain('서두르지');
 expect(result.reason).toContain('+30%');
});

it('많이 하락하거나 하단에 있어도 매수 기회나 저점으로 자동 분류하지 않는다',()=>{
 const price=entryPriceContext(bars([...Array(59).fill(100),60]),now);
 const result=entryAssessment('관망',price);
 expect(result.label).toBe('관망');expect(result.reason).toContain('저점이라고 판단하지 않아요');
 expect(entryAssessment('주의',price).label).toBe('진입 주의');
});

it('시세 부족·오래된 데이터·중복 시세를 채운 경우는 판단을 보류한다',()=>{
 expect(entryPriceContext(bars().slice(-20),now)).toBeNull();
 expect(entryPriceContext(bars(),now+8*86400000)).toBeNull();
 expect(entryPriceContext(Array(60).fill(bars()[0]),now)).toBeNull();
 expect(entryAssessment('검토 가능',null).label).toBe('판단 보류');
});

it('진입 판단이 보류돼도 시세 기준 저점권과 하락 흐름은 따로 표시한다',()=>{
 const price=entryPriceContext(bars([...Array(59).fill(100),60]),now);
 const result=entryAssessment('판단 보류',price,['최근 실제 실적']);
 expect(result.label).toBe('판단 보류');expect(result.price.position.label).toBe('저점권');
 expect(result.price.position.description).toContain('하락 흐름');
 expect(pricePosition({...price,rangePosition:80}).label).toBe('고점권');
 expect(pricePosition({...price,rangePosition:20}).label).toBe('저점권');
 expect(pricePosition({...price,rangePosition:50}).label).toBe('중간 구간');
 expect(pricePosition({...price,rangePosition:null}).label).toBe('가격 위치 미확인');
});

it('상장 이력이 짧아도 21개 이상 일봉이 있으면 확보한 기간으로 위치를 계산한다',()=>{
 const price=entryPriceContext(bars().slice(-25),now);
 expect(price.sessions).toBe(25);expect(price.position.description).toContain('최근 25거래일');
 expect(entryAssessment('관망',price).label).toBe('관망');
});

it('급등 기준 미만이고 기업 의견이 긍정적일 때만 조건부 검토를 표시한다',()=>{
 const price=entryPriceContext(bars(),now);
 expect(entryAssessment('검토 가능',price).label).toBe('조건부 진입 검토');
 expect(entryAssessment('판단 보류',price,['실적']).label).toBe('판단 보류');
 expect(entryAssessment('주의',{...price,change20Sessions:30}).label).toBe('진입 주의');
});
