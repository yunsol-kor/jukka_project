import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { stocks } from '../data';
import { periodBars, priceHistory } from '../priceData';

describe('주가 흐름', () => {
 it('첫 화면에서 차트를 보여주고 기간·키보드 선택에 따라 가격을 바꾼다', async () => {
  const user=userEvent.setup(); render(<App/>);
  const chart=screen.getByRole('region',{name:'주가 차트'});
  expect(within(chart).getByRole('img')).toHaveAccessibleName('삼성전자 1개월 주가 캔들 차트 · 예시 데이터');
  expect(within(chart).getByRole('button',{name:'1개월'})).toHaveAttribute('aria-pressed','true');
  await user.click(within(chart).getByRole('button',{name:'1년'}));
  expect(within(chart).getByRole('img')).toHaveAccessibleName('삼성전자 1년 주가 캔들 차트 · 예시 데이터');
  expect(within(chart).getByText(/단위: 원 · 주봉/)).toBeInTheDocument();
  const image=within(chart).getByRole('img'); image.focus();
  await user.keyboard('{ArrowLeft}');
  const bars=periodBars(priceHistory(stocks[0]),'1년');
  expect(within(chart).getByText(bars.at(-2)!.date,{selector:'time'})).toBeInTheDocument();
  await user.click(within(chart).getByRole('button',{name:'1주'}));
  expect(within(chart).getByText('2024-12-30',{selector:'time'})).toBeInTheDocument();
 });
 it('종목을 바꾸면 차트와 마지막 종가도 바뀐다', async () => {
  const user=userEvent.setup(); render(<App/>);
  await user.click(screen.getByRole('button',{name:'SK하이닉스 살펴보기'}));
  const chart=screen.getByRole('region',{name:'주가 차트'});
  expect(within(chart).getByRole('img')).toHaveAccessibleName('SK하이닉스 1개월 주가 캔들 차트 · 예시 데이터');
  expect(within(chart).getByText('173,900')).toBeInTheDocument();
 });
 it('예시 봉의 가격 범위와 주봉 집계 및 현재 가격 일치를 유지한다', () => {
  stocks.forEach(stock=>{
   const bars=priceHistory(stock);
   expect(bars.at(-1)!.close).toBe(stock.price);
   bars.forEach(b=>{ expect(b.high).toBeGreaterThanOrEqual(Math.max(b.open,b.close)); expect(b.low).toBeLessThanOrEqual(Math.min(b.open,b.close)); expect(b.low).toBeGreaterThan(0); });
   expect(periodBars(bars,'1주')).toHaveLength(5);
   expect(periodBars(bars,'1개월')).toHaveLength(22);
   expect(periodBars(bars,'3개월')).toHaveLength(66);
   const weeks=periodBars(bars,'1년');
   expect(weeks).toHaveLength(52);
   expect(weeks[0].high).toBe(Math.max(...bars.slice(0,5).map(b=>b.high)));
   expect(weeks.at(-1)!.close).toBe(stock.price);
  });
 });
});
