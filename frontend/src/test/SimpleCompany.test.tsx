import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { relatedCompanies } from '../companyBriefs';

describe('핵심만 보는 기업 화면', () => {
 it('처음에는 사업 설명과 출처가 있는 재무 자료를 보여준다', async () => {
  const user=userEvent.setup(); vi.spyOn(globalThis,'fetch').mockImplementation(async input=>Response.json(String(input).includes('topic=financials')?{rows:[{stockCode:'005930',year:2025,businessYear:2025,reportCode:'11011',reportName:'사업보고서 (2025.12)',receipt:'20260316000001',source:'dart',revenue:300,profit:40,periodStart:'2025-01-01',periodEnd:'2025-12-31',date:'2026-03-16',url:'https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260316000001'}]}:{rows:[]})); render(<App/>);
  expect(screen.getByRole('heading',{name:'삼성전자'})).toBeInTheDocument();
  expect(screen.getByText('스마트폰과 가전, 데이터를 저장하는 메모리 반도체를 만드는 회사예요.')).toBeInTheDocument();
  expect(await screen.findByText(/2025-12-31 마감.*OpenDART/)).toBeInTheDocument();
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'PER 용어 설명'}));
  expect(screen.getByRole('dialog',{name:'PER 용어 설명'})).toBeInTheDocument();
 });
 it('같은 사업의 관련 회사를 누르면 설명과 요약도 함께 바뀐다', async () => {
  const user=userEvent.setup(); render(<App/>);
  const related=screen.getByRole('region',{name:'관련 회사'});
  expect(within(related).getByText('같은 메모리 반도체 사업')).toBeInTheDocument();
  expect(within(related).queryByText('현대차')).not.toBeInTheDocument();
  await user.click(within(related).getByRole('button',{name:'SK하이닉스 살펴보기'}));
  expect(screen.getByRole('heading',{name:'SK하이닉스'})).toBeInTheDocument();
  expect(screen.getByText('컴퓨터와 AI 서버에 들어가는 메모리 반도체를 만드는 회사예요.')).toBeInTheDocument();
  expect(within(screen.getByRole('region',{name:'관련 회사'})).getByRole('button',{name:'삼성전자 살펴보기'})).toBeInTheDocument();
 });
 it('관련 기업이 없는 경우와 가상 기업의 검색 제외를 확인한다', async () => {
  expect(relatedCompanies('005930').map(r=>r.stock.code)).toEqual(['000660']);
  const user=userEvent.setup(); render(<App/>);
  const search=screen.getByRole('combobox',{name:'종목 검색'});
  await user.type(search,'DEMO01');
  expect(within(screen.getByRole('listbox')).queryByRole('option')).not.toBeInTheDocument();
  await user.clear(search);
  await user.type(search,'NAVER');
  await user.click(screen.getByRole('option',{name:/NAVER/}));
  expect(within(screen.getByRole('region',{name:'관련 회사'})).getAllByText(/동일 업종/)[0]).toBeInTheDocument();
 });
});
