import {render,screen} from '@testing-library/react';
import {expect,it} from 'vitest';
import {analyzeFlow,type FlowDay} from '../components/investmentSummary';
import {FlowSummary} from '../components/FlowSummary';

const day=(foreign:number|null,institution:number|null,date='2026-12-04'):FlowDay=>({date,foreign,institution,individual:0});
const prices=(close:number,volume=1000)=>[{date:'2026-12-03',close:100,volume:1000},{date:'2026-12-04',close,volume}];

it('매도 우위와 같은 기간 종가 하락을 함께 판단한다',()=>{
  const result=analyzeFlow([day(-1000,400)],{prices:prices(90)});
  expect(result.headline).toContain('매도 우위와 주가 하락');
  expect(result.priceChange).toBe(-10);
  expect(result.volumeRatio).toBe(-60);
  expect(result.next).toContain('외국인 매도가 줄거나');
});

it('합산 매도에도 주가가 오르면 하락을 단정하지 않는다',()=>{
  const result=analyzeFlow([day(-1000,400)],{prices:prices(110)});
  expect(result.headline).toContain('주가는 올랐지만');
  expect(result.interpretation).toContain('단정할 수 없어요');
});

it('합산 매수와 주가 하락을 매수 신호로 포장하지 않는다',()=>{
  const result=analyzeFlow([day(100,200)],{prices:prices(90)});
  expect(result.headline).toContain('주가 회복까지 확인');
  expect(result.priceChange).toBe(-10);
  expect(result.next).toContain('하락이 멈추고');
});

it('매수와 가격 상승이 일치해도 지속 여부를 확인하도록 안내한다',()=>{
  const result=analyzeFlow([day(100,200)],{prices:prices(110)});
  expect(result.headline).toContain('매수 우위와 주가 상승');
  expect(result.next).toContain('다음 거래일');
});

it('거래량 대비 작은 순매매 수량을 강한 수급으로 과장하지 않는다',()=>{
  const result=analyzeFlow([day(-44370,38310)],{prices:prices(100,3000000)});
  expect(result.volumeRatio).toBeCloseTo(-.202);
  expect(result.headline).toContain('거래량 대비 규모');
  expect(result.interpretation).toContain('1% 미만');
});

it('작은 합산 수급이라도 종가의 상승·하락은 구분해서 해석한다',()=>{
  const days=[day(-44370,38310)];
  expect(analyzeFlow(days,{prices:prices(90,3000000)}).headline).toContain('주가는 내렸지만');
  expect(analyzeFlow(days,{prices:prices(110,3000000)}).headline).toContain('주가는 올랐지만');
});

it('누락된 수급·중복 기준일로는 투자 방향을 판단하지 않는다',()=>{
  const missing=analyzeFlow([day(null,400)],{prices:prices(110)});
  expect(missing.headline).toContain('자료를 더 확인');
  expect(missing.volumeRatio).toBeNull();
  expect(analyzeFlow([day(100,200),day(100,200)]).headline).toContain('자료를 더 확인');
});

it('날짜가 다른 종가를 대입하거나 없는 거래량을 0으로 채우지 않는다',()=>{
  const missingDate=analyzeFlow([day(-1000,400)],{prices:[{date:'2026-12-03',close:100,volume:1000},{date:'2026-12-05',close:110,volume:1000}]});
  expect(missingDate.priceChange).toBeNull();
  expect(missingDate.volumeRatio).toBeNull();
  expect(analyzeFlow([day(-1000,400)],{prices:[{date:'2026-12-03',close:100},{date:'2026-12-04',close:110}]}).volumeRatio).toBeNull();
});

it('선택한 여러 거래일 전체의 수량과 거래량·종가를 맞춰 계산한다',()=>{
  const days=[day(100,100,'2026-12-04'),day(-100,-50,'2026-12-03')];
  const result=analyzeFlow(days,{prices:[{date:'2026-12-02',close:100,volume:500},{date:'2026-12-03',close:102,volume:1000},{date:'2026-12-04',close:110,volume:1000}]});
  expect(result.priceChange).toBe(10);
  expect(result.volumeRatio).toBe(2.5);
  expect(result.buyDays).toBe(1);
  expect(result.sellDays).toBe(1);
});

it('하루 요약에도 조회된 최근 거래일들의 방향을 함께 보여준다',()=>{
  const history=[day(-100,50),day(-100,50,'2026-12-03'),day(100,50,'2026-12-02'),day(-100,50,'2026-12-01')];
  render(<FlowSummary days={[history[0]]} history={history} prices={prices(90)}/>);
  expect(screen.getByText('조회된 4거래일 중 합산 매수 1일 · 매도 3일')).toBeVisible();
  expect(screen.getByText('같은 기간 종가 -10.00%')).toBeVisible();
  expect(screen.getByText('판단 전 확인할 점')).toBeVisible();
});
