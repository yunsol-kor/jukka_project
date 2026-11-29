import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('취업 기업분석', () => {
  it('기존 종목에서 직무별 질문과 보고서의 맥락을 유지하고 PDF 인쇄를 요청한다', async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<App />);
    await user.click(screen.getByRole('tab', { name: '취업 분석' }));
    await user.selectOptions(screen.getByLabelText('지원 직무'), '마케팅');
    expect(screen.getByText(/새로운 고객층에 접근할 때/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /KIND에서 IR 자료 찾기/ })).toHaveAttribute('href', 'https://kind.krx.co.kr/');
    await user.click(screen.getByRole('button', { name: '취업 분석 PDF' }));
    const report = screen.getByRole('dialog', { name: '취업 분석 보고서 미리보기' });
    expect(within(report).getByRole('heading', { name: '삼성전자 취업 기업분석' })).toBeInTheDocument();
    expect(report).toHaveTextContent('마케팅');
    expect(report).toHaveTextContent('예시 수치');
    await user.click(within(report).getByRole('button', { name: /인쇄 \/ PDF로 저장/ }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it('재무 탭에서 취업 분석으로 진입하고 탭을 키보드로 순환한다', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('tab', { name: '재무정보' }));
    await user.click(screen.getByRole('button', { name: /취업 분석 보기/ }));
    const career = screen.getByRole('tab', { name: '취업 분석' });
    expect(career).toHaveAttribute('aria-selected', 'true');
    career.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: '한눈에 보기' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(career).toHaveFocus();
  });
});
