import {render,screen} from '@testing-library/react';
import {expect,it} from 'vitest';
import {summarizeFlow} from '../components/investmentSummary';
import {FlowSummary} from '../components/FlowSummary';
const day=(foreign:number|null,institution:number|null,date='2026-12-04')=>({date,foreign,institution,individual:0});
it('기관 매수보다 외국인 매도가 크면 합산 순매도를 설명한다',()=>{const result=summarizeFlow([day(-1000,400)]);expect(result.combined).toBe(-600);expect(result.tone).toBe('sell');expect(result.text).toContain('기관은 순매수했지만 외국인의 순매도 규모가 더 큽니다.');expect(result.text).not.toContain('위험');});
it('상반된 수급은 실제 크기를 비교하고 동반·균형 수급을 구분한다',()=>{expect(summarizeFlow([day(-100,400)]).tone).toBe('buy');expect(summarizeFlow([day(400,-100)]).tone).toBe('buy');expect(summarizeFlow([day(100,-400)]).tone).toBe('sell');expect(summarizeFlow([day(100,200)]).text).toContain('함께 순매수');expect(summarizeFlow([day(-100,-200)]).text).toContain('함께 순매도');expect(summarizeFlow([day(-100,100)]).tone).toBe('neutral');expect(summarizeFlow([day(0,0)]).text).toContain('균형');});
it('일부 거래일이 누락되면 부분합으로 전체 방향을 판단하지 않는다',()=>{const result=summarizeFlow([day(100,200),day(null,100,'2026-12-03')]);expect(result.foreign).toBeNull();expect(result.combined).toBeNull();expect(result.tone).toBe('neutral');expect(result.text).toContain('판단은 보류');expect(summarizeFlow([]).combined).toBeNull();});
it('선택 기간이 바뀌면 판단과 실제 합산 수량을 함께 갱신한다',()=>{const view=render(<FlowSummary days={[day(-1000,400)]}/>);expect(screen.getByRole('region',{name:'수급 요약'})).toHaveTextContent('합산 -600주');view.rerender(<FlowSummary days={[day(-1000,400),day(2000,100,'2026-12-03')]}/>);expect(screen.getByText('수급은 매수 쪽이에요. 주가 흐름도 함께 확인하세요.')).toBeVisible();expect(screen.getByRole('region',{name:'수급 요약'})).toHaveTextContent('합산 +1,500주');});
