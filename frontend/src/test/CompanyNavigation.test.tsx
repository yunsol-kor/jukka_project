import App from '../App';
import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {CompanySectionNav} from '../components/CompanySectionNav';
import {RevenueComposition} from '../components/RevenueComposition';
it('기업 상단 바로가기는 분석·투자 정보 영역으로 이동하고 선택을 표시한다',async()=>{const scroll=vi.fn();render(<><CompanySectionNav/><section id="price-overview" tabIndex={-1}/><section id="company-analysis" tabIndex={-1}/><section id="investment-info" tabIndex={-1}/></>);const target=document.getElementById('investment-info')!;target.scrollIntoView=scroll;const nav=screen.getByRole('navigation',{name:'기업 정보 바로가기'}),link=within(nav).getByRole('link',{name:'투자 정보'});await userEvent.click(link);expect(scroll).toHaveBeenCalledWith(expect.objectContaining({block:'start'}));expect(link).toHaveAttribute('aria-current','location');expect(target).toHaveFocus();});
it('매출 구성은 주요 세 항목만 먼저 보여주고 전체 수치는 펼쳐 확인한다',async()=>{render(<RevenueComposition rows={[{name:'반도체',percent:40},{name:'가전',percent:30},{name:'휴대폰',percent:20},{name:'기타 사업',percent:12},{name:'내부거래 조정',percent:-2}]}/>);expect(within(screen.getByRole('list',{name:'주요 매출 구성'})).getAllByRole('listitem')).toHaveLength(3);expect(screen.getByText('내부거래 조정')).not.toBeVisible();await userEvent.click(screen.getByText('전체 구성 5개 보기'));expect(screen.getByText('내부거래 조정')).toBeVisible();expect(screen.getByText('-2.00%')).toBeVisible();});

it('기업 이동 탭은 기업명과 현재가보다 앞에서 표시된다',()=>{window.history.replaceState({},'','/?stock=005930');vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({rows:[]}));render(<App/>);const nav=screen.getByRole('navigation',{name:'기업 정보 바로가기'}),company=screen.getByRole('region',{name:'기업 핵심 정보'});expect(nav.parentElement).toHaveAttribute('id','main');expect(nav.compareDocumentPosition(company)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(company).not.toContainElement(nav);});
