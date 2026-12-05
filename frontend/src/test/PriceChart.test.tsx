import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { PriceChart } from '../components/PriceChart';
import { stocks } from '../data';
import { periodBars, priceHistory } from '../priceData';

function mockPrices() {
  vi.spyOn(globalThis,'fetch').mockImplementation(async input => {
    const path=String(input);
    if (!path.startsWith('/api/stocks?')) return Response.json({});
    const stock=stocks.find(item=>path.includes('code='+item.code))!;
    return Response.json({bars:priceHistory(stock)});
  });
}
describe('주가 흐름', () => {
 it('선택한 시점의 등락률과 비교 기준을 함께 표시한다', async()=>{
  const prices=[100,110,120].map((close,i)=>({date:'2026-11-'+(10+i),open:100,close,high:close,low:100}));
  const user=userEvent.setup();render(<PriceChart stock={{name:'테스트 기업'}} prices={prices} source="twelve-data"/>);
  expect(document.querySelector('.chart-price-readout')).toBeNull();
  expect(document.querySelector('.price-chart-readout')).toBeNull();


  screen.getByRole('img').focus();await user.keyboard('{ArrowLeft}');
  expect(screen.getByRole('tooltip')).toHaveTextContent('110원');
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('120원');
 });
 it('휠로 시간 구간을 확대하고 축 크기 유지 및 초기화를 지원한다', () => {
  render(<PriceChart stock={{name:'삼성전자'}} prices={priceHistory(stocks[0])} source="twelve-data"/>);
  const chart=screen.getByRole('img');
  Object.defineProperty(chart,'getBoundingClientRect',{value:()=>({left:0,top:0,width:680,height:278})});
  expect(screen.queryByRole('button',{name:'확대'})).not.toBeInTheDocument();
  fireEvent.wheel(chart,{deltaY:-300,clientX:340});
  expect(chart).toHaveAttribute('viewBox','0 0 680 278');
  expect(chart.getAttribute('data-window')).not.toBe('all');
  fireEvent.doubleClick(chart);
  expect(chart).toHaveAttribute('viewBox','0 0 680 278');
 });
 it('공공 시세 차트의 출처와 이용조건을 표시한다', () => {
   render(<PriceChart stock={stocks[0]} prices={priceHistory(stocks[0])} source="data-go-kr"/>);
   expect(screen.getByRole('link',{name:/금융위원회 주식시세정보/})).toHaveAttribute('href','https://www.data.go.kr/data/15094808/openapi.do');
   expect(screen.getByRole('link',{name:/공공누리 제4유형/})).toHaveAttribute('href','https://www.kogl.or.kr/info/licenseType4.do');
   expect(screen.queryByText(/Twelve Data/)).not.toBeInTheDocument();
 });
 it('시세 API 없이 예시 차트를 렌더링하지 않는다', async () => {
   vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(null,{status:503}));
   render(<App/>);
   expect(await screen.findByText(/시세 연결 오류/)).toBeInTheDocument();
   expect(screen.queryByRole('region',{name:'주가 차트'})).not.toBeInTheDocument();
 });
 it('첫 화면에서 차트를 보여주고 기간·키보드 선택에 따라 가격을 바꾼다', async () => {
  mockPrices(); const user=userEvent.setup(); render(<App/>);
  const chart=await screen.findByRole('region',{name:'주가 차트'});
  expect(within(chart).getByRole('img')).toHaveAccessibleName('삼성전자 1개월 주가 선 차트 · Twelve Data 일봉');
  expect(within(chart).getByRole('button',{name:'월간'})).toHaveAttribute('aria-pressed','true');
  await user.click(within(chart).getByRole('button',{name:'연간'}));
  expect(within(chart).getByRole('img')).toHaveAccessibleName('삼성전자 1년 주가 선 차트 · Twelve Data 일봉');
  expect(within(chart).getByText(/단위: 원 · 주봉/)).toBeInTheDocument();
  const image=within(chart).getByRole('img'); image.focus();
  await user.keyboard('{ArrowLeft}');
  const bars=periodBars(priceHistory(stocks[0]),'1년');
  expect(within(chart).getByText(bars.at(-2)!.date,{selector:'time'})).toBeInTheDocument();
  await user.click(within(chart).getByRole('button',{name:'주간'}));
  expect(within(chart).getByText('2024-12-30',{selector:'span'})).toBeInTheDocument();
 });
 it('종목을 바꾸면 차트와 마지막 종가도 바뀐다', async () => {
  mockPrices(); const user=userEvent.setup(); render(<App/>);
  await user.click(screen.getByRole('button',{name:'SK하이닉스 살펴보기'}));
  const chart=await screen.findByRole('region',{name:'주가 차트'});
  expect(within(chart).getByRole('img')).toHaveAccessibleName('SK하이닉스 1개월 주가 선 차트 · Twelve Data 일봉');
  expect(screen.getByText('173,900원',{selector:'.simple-price>strong'})).toBeInTheDocument();
 });
 it('예시 봉의 가격 범위와 주봉 집계 및 현재 가격 일치를 유지한다', () => {
  stocks.forEach(stock=>{
   const bars=priceHistory(stock);
   expect(bars.at(-1)!.close).toBe(stock.price);
   bars.forEach(b=>{ expect(b.high).toBeGreaterThanOrEqual(Math.max(b.open,b.close)); expect(b.low).toBeLessThanOrEqual(Math.min(b.open,b.close)); expect(b.low).toBeGreaterThan(0); });
   expect(periodBars(bars,'1주')).toHaveLength(5);
   expect(periodBars(bars,'1개월')).toEqual(bars.filter(b=>b.date>'2024-11-30'));
   expect(periodBars(bars,'3개월')).toEqual(bars.filter(b=>b.date>'2024-09-30'));
   const weeks=periodBars(bars,'1년');
   expect(weeks).toHaveLength(52);
   expect(weeks[0].high).toBe(Math.max(...bars.slice(0,5).map(b=>b.high)));
   expect(weeks.at(-1)!.close).toBe(stock.price);
  });
 });
});
