import { act, render, screen, within, fireEvent } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PriceChart } from '../components/PriceChart';
import { stocks } from '../data';

afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();});
it('오늘 차트의 09:00~15:30 축을 고정한 채 1초마다 현재가와 끝점을 갱신한다',async()=>{
 vi.useFakeTimers();
 let quoteCount=0;
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
  if(String(input).includes('topic=quote')){
   quoteCount++;
   return Response.json({price:100+quoteCount,change:quoteCount,difference:quoteCount,marketStatus:'OPEN',timestamp:quoteCount===1?'2026-12-01T03:00:00Z':'2026-12-01T03:00:10Z',source:'naver'});
  }
  return Response.json({date:'20261201',previousClose:100,bars:[{date:'09:00',open:100,high:102,low:99,close:100},{date:'11:59',open:100,high:102,low:99,close:101}],source:'naver'});
 });
 const view=render(<PriceChart stock={stocks[0]} prices={[{date:'2026-11-30',open:99,high:101,low:98,close:100}]} source="naver"/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(1);});
 const chart=screen.getByRole('region',{name:'주가 차트'});
 const svg=within(chart).getByRole('img');
 expect(within(chart).getByText('09:00',{selector:'span'})).toHaveStyle({left:'2.6470588235294117%'});
 expect(within(chart).getByText('15:30',{selector:'span'})).toHaveStyle({left:'85%'});
 expect(chart.querySelector('.chart-price-readout')).toBeNull();
 Object.defineProperty(svg,'getBoundingClientRect',{value:()=>({left:0,top:0,width:680,height:278})});
 const hover=new Event('pointermove',{bubbles:true});Object.assign(hover,{clientX:300,pointerId:1});fireEvent(svg,hover);
 expect(within(chart).getByRole('tooltip')).toHaveTextContent('101원');
 const previousX=Number(svg.querySelector('circle')?.getAttribute('cx'));
 await act(async()=>{await vi.advanceTimersByTimeAsync(1000);});
 expect(within(chart).getByRole('tooltip')).toHaveTextContent('102원');
 expect(Number(svg.querySelector('circle')?.getAttribute('cx'))).toBeGreaterThan(previousX);
 expect(within(chart).getByText('15:30',{selector:'span'})).toHaveStyle({left:'85%'});
 const calls=fetcher.mock.calls.length;
 view.unmount();
 await act(async()=>{await vi.advanceTimersByTimeAsync(30000);});
 expect(fetcher.mock.calls).toHaveLength(calls);
});
