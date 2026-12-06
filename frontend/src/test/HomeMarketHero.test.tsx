import {fireEvent,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {HomeMarketHero,indexSeries} from '../components/HomeMarketHero';
const index={code:'KOSPI',name:'코스피',value:100,change:1,changePercent:1,asOf:'2026-12-04T15:30:00+09:00',status:'CLOSE',history:[{date:'2025-12-05',value:80},{date:'2026-11-20',value:90},{date:'2026-12-01',value:95},{date:'2026-12-04',value:100}],intraday:[{date:'2026-12-04T09:00:00+09:00',value:99},{date:'2026-12-04T15:30:00+09:00',value:100}]};
it('첫 화면 지수의 실시간·주간·월간·연간은 실제 범위의 자료를 사용한다',async()=>{vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({indices:[index,{...index,code:'KOSDAQ',name:'코스닥'}]}));const picks=vi.fn();render(<HomeMarketHero onPicks={picks}/>);expect(await screen.findByRole('img',{name:'코스피 실시간 추이'})).toHaveAttribute('data-points','2');const group=screen.getByRole('group',{name:'시장 지수 기간'});await userEvent.click(within(group).getByRole('button',{name:'주간'}));expect(screen.getByRole('img',{name:'코스피 주간 추이'})).toHaveAttribute('data-points','2');await userEvent.click(within(group).getByRole('button',{name:'월간'}));expect(screen.getByRole('img',{name:'코스피 월간 추이'})).toHaveAttribute('data-points','3');await userEvent.click(within(group).getByRole('button',{name:'연간'}));expect(screen.getByRole('img',{name:'코스피 연간 추이'})).toHaveAttribute('data-points','4');await userEvent.click(screen.getByRole('button',{name:'투자 아이디어 찾기'}));expect(picks).toHaveBeenCalledTimes(1);});
it('기간 자료가 없으면 가짜 그래프를 그리지 않는다',()=>{expect(indexSeries({...index,history:[]},'month')).toEqual([]);expect(indexSeries({...index,intraday:[]},'day')).toEqual([]);});

it('배너 모션을 일시정지하고 재생해도 지수와 선택 기간을 유지한다',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({indices:[index,{...index,code:'KOSDAQ',name:'코스닥'}]}));
  render(<HomeMarketHero/>);
  await screen.findByRole('img',{name:'코스피 실시간 추이'});
  const group=screen.getByRole('group',{name:'시장 지수 기간'});
  await userEvent.click(within(group).getByRole('button',{name:'월간'}));
  await userEvent.click(screen.getByRole('button',{name:'배너 모션 일시정지'}));
  expect(screen.getByRole('button',{name:'배너 모션 재생'})).toHaveAttribute('aria-pressed','true');
  expect(within(group).getByRole('button',{name:'월간'})).toHaveAttribute('aria-pressed','true');
  expect(screen.getByRole('img',{name:'코스피 월간 추이'})).toHaveAttribute('data-points','3');
  expect(screen.getAllByLabelText('100.00')).toHaveLength(2);
  await userEvent.click(screen.getByRole('button',{name:'배너 모션 재생'}));
  expect(screen.getByRole('button',{name:'배너 모션 일시정지'})).toHaveAttribute('aria-pressed','false');
});
