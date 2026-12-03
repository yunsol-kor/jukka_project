import {render,screen,within} from '@testing-library/react';
import {expect,it} from 'vitest';
import {NewsTakeaways} from '../components/NewsTakeaways';

it('보도된 소식과 조건부 해석을 구분하고 각각의 근거를 바로 확인할 수 있다',()=>{
 render(<NewsTakeaways analysis={{summary:'계약 보도를 확인해요. [1]',facts:['공급계약이 보도됐어요. [1]'],scenarios:['납품이 이뤄지면 매출에 기여할 수 있어요. [1]'],risks:['구체적인 계약 조건은 확인이 필요해요. [99]']}} articles={[{title:'계약 관련 기사',url:'https://example.org/news'}]} scope="최근 7일 · 확보한 기사 1건"/>);
 const facts=screen.getByRole('region',{name:'기사에서 확인한 소식'});
 expect(within(facts).getByText('공급계약이 보도됐어요.')).toBeVisible();
 expect(within(facts).getByRole('link',{name:'근거 기사 1'})).toHaveAttribute('href','https://example.org/news');
 const risk=screen.getByRole('region',{name:'위험 요인'});
 expect(within(risk).queryByRole('link')).toBeNull();
 expect(within(risk).getByText('문장별 연결 근거 미제공')).toBeVisible();
 expect(screen.getByText('최근 7일 · 확보한 기사 1건')).toBeVisible();
});
