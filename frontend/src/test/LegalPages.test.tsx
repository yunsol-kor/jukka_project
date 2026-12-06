import {render,screen} from '@testing-library/react';
import {expect,it} from 'vitest';
import {LegalPage,legalPageFromPath} from '../components/LegalPages';
import {SiteFooter} from '../components/SiteFooter';

it('안내 링크는 직접 열 수 있는 주소이며 개인정보 링크를 구분한다',()=>{
  render(<SiteFooter/>);
  expect(screen.getByRole('link',{name:'개인정보처리방침'})).toHaveAttribute('href','/privacy');
  expect(screen.getByRole('link',{name:'이용약관'})).toHaveAttribute('href','/terms');
  expect(screen.getByRole('link',{name:'데이터 출처'})).toHaveAttribute('href','/sources');
  expect(screen.getByRole('link',{name:'문의하기'})).toHaveAttribute('href','mailto:chw031125@ajou.ac.kr');
});

it('정책 주소만 별도 페이지로 인식하고 API나 일반 종목 화면은 바꾸지 않는다',()=>{
  expect(legalPageFromPath('/privacy/')).toBe('privacy');
  expect(legalPageFromPath('/terms')).toBe('terms');
  expect(legalPageFromPath('/sources')).toBe('sources');
  expect(legalPageFromPath('/')).toBeNull();
  expect(legalPageFromPath('/api/account')).toBeNull();
});

it('개인정보 문의 주소를 제공하고 미확정 운영 사항을 완료된 고지로 표시하지 않는다',()=>{
  render(<LegalPage kind="privacy"/>);
  expect(screen.getByRole('heading',{name:'개인정보처리방침',level:1})).toBeVisible();
  expect(screen.getByRole('note')).toHaveTextContent('운영 정보 확인 중인 초안');
  expect(screen.getAllByRole('link',{name:'chw031125@ajou.ac.kr'})[0]).toHaveAttribute('href','mailto:chw031125@ajou.ac.kr');
  expect(screen.getByText(/로그아웃만으로 계정이 삭제되지는 않습니다/)).toBeVisible();
  expect(document.title).toBe('개인정보처리방침 | 주까');
});

it('출처 페이지는 시장·공시·매출 자료의 원 제공자와 실제 링크를 안내한다',()=>{
  render(<LegalPage kind="sources"/>);
  expect(screen.getByRole('heading',{name:'데이터 출처',level:1})).toBeVisible();
  expect(screen.getByRole('link',{name:/FnGuide 기업모니터/})).toHaveAttribute('href','https://comp.fnguide.com/');
  expect(screen.getByRole('link',{name:/DART · OpenDART/})).toHaveAttribute('href','https://dart.fss.or.kr/');
  expect(screen.queryByRole('note')).toBeNull();
});
