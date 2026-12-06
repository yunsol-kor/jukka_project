import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import App from '../App';
import { directory } from '../domestic';

it('관심종목에서 최근 방문 순서로 5개를 복원하고 현재 상세와 다른 종목도 저장한다', async () => {
  const rows = directory.filter(row => row.code !== '005930').slice(0,6);
  localStorage.setItem('jukka-watchlist:recent', JSON.stringify(rows));
  window.history.replaceState({}, '', '/');
  const user = userEvent.setup();
  const view = render(<App />);
  await user.click(screen.getByRole('button', { name: '관심 종목 보기' }));
  const recent = screen.getByRole('region', { name: '최근 본 종목' });
  expect(within(recent).getAllByRole('listitem')).toHaveLength(5);
  expect(within(recent).getAllByRole('button', { name: /다시 보기/ }).map(button => button.querySelector(':scope > span:not(.company-logo)')?.textContent))
    .toEqual(rows.slice(0,5).map(row => row.name + row.code + ' · ' + row.market));
  await user.click(within(recent).getByRole('button', { name: rows[0].name + ' 관심종목에 추가' }));
  expect(JSON.parse(localStorage.getItem('jukka-watchlist')!)).toEqual([rows[0].code]);
  expect(within(recent).getByRole('button', { name: rows[0].name + ' 관심종목에서 삭제' })).toHaveAttribute('aria-pressed', 'true');
  view.unmount();
  render(<App />);
  await user.click(screen.getByRole('button', { name: '관심 종목 보기' }));
  const restored = screen.getByRole('region', { name: '최근 본 종목' });
  await user.click(within(restored).getByRole('button', { name: rows[0].name + ' 관심종목에서 삭제' }));
  expect(JSON.parse(localStorage.getItem('jukka-watchlist')!)).toEqual([]);
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ rows: [] }));
  await user.click(within(restored).getByRole('button', { name: rows[1].name + ' 다시 보기' }));
  expect(screen.getByRole('heading', { name: rows[1].name })).toBeVisible();
  await user.click(screen.getByRole('button', { name: '관심 종목 보기' }));
  const revisited = screen.getByRole('region', { name: '최근 본 종목' });
  expect(within(revisited).getAllByRole('button', { name: /다시 보기/ })[0]).toHaveAccessibleName(rows[1].name + ' 다시 보기');
  expect(within(revisited).getAllByRole('button', { name: rows[1].name + ' 다시 보기' })).toHaveLength(1);
});

it('방문 기록이 없으면 검색 안내를 보여준다', async () => {
  window.history.replaceState({}, '', '/');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: '관심 종목 보기' }));
  expect(screen.getByRole('region', { name: '최근 본 종목' })).toHaveTextContent('최근 조회한 종목이 없습니다.');
});

it('최근 종목 저장은 연결된 계정을 사용하고 저장 중에는 중복 요청을 막는다', async () => {
  window.history.replaceState({}, '', '/');
  const row = directory[0];
  localStorage.setItem('jukka-watchlist:recent', JSON.stringify([row]));
  const toggle = vi.fn();
  const view = render(<App account={{ saved: [], busy: false, toggle, controls: null }} />);
  await userEvent.click(screen.getByRole('button', { name: '관심 종목 보기' }));
  await userEvent.click(screen.getByRole('button', { name: row.name + ' 관심종목에 추가' }));
  expect(toggle).toHaveBeenCalledExactlyOnceWith(row.code);
  view.rerender(<App account={{ saved: [row.code], busy: true, toggle, controls: null }} />);
  expect(screen.getByRole('button', { name: row.name + ' 관심종목에서 삭제' })).toBeDisabled();
});
