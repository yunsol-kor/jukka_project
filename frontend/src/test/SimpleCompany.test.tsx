import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { relatedCompanies } from '../companyBriefs';

describe('핵심만 보는 기업 화면', () => {
 it('처음에는 하는 일과 판단 근거만 보여주고 상세 숫자는 접는다', async () => {
  const user=userEvent.setup(); render(<App/>);
  expect(screen.getByRole('heading',{name:'이 회사, 투자해도 될까?'})).toBeInTheDocument();
  expect(screen.getByText('스마트폰과 가전, 데이터를 저장하는 메모리 반도체를 만드는 회사예요.')).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:'좋은 점'})).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:'걸리는 점'})).toBeInTheDocument();
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'PER 용어 설명'})).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'숫자·공시 더 보기'}));
  expect(screen.getByRole('tablist')).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'자세한 정보 접기'}));
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
 });
 it('같은 사업의 관련 회사를 누르면 설명과 요약도 함께 바뀐다', async () => {
  const user=userEvent.setup(); render(<App/>);
  const related=screen.getByRole('region',{name:'관련 회사'});
  expect(within(related).getByText('같은 메모리 반도체 사업')).toBeInTheDocument();
  expect(within(related).queryByText('현대차')).not.toBeInTheDocument();
  await user.click(within(related).getByRole('button',{name:'SK하이닉스 살펴보기'}));
  expect(screen.getByRole('heading',{name:'SK하이닉스'})).toBeInTheDocument();
  expect(screen.getByText('컴퓨터와 AI 서버에 들어가는 메모리 반도체를 만드는 회사예요.')).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:'흑자로 돌아섰어요. 성장의 지속성을 봐요.'})).toBeInTheDocument();
  expect(within(screen.getByRole('region',{name:'관련 회사'})).getByRole('button',{name:'삼성전자 살펴보기'})).toBeInTheDocument();
 });
 it('관련 기업이 없는 경우와 가상 기업의 경계를 유지한다', async () => {
  expect(relatedCompanies('005930').map(r=>r.stock.code)).toEqual(['000660']);
  expect(relatedCompanies('DEMO01').every(r=>r.stock.code.startsWith('DEMO'))).toBe(true);
  const user=userEvent.setup(); render(<App/>);
  await user.type(screen.getByRole('combobox',{name:'종목 검색'}),'NAVER');
  await user.click(screen.getByRole('option',{name:/NAVER/}));
  expect(screen.getByText('등록된 예시 중 같은 사업으로 연결된 회사가 없어요.')).toBeInTheDocument();
 });
});
