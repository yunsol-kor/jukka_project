import {render,screen,within} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {summarizeInvestmentMetrics,summarizeValuationMetrics,type SummaryMetric} from '../components/metricSummary';
import {CompanyIntelligence} from '../components/CompanyIntelligence';
const metric=(key:string,value:string|null,estimated=false):SummaryMetric=>({key,value,estimated});

it('조·억 단위와 거래 기준을 유지하며 비교자료 없이 활발함을 단정하지 않는다',()=>{
  const summary=summarizeInvestmentMetrics([metric('marketValue','1,116조 546억'),metric('accumulatedTradingValue','8조 2,149억')]);
  expect(summary).toContain('1,116조 546억 원');expect(summary).toContain('8조 2,149억 원');
  expect(summary).not.toMatch(/오늘|활발|매수|대형주/);
});
it('미제공 수치는 0으로 해석하지 않고 실제 0 거래량과 구분한다',()=>{
  expect(summarizeInvestmentMetrics([metric('marketValue',null),metric('accumulatedTradingVolume','—')])).toContain('확인된 지표가 부족');
  expect(summarizeInvestmentMetrics([metric('accumulatedTradingVolume','0')])).toContain('거래량은 0주');
  expect(summarizeInvestmentMetrics([metric('marketValue','알 수 없음')])).not.toContain('0 원');
});
it('배당만 확인되면 해당 비율을 요약하되 다음 배당으로 확정하지 않는다',()=>{
  expect(summarizeInvestmentMetrics([metric('dividendYieldRatio','2.94%')])).toBe('표시된 배당수익률은 2.94%이며, 앞으로 같은 배당을 보장하는 수치는 아니에요.');
});
it('보고된 PER·PBR만 쉽게 풀어 쓰고 추정 지표와 섞지 않는다',()=>{
  const summary=summarizeValuationMetrics([metric('per','6.00배'),metric('pbr','2.05배'),metric('cnsPer','4.20배',true)]);
  expect(summary).toContain('주당 이익의 6배, 장부상 순자산의 2.05배');expect(summary).not.toContain('4.2');
  expect(summary).not.toMatch(/저평가|매수|현재 주가/);
  expect(summarizeValuationMetrics([metric('cnsPer','4.20배',true),metric('per','6배',true)])).toContain('확인된 PER·PBR이 부족');
});
it('손실·0 이익·자본 부족의 배수를 일반적인 가치평가로 설명하지 않는다',()=>{
  expect(summarizeValuationMetrics([metric('eps','-1,000원'),metric('per',null)])).toContain('마이너스여서 PER로 가치를 비교하기 어려워요');
  expect(summarizeValuationMetrics([metric('eps','0원')])).toContain('0원이어서');
  expect(summarizeValuationMetrics([metric('bps','-500원'),metric('pbr','-2배')])).toContain('순자산이 0 이하');
  expect(summarizeValuationMetrics([metric('per','0배')])).toContain('일반적인 배수 비교에 쓰기 어려워요');
});
it('서로 어긋난 이익·배수는 기준기간 확인을 요청하고 잘못된 문자열을 수치로 읽지 않는다',()=>{
  expect(summarizeValuationMetrics([metric('eps','-100원'),metric('per','6배')])).toContain('기준기간을 먼저 확인');
  expect(summarizeValuationMetrics([metric('per','6배 오류'),metric('pbr','NaN배')])).toContain('확인된 PER·PBR이 부족');
});
it('기업 카드 두 곳에 서로 다른 실제 지표 요약을 표시한다',async()=>{
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>Response.json(String(input).includes('revenueMix')?{code:'005930',rows:[],source:'https://example.com'}:{code:'005930',metrics:[metric('marketValue','100조'),metric('accumulatedTradingValue','500억'),metric('per','6.00배'),metric('pbr','0.80배')],flows:[],consensus:null,reports:[],source:'https://example.com',fetchedAt:'2026-12-06T00:00:00Z'}));
  render(<CompanyIntelligence code="005930"/>);
  const investment=screen.getByRole('region',{name:'투자 지표'}),valuation=screen.getByRole('region',{name:'가치평가 지표'});
  expect(await within(investment).findByText('한 줄 요약')).toBeVisible();
  expect(investment).toHaveTextContent('시가총액은 100조 원이며, 표시된 거래대금은 500억 원이에요.');
  expect(within(valuation).getByText('한 줄 요약')).toBeVisible();
  expect(valuation).toHaveTextContent('주당 이익의 6배, 장부상 순자산의 0.8배');
});
