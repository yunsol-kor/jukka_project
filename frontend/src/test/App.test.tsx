import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('주까 핵심 사용자 과업', () => {
  it('예시 데이터 안내와 선택 종목의 기준일을 표시한다', () => {
    render(<App />);
    expect(screen.getByText(/예시 데이터로 둘러보는/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '삼성전자' })).toBeInTheDocument();
    expect(screen.getAllByText(/2024년/).length).toBeGreaterThan(0);
  });

  it('종목 코드로 검색하고 선택한 종목의 상세 정보를 연다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.type(screen.getByRole('combobox', { name: '종목 검색' }), '000660');
    await user.click(screen.getByRole('option', { name: /SK하이닉스/ }));
    expect(screen.getByRole('heading', { name: 'SK하이닉스' })).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('검색 결과가 없을 때 빈 결과를 알려준다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.type(screen.getByRole('combobox', { name: '종목 검색' }), '없는기업');
    expect(screen.getByText('검색 결과가 없어요')).toBeInTheDocument();
  });

  it('관심 종목을 저장하고 새 렌더링에도 유지한다', async () => {
    const user = userEvent.setup(); const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: '관심 종목에 추가' }));
    unmount(); render(<App />);
    expect(screen.getByRole('button', { name: '관심 종목에서 삭제' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /관심 종목 보기/ }));
    expect(screen.getByRole('heading', { name: '내가 눈여겨보는 기업' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /삼성전자 상세 보기/ })).toBeInTheDocument();
  });

  it('기간을 바꾸면 재무 표의 기간과 값이 바뀐다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('button', { name: '숫자·공시 더 보기' }));
    await user.click(screen.getByRole('button', { name: '분기별' }));
    await user.click(screen.getByText('수치로 자세히 보기'));
    const table = screen.getByRole('table', { name: '재무 실적 데이터' });
    expect(within(table).getByText('2024 Q4')).toBeInTheDocument();
    expect(within(table).queryByText('2022')).not.toBeInTheDocument();
  });

  it('재무 용어 설명을 열고 닫는다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('button', { name: '숫자·공시 더 보기' }));
    await user.click(screen.getByRole('button', { name: 'PER 용어 설명' }));
    expect(screen.getByRole('dialog', { name: 'PER 쉽게 이해하기' })).toHaveTextContent('주가수익비율');
    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('AI 설명의 근거와 예시 분석 상태를 확인할 수 있다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('button', { name: /분석 근거 살펴보기/ }));
    const dialog = screen.getByRole('dialog', { name: 'AI 분석의 근거' });
    expect(dialog).toHaveTextContent('실제 LLM을 호출하지 않은 예시 분석');
    expect(within(dialog).getByRole('link', { name: /OpenDART/ })).toHaveAttribute('href', 'https://opendart.fss.or.kr/');
  });

  it('모달에서 Escape를 누르면 닫히고 원래 버튼에 초점이 돌아온다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('button', { name: '숫자·공시 더 보기' }));
    const trigger = screen.getByRole('button', { name: 'PER 용어 설명' });
    await user.click(trigger); await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
