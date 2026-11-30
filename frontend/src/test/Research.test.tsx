import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { compareValue, reverseSearch, exposures, reports, reportChanges } from '../researchData';

describe('리서치 사용자 흐름', () => {
 it('예시 출처의 순서·인용 묶음과 미등록 링크를 보여준다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getAllByRole('button',{name:'리서치'})[0]);
  await user.click(screen.getByRole('button',{name:'예시 사건: 냉각 장비 수주설'}));
  expect(screen.getByText('확인된 가장 이른 출처')).toBeInTheDocument();
  const timeline=screen.getByRole('list');
  expect(within(timeline).getAllByRole('listitem')[0]).toHaveTextContent('공급계약 협의 중');
  await user.click(screen.getByText('같은 보도 인용 기사 2건 · 독립 확인 아님'));
  expect(screen.getByText(/10:30 · 예시 증권뉴스/)).toBeInTheDocument();
  await user.clear(screen.getByLabelText('기사·커뮤니티 링크'));
  await user.type(screen.getByLabelText('기사·커뮤니티 링크'),'https://unknown.example/story');
  await user.click(screen.getByRole('button',{name:'출처 확인'}));
  expect(screen.getByRole('status')).toHaveTextContent('등록되지 않은 링크');
 });
 it('역검색 결과에서 기업 상세로 이동하고 빈 검색을 처리한다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getAllByRole('button',{name:'리서치'})[0]);
  await user.click(screen.getByRole('button',{name:'종목 역검색'}));
  await user.click(screen.getByRole('button',{name:'국내 데이터센터 냉각 장비 납품 기업'}));
  expect(screen.getAllByText(/매출 비중 공개 여부/).length).toBeGreaterThan(0);
  await user.click(screen.getAllByRole('button',{name:'기업 상세 보기 →'})[0]);
  expect(screen.getByRole('heading',{name:'주까냉각 (가상)'})).toBeInTheDocument();
 });
 it('공시 변경 탭에서 추가·삭제·수정 및 잘못된 기간을 보여준다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getByRole('button',{name:'숫자·공시 더 보기'}));
  await user.click(screen.getByRole('tab',{name:'더 확인하기'}));
  await user.click(screen.getByRole('button',{name:'예시: 양산 일정 변경 보기'}));
  expect(screen.getByText('양산 개시 예정 2027년 상반기')).toBeInTheDocument();
  expect(screen.getByText('양산 개시 예정 2027년 하반기')).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:/추가 ·/})).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:/삭제 ·/})).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('이전 보고서 기준 시점'),'quarter');
  expect(screen.getByRole('status')).toHaveTextContent('늦게 선택');
 });
 it('실적 비교의 두 기준과 예상치 없는 이벤트를 보여준다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getByRole('button',{name:'숫자·공시 더 보기'}));
  await user.click(screen.getByRole('tab',{name:'더 확인하기'}));
  await user.click(screen.getByRole('button',{name:'예시: 실적 20% 증가의 다른 기준'}));
  expect(screen.getByText('전년 대비 20% 증가 · 시장 예상보다 7.7% 낮음')).toBeInTheDocument();
  expect(screen.getByText(/예상치 기준 시각: 2026-10-19/)).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('실적 발표 이벤트'),'q2');
  expect(screen.getByText('시장 예상치 확인 불가')).toBeInTheDocument();
 });
 it('빈 관심종목에서 예시 공통 노출을 보고 선택을 바꾼다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getByRole('button',{name:'관심 종목 보기'}));
  await user.click(screen.getByRole('button',{name:'내 종목의 공통 노출 보기'}));
  expect(screen.getByRole('heading',{name:'3개 종목이 데이터센터 투자와 연결됨'})).toBeInTheDocument();
  await user.click(screen.getByRole('checkbox',{name:'주까반도체 (가상)'}));
  expect(screen.getByRole('heading',{name:'2개 종목이 데이터센터 투자와 연결됨'})).toBeInTheDocument();
 });
 it('기존 기업에 비교 자료가 없으면 빈 상태를 표시한다', async () => {
  const user=userEvent.setup(); render(<App />);
  await user.click(screen.getByRole('button',{name:'숫자·공시 더 보기'}));
  await user.click(screen.getByRole('tab',{name:'공시 변경점'}));
  expect(screen.getByRole('status')).toHaveTextContent('비교할 보고서 두 건이 없어요');
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('status')).toHaveTextContent('등록된 실적 발표 이벤트가 없어요');
 });
 it('검색·공통 요인·문장 비교 및 0 기준 계산을 검증한다', () => {
  expect(reverseSearch('우주여행')).toEqual([]);
  expect(reverseSearch('국내 데이터센터 냉각 장비 납품 기업')[0].code).toBe('DEMO03');
  expect(exposures(['DEMO01','DEMO02','DEMO03'])[0][1]).toHaveLength(3);
  expect(reportChanges(reports.DEMO03[0],reports.DEMO03[1]).map(c=>c.kind)).toEqual(['수정','삭제','추가']);
  expect(compareValue(120,100)).toBe('20% 증가');
  expect(compareValue(120,0)).toContain('비교 불가');
 });
});
