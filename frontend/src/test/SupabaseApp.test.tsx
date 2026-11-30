import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseApp } from '../SupabaseApp';
import { loadResearch, loadWatchlist, changeWatchlist } from '../lib/repository';
import { businesses, cases, reports, earnings, exampleQueries } from '../researchData';

vi.mock('../lib/repository', () => ({ loadResearch: vi.fn(), loadWatchlist: vi.fn(), changeWatchlist: vi.fn() }));
const session = (id: string) => ({ user: { id, email: `${id}@example.com` }, access_token: id } as Session);
let notify: (event: string, session: Session | null) => void;
let client: SupabaseClient;
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadResearch).mockResolvedValue({ businesses, cases, reports, earnings, exampleQueries });
  vi.mocked(loadWatchlist).mockImplementation(async (_client, uid) => uid === 'A' ? ['005930'] : ['000660']);
  vi.mocked(changeWatchlist).mockResolvedValue(undefined);
  client = { auth: {
    onAuthStateChange: vi.fn(callback => { notify = callback; queueMicrotask(() => callback('INITIAL_SESSION', null)); return { data: { subscription: { unsubscribe: vi.fn() } } }; }),
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    signInWithPassword: vi.fn(async () => { notify('SIGNED_IN', session('A')); return { data: { session: session('A') }, error: null }; }),
    signOut: vi.fn(async () => { notify('SIGNED_OUT', null); return { error: null }; }),
  } } as unknown as SupabaseClient;
});

describe('Supabase 연결 화면', () => {
  it('방문자가 자료를 읽고 관심종목 저장 시 로그인하며 로컬 관심종목을 가져오지 않는다', async () => {
    localStorage.setItem('jukka-watchlist', '["000660"]');
    const user = userEvent.setup(); render(<SupabaseApp client={client} />);
    await screen.findByRole('heading', { name: '삼성전자' });
    await waitFor(() => expect(screen.getByRole('button', { name: '관심 종목에 추가' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: '관심 종목에 추가' }));
    expect(changeWatchlist).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('이메일'), 'A@example.com');
    await user.type(screen.getByLabelText('비밀번호'), 'example-password');
    await user.click(screen.getByRole('button', { name: '로그인하기' }));
    await screen.findByRole('button', { name: '관심 종목에서 삭제' });
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'A@example.com', password: 'example-password' });
    expect(localStorage.getItem('jukka-watchlist')).toBe('["000660"]');
  });

  it('A에서 B로 전환하거나 로그아웃하면 앞 계정의 관심종목을 표시하지 않는다', async () => {
    const user = userEvent.setup(); render(<SupabaseApp client={client} />);
    await screen.findByRole('heading', { name: '삼성전자' });
    act(() => notify('SIGNED_IN', session('A')));
    await screen.findByRole('button', { name: '관심 종목에서 삭제' });
    act(() => notify('SIGNED_IN', session('B')));
    await waitFor(() => expect(screen.getByRole('button', { name: '관심 종목에 추가' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /관심 종목 보기/ }));
    expect(screen.queryByRole('button', { name: '삼성전자 상세 보기' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SK하이닉스 상세 보기' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await user.click(screen.getByRole('button', { name: /관심 종목 보기/ }));
    expect(screen.queryByRole('button', { name: 'SK하이닉스 상세 보기' })).not.toBeInTheDocument();
  });

  it('계정 전환 후 늦게 도착한 A의 응답을 버린다', async () => {
    let finishA!: (codes: string[]) => void;
    vi.mocked(loadWatchlist).mockImplementation(async (_client, uid) => uid === 'A' ? new Promise(resolve => { finishA = resolve; }) : ['000660']);
    const user = userEvent.setup(); render(<SupabaseApp client={client} />);
    await screen.findByRole('heading', { name: '삼성전자' });
    act(() => notify('SIGNED_IN', session('A')));
    act(() => notify('SIGNED_IN', session('B')));
    await waitFor(() => expect(screen.getByRole('button', { name: '관심 종목에 추가' })).toBeEnabled());
    await act(async () => finishA(['005930']));
    await user.click(screen.getByRole('button', { name: /관심 종목 보기/ }));
    expect(screen.queryByRole('button', { name: '삼성전자 상세 보기' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SK하이닉스 상세 보기' })).toBeInTheDocument();
  });

  it('자료 조회 실패를 표시하고 로컬 자료로 대체하지 않는다', async () => {
    vi.mocked(loadResearch).mockRejectedValue(new Error('database unavailable'));
    render(<SupabaseApp client={client} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('database unavailable');
    expect(screen.queryByRole('heading', { name: '삼성전자' })).not.toBeInTheDocument();
  });
});
