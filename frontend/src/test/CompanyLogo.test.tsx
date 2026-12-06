import {fireEvent,render} from '@testing-library/react';
import {expect,it} from 'vitest';
import {CompanyLogo,companyLogoUrl} from '../components/CompanyLogo';

it('종목 식별자로만 HTTPS 로고를 연결하고 미등록·다른 시장은 공통 아이콘을 사용한다',()=>{
  expect(companyLogoUrl('005930')).toBe('https://ssl.pstatic.net/imgstock/fn/real/logo/stock/Stock005930.svg');
  expect(companyLogoUrl('247540','XKOS')).toContain('Stock247540.svg');
  expect(companyLogoUrl('005930','XNAS')).toBeUndefined();
  expect(companyLogoUrl('UNKNOWN')).toBeUndefined();
  const view=render(<CompanyLogo code="UNKNOWN"/>);
  expect(view.container.querySelector('img')).toBeNull();
  expect(view.container.firstChild).toHaveAttribute('data-state','fallback');
});

it('로딩·성공·실패에 영역 크기를 유지하고 종목을 바꾸면 실패 상태를 초기화한다',()=>{
  const view=render(<CompanyLogo code="005930" size="large"/>);
  const frame=view.container.firstElementChild!;
  const image=view.container.querySelector('img')!;
  expect(frame).toHaveClass('company-logo-large');
  expect(frame).toHaveAttribute('data-state','loading');
  expect(image).toHaveAttribute('width','40');
  fireEvent.load(image);
  expect(frame).toHaveAttribute('data-state','loaded');
  fireEvent.error(image);
  expect(frame).toHaveAttribute('data-state','fallback');
  expect(frame).toHaveClass('company-logo-large');
  expect(view.container.querySelector('img')).toBeNull();
  expect(frame).toHaveTextContent('삼성');
  view.rerender(<CompanyLogo code="247540" size="large"/>);
  expect(frame).toHaveAttribute('data-state','loading');
  expect(view.container.querySelector('img')).toHaveAttribute('src',companyLogoUrl('247540'));
  expect(frame).not.toHaveTextContent('삼성');
  expect(frame.querySelector('.company-logo-fallback')).toHaveTextContent('에코');
});
